// Portal SDK Abstraction Layer:
// Supports: 'poki' (PokiSDK v2), 'crazygames-full' (CrazyGames SDK v3),
//           'crazygames-basic' (Stage 1 Basic Launch — NO ads allowed!), 'mock' (local/itch.io)
//
// Enforces Poki & CrazyGames QA rules:
// - Zero IAP (ad-only monetization)
// - First 120s grace period before mid-roll ads
// - Mid-roll every 3 cleared levels OR 5 consecutive deaths
// - Strict lifecycle hygiene: no duplicate gameplayStart/gameplayStop, none during ads
// - Automatic game pause & audio mute hooks during ads
// - Full AdBlock resilience (never blocks or crashes gameplay)

export class AdSDK {
  constructor({
    onMockAd = null,
    onAdStart = null,
    onAdEnd = null,
    mode = null,
    now = () => Date.now(),
  } = {}) {
    this.onMockAd = onMockAd;
    this.onAdStart = onAdStart;
    this.onAdEnd = onAdEnd;
    this.now = now;
    this.sessionStart = this.now();
    this.gracePeriodMs = 120_000;
    this.levelsSinceAd = 0;
    this.deathsSinceAd = 0;
    this.gameplayActive = false;
    this.loadingFinishedSent = false;
    this.busy = false;
    this.provider = mode || this._detectProvider();
    this.adsEnabled = this.provider !== 'crazygames-basic';
  }

  _detectProvider() {
    if (typeof window === 'undefined') return 'mock';
    if (window.__PORTAL_MODE__) return window.__PORTAL_MODE__;
    if (window.PokiSDK && typeof window.PokiSDK.init === 'function') return 'poki';
    if (window.CrazyGames && window.CrazyGames.SDK) return 'crazygames-full';
    return 'mock';
  }

  async init() {
    try {
      if (this.provider === 'poki' && window.PokiSDK?.init) {
        await window.PokiSDK.init();
      } else if (
        (this.provider === 'crazygames-full' || this.provider === 'crazygames-basic') &&
        window.CrazyGames?.SDK?.init
      ) {
        await window.CrazyGames.SDK.init();
      }
    } catch {
      // Never lock out the player if SDK init fails (e.g. adblocker / offline)
      if (this.provider === 'poki') {
        this.provider = 'mock';
      }
    }
  }

  gameLoadingFinished() {
    if (this.loadingFinishedSent) return;
    this.loadingFinishedSent = true;
    try {
      if (this.provider === 'poki') window.PokiSDK?.gameLoadingFinished?.();
      if (this.provider === 'crazygames-full' || this.provider === 'crazygames-basic') {
        window.CrazyGames?.SDK?.game?.loadingStop?.();
      }
    } catch { /* ignore */ }
  }

  gameplayStart() {
    if (this.busy || this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      if (this.provider === 'poki') window.PokiSDK?.gameplayStart?.();
      if (this.provider === 'crazygames-full' || this.provider === 'crazygames-basic') {
        window.CrazyGames?.SDK?.game?.gameplayStart?.();
      }
    } catch { /* ignore */ }
  }

  gameplayStop() {
    if (this.busy || !this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      if (this.provider === 'poki') window.PokiSDK?.gameplayStop?.();
      if (this.provider === 'crazygames-full' || this.provider === 'crazygames-basic') {
        window.CrazyGames?.SDK?.game?.gameplayStop?.();
      }
    } catch { /* ignore */ }
  }

  happyTime() {
    if (this.busy) return;
    try {
      if (this.provider === 'crazygames-full' || this.provider === 'crazygames-basic') {
        window.CrazyGames?.SDK?.game?.happytime?.();
      }
    } catch { /* ignore */ }
  }

  canShowMidroll() {
    if (!this.adsEnabled) return false;
    const elapsed = this.now() - this.sessionStart;
    if (elapsed < this.gracePeriodMs) return false;
    return this.levelsSinceAd >= 3 || this.deathsSinceAd >= 5;
  }

  recordLevelClear() {
    this.levelsSinceAd += 1;
    this.deathsSinceAd = 0;
  }

  recordDeath() {
    this.deathsSinceAd += 1;
  }

  async maybeShowCommercialBreak(reason = 'level_end') {
    if (this.busy || !this.canShowMidroll()) return false;
    if (this.gameplayActive) this.gameplayStop();
    this.busy = true;
    this.onAdStart?.('midroll');
    try {
      if (this.provider === 'poki' && window.PokiSDK?.commercialBreak) {
        await window.PokiSDK.commercialBreak();
      } else if (this.provider === 'crazygames-full' && window.CrazyGames?.SDK?.ad?.requestAd) {
        await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('midgame', {
            adFinished: resolve,
            adError: resolve,
            adStarted: () => {},
          });
        });
      } else if (this.provider === 'mock' && this.onMockAd) {
        await this.onMockAd({ kind: 'midroll', reason, durationMs: 1400 });
      }
      this.levelsSinceAd = 0;
      this.deathsSinceAd = 0;
      return true;
    } catch {
      return false;
    } finally {
      this.busy = false;
      this.onAdEnd?.('midroll');
    }
  }

  async showRewarded(placement = 'double_reward') {
    if (!this.adsEnabled || this.busy) return false;
    if (this.gameplayActive) this.gameplayStop();
    this.busy = true;
    this.onAdStart?.('rewarded');
    try {
      let rewarded = false;
      if (this.provider === 'poki' && window.PokiSDK?.rewardedBreak) {
        rewarded = Boolean(await window.PokiSDK.rewardedBreak());
      } else if (this.provider === 'crazygames-full' && window.CrazyGames?.SDK?.ad?.requestAd) {
        rewarded = await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('rewarded', {
            adFinished: () => resolve(true),
            adError: () => resolve(false),
            adStarted: () => {},
          });
        });
      } else if (this.provider === 'mock' && this.onMockAd) {
        await this.onMockAd({ kind: 'rewarded', reason: placement, durationMs: 1600 });
        rewarded = true;
      }
      if (rewarded) {
        this.levelsSinceAd = 0;
        this.deathsSinceAd = 0;
      }
      return rewarded;
    } catch {
      return false;
    } finally {
      this.busy = false;
      this.onAdEnd?.('rewarded');
    }
  }
}
