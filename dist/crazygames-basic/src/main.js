import { SoundEngine } from './audio.js';
import { FlipSlashGame } from './game.js';
import { createTranslator } from './i18n.js';
import { LEVELS, getLevelTagKey } from './levels.js';
import { GameRenderer, drawWeaponShape } from './renderer.js';
import { AdSDK } from './sdk.js';
import { loadSave, writeSave } from './storage.js';
import { WEAPONS, getWeaponById } from './weapons.js';

const $ = (id) => document.getElementById(id);

const save = loadSave();
const initialLang = save.lang || (navigator.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en');
const i18n = createTranslator(initialLang);
const sound = new SoundEngine(save.muted);
const canvas = $('gameCanvas');
const renderer = new GameRenderer(canvas);

const persist = () => writeSave(save);

let toastTimer = null;
function showToast(msg, ms = 2200) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

// Simulated Ad Modal (used when neither Poki nor CrazyGames SDK is injected)
function showMockAd({ kind, durationMs = 1500 }) {
  return new Promise((resolve) => {
    const overlay = $('adOverlay');
    const fill = $('adProgressFill');
    const timer = $('adTimer');
    $('adKindLabel').textContent = kind === 'rewarded' ? i18n.t('rewardLabel') : i18n.t('midrollLabel');
    $('adTitle').textContent = kind === 'rewarded' ? i18n.t('adRewardPlaying') : i18n.t('adPlaying');
    $('adSub').textContent = kind === 'rewarded' ? i18n.t('adRewardNote') : i18n.t('adSdkNote');

    overlay.classList.remove('hidden');
    fill.style.width = '100%';
    const start = performance.now();
    const step = (now) => {
      const elapsed = now - start;
      const rem = Math.max(0, durationMs - elapsed);
      fill.style.width = `${(rem / durationMs) * 100}%`;
      timer.textContent = `${Math.ceil(rem / 1000)}s`;
      if (elapsed >= durationMs) {
        overlay.classList.add('hidden');
        resolve(true);
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });
}

let preAdPaused = false;
const sdk = new AdSDK({
  onMockAd: showMockAd,
  onAdStart() {
    preAdPaused = game ? game.paused : false;
    game?.setPaused(true);
    sound.setMuted(true);
  },
  onAdEnd() {
    sound.setMuted(save.muted);
    if (!preAdPaused) game?.setPaused(false);
  },
});
sdk.init().then(() => {
  sdk.gameLoadingFinished();
});

// Revive prompt timer state
let reviveTimerRaf = null;
let reviveEnd = 0;

function closeRevivePrompt() {
  cancelAnimationFrame(reviveTimerRaf);
  $('reviveOverlay').classList.add('hidden');
}

function openRevivePrompt(pct) {
  $('reviveProgressText').textContent = i18n.t('secondChanceSub', { pct });
  $('reviveOverlay').classList.remove('hidden');
  const duration = 5000;
  reviveEnd = performance.now() + duration;
  const fill = $('reviveCountdownFill');
  const tick = (now) => {
    const rem = Math.max(0, reviveEnd - now);
    fill.style.width = `${(rem / duration) * 100}%`;
    if (rem <= 0) {
      closeRevivePrompt();
      game.forceInstantRetry();
    } else {
      reviveTimerRaf = requestAnimationFrame(tick);
    }
  };
  reviveTimerRaf = requestAnimationFrame(tick);
}

let pendingChestWeapon = null;

const game = new FlipSlashGame({
  renderer,
  sound,
  sdk,
  translator: i18n,
  save,
  onSave: persist,
  callbacks: {
    onFirstInput() {
      const intro = $('introOverlay');
      intro.classList.add('fade-out');
      setTimeout(() => intro.classList.add('hidden'), 260);
    },
    onLevelLoaded() {
      $('clearOverlay').classList.add('hidden');
      closeRevivePrompt();
      $('chestOverlay').classList.add('hidden');
    },
    onHudUpdate(snap) {
      $('hudLevel').textContent = String(snap.level);
      $('hudGold').textContent = String(snap.gold);
      $('hudScore').textContent = String(snap.runGold);
      $('progressFill').style.width = `${Math.round(snap.progress * 100)}%`;

      const comboEl = $('comboBadge');
      if (snap.combo >= 2) {
        comboEl.textContent = `${i18n.t('comboWord')} x${snap.combo}`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }

      const gravEl = $('gravityBanner');
      gravEl.classList.toggle('hidden', snap.gravDir > 0);

      const trialEl = $('trialBanner');
      if (snap.trialWeaponName) {
        $('trialText').textContent = i18n.t('trialActive', { name: snap.trialWeaponName });
        trialEl.classList.remove('hidden');
      } else {
        trialEl.classList.add('hidden');
      }
    },
    onRevivePrompt(pct) {
      openRevivePrompt(pct);
    },
    onLevelClear(data, bestScore) {
      const badge = $('clearMultiplierBadge');
      badge.textContent = data.mult > 0 ? `x${data.mult}` : `-x${Math.abs(data.mult)}`;
      badge.className = `mult-badge ${data.isTrap ? 'trap' : data.isMega ? 'mega' : ''}`;

      $('clearTitle').textContent = data.levelId >= LEVELS.length
        ? i18n.t('allCleared')
        : data.isTrap
          ? i18n.t('trapHit')
          : data.isMega
            ? i18n.t('megaHit')
            : i18n.t('levelCleared');

      $('clearBaseGold').textContent = `${data.baseGold}`;
      $('clearMultText').textContent = data.mult > 0 ? `x${data.mult}` : `-x${Math.abs(data.mult)}`;
      $('clearTotalGold').textContent = `${data.totalGold}`;
      $('clearBestText').textContent = `${bestScore}`;

      const doubleBtn = $('btnDoubleAd');
      doubleBtn.classList.toggle('hidden', data.isTrap || !sdk.adsEnabled);
      doubleBtn.disabled = false;
      $('btnDoubleAdText').textContent = i18n.t('doubleReward');

      $('btnNextLevel').textContent = data.levelId >= LEVELS.length ? i18n.t('playAgain') : i18n.t('nextLevel');
      $('clearOverlay').classList.remove('hidden');
    },
  },
});

function applyTranslations() {
  document.documentElement.lang = i18n.lang;
  $('btnLang').textContent = i18n.lang.toUpperCase();
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = i18n.t(key);
  });
  $('iconSoundOn').classList.toggle('hidden', save.muted);
  $('iconSoundOff').classList.toggle('hidden', !save.muted);
}

function renderWeaponGrid() {
  $('shopGold').textContent = String(save.gold);
  const grid = $('weaponGrid');
  grid.innerHTML = '';

  for (const w of WEAPONS) {
    const unlocked = save.unlockedWeapons.includes(w.id);
    const equipped = save.equippedWeapon === w.id && !game.trialWeaponId;
    const isTrial = game.trialWeaponId === w.id;
    const canAfford = save.gold >= w.price;

    const card = document.createElement('div');
    card.className = `weapon-card ${equipped ? 'equipped' : ''} ${isTrial ? 'trial' : ''}`;

    const preview = document.createElement('div');
    preview.className = 'weapon-preview';
    const cv = document.createElement('canvas');
    cv.width = 220;
    cv.height = 88;
    const cctx = cv.getContext('2d');
    cctx.save();
    cctx.translate(110, 44);
    drawWeaponShape(cctx, w, 1.85);
    cctx.restore();
    preview.appendChild(cv);

    const name = document.createElement('div');
    name.className = 'weapon-name';
    name.textContent = w.name[i18n.lang];

    const stats = document.createElement('div');
    stats.className = 'weapon-stats';
    stats.innerHTML = `<span>${i18n.t(w.weightKey)}</span><span>${i18n.t('statGold')} x${w.goldMult.toFixed(2)}</span>`;

    const btn = document.createElement('button');
    btn.type = 'button';
    if (equipped) {
      btn.className = 'weapon-btn equipped';
      btn.textContent = i18n.t('equipped');
      btn.disabled = true;
    } else if (unlocked) {
      btn.className = 'weapon-btn equip';
      btn.textContent = i18n.t('equip');
      btn.addEventListener('click', () => {
        save.equippedWeapon = w.id;
        game.trialWeaponId = null;
        persist();
        game.refreshWeapon();
        sound.playCoin();
        renderWeaponGrid();
      });
    } else if (canAfford) {
      btn.className = 'weapon-btn buy';
      btn.innerHTML = `<span class="coin-icon sm"></span>${w.price}`;
      btn.addEventListener('click', () => {
        save.gold -= w.price;
        save.unlockedWeapons.push(w.id);
        save.equippedWeapon = w.id;
        game.trialWeaponId = null;
        persist();
        game.refreshWeapon();
        sound.playTowerClear(10);
        showToast(i18n.t('purchasedToast', { name: w.name[i18n.lang] }));
        renderWeaponGrid();
      });
    } else {
      btn.className = 'weapon-btn locked';
      btn.innerHTML = `<span class="coin-icon sm"></span>${w.price}`;
      btn.disabled = true;
    }

    card.append(preview, name, stats, btn);
    grid.appendChild(card);
  }
}

function renderLevelGrid() {
  const grid = $('levelGrid');
  grid.innerHTML = '';
  for (const lv of LEVELS) {
    const unlocked = lv.id <= save.unlockedLevel;
    const clearedMult = save.clearedLevels[lv.id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `level-tile ${lv.id === game.level.id ? 'current' : ''} ${clearedMult ? 'cleared' : ''}`;
    btn.disabled = !unlocked;
    btn.innerHTML = `<span>${lv.id}</span><span class="tile-tag">${clearedMult ? (clearedMult > 0 ? `x${clearedMult}` : `-x${Math.abs(clearedMult)}`) : i18n.t(getLevelTagKey(lv.id))}</span>`;
    btn.addEventListener('click', () => {
      $('levelsOverlay').classList.add('hidden');
      game.setPaused(false);
      game.loadLevel(lv.id);
    });
    grid.appendChild(btn);
  }
}

function maybeOpenRelicChest(nextLevelId) {
  // GDD: Every 5 levels offer a Relic Chest / Rare Blade Trial rewarded ad (only when ads enabled)
  if (!sdk.adsEnabled) return false;
  const completedId = nextLevelId - 1;
  if (completedId > 0 && completedId % 5 === 0) {
    const locked = WEAPONS.filter((w) => !save.unlockedWeapons.includes(w.id));
    pendingChestWeapon = locked.length ? locked[Math.floor(Math.random() * locked.length)] : null;
    if (pendingChestWeapon) {
      $('chestTitle').textContent = i18n.t('rareBladeUnlocked');
      $('chestDesc').textContent = i18n.t('rareBladeDesc', { name: pendingChestWeapon.name[i18n.lang] });
      $('btnChestAdText').textContent = i18n.t('tryRareBlade');
    } else {
      $('chestTitle').textContent = i18n.t('chestBonusOnly');
      $('chestDesc').textContent = i18n.t('chestBonusDesc');
      $('btnChestAdText').textContent = i18n.t('claimBonus');
    }
    $('chestOverlay').classList.remove('hidden');
    return true;
  }
  return false;
}

async function advanceToNextLevel() {
  $('clearOverlay').classList.add('hidden');
  const nextId = game.level.id >= LEVELS.length ? 1 : game.level.id + 1;
  if (game.level.id >= LEVELS.length) {
    showToast(i18n.t('allCompleteToast'), 3000);
  }
  await sdk.maybeShowCommercialBreak('level_end');
  game.loadLevel(nextId, { clearTrial: true });
  maybeOpenRelicChest(nextId);
}

// ===== EVENT LISTENERS =====

// Primary One-Touch Input on Canvas (instant zero-latency pointerdown!)
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  game.flip();
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    if (!$('clearOverlay').classList.contains('hidden')) {
      e.preventDefault();
      advanceToNextLevel();
      return;
    }
    if (!$('reviveOverlay').classList.contains('hidden')) {
      e.preventDefault();
      closeRevivePrompt();
      game.forceInstantRetry();
      return;
    }
    if (
      !$('shopOverlay').classList.contains('hidden') ||
      !$('levelsOverlay').classList.contains('hidden') ||
      !$('chestOverlay').classList.contains('hidden') ||
      !$('adOverlay').classList.contains('hidden')
    ) {
      return;
    }
    e.preventDefault();
    game.flip();
  } else if (e.code === 'KeyR') {
    game.loadLevel(game.level.id);
  } else if (e.code === 'Escape') {
    $('shopOverlay').classList.add('hidden');
    $('levelsOverlay').classList.add('hidden');
    game.setPaused(false);
  }
});

// HUD Buttons
$('btnShop').addEventListener('click', (e) => {
  e.stopPropagation();
  game.setPaused(true);
  renderWeaponGrid();
  $('shopOverlay').classList.remove('hidden');
});
$('btnCloseShop').addEventListener('click', () => {
  $('shopOverlay').classList.add('hidden');
  game.setPaused(false);
});

$('btnLevels').addEventListener('click', (e) => {
  e.stopPropagation();
  game.setPaused(true);
  renderLevelGrid();
  $('levelsOverlay').classList.remove('hidden');
});
$('btnCloseLevels').addEventListener('click', () => {
  $('levelsOverlay').classList.add('hidden');
  game.setPaused(false);
});

$('btnLang').addEventListener('click', (e) => {
  e.stopPropagation();
  const next = i18n.lang === 'tr' ? 'en' : 'tr';
  i18n.setLang(next);
  save.lang = next;
  persist();
  applyTranslations();
  game.refreshWeapon();
});

$('btnMute').addEventListener('click', (e) => {
  e.stopPropagation();
  save.muted = !save.muted;
  sound.setMuted(save.muted);
  persist();
  applyTranslations();
});

// Revive buttons
$('btnReviveAd').addEventListener('click', async () => {
  closeRevivePrompt();
  const ok = await sdk.showRewarded('second_chance');
  if (ok) {
    game.reviveFromCheckpoint();
    showToast(i18n.t('revivedToast'));
  } else {
    game.forceInstantRetry();
  }
});
$('btnReviveSkip').addEventListener('click', () => {
  closeRevivePrompt();
  game.forceInstantRetry();
});

// Level Clear buttons
$('btnDoubleAd').addEventListener('click', async () => {
  const btn = $('btnDoubleAd');
  btn.disabled = true;
  const ok = await sdk.showRewarded('double_reward');
  if (ok) {
    const newTotal = game.applyDoubleReward();
    $('clearTotalGold').textContent = `${newTotal}`;
    $('btnDoubleAdText').textContent = i18n.t('doubledDone');
  } else {
    btn.disabled = false;
  }
});
$('btnNextLevel').addEventListener('click', advanceToNextLevel);
$('btnReplayLevel').addEventListener('click', () => {
  $('clearOverlay').classList.add('hidden');
  game.loadLevel(game.level.id);
});

// Relic Chest buttons
$('btnChestAd').addEventListener('click', async () => {
  const btn = $('btnChestAd');
  btn.disabled = true;
  const ok = await sdk.showRewarded('relic_chest');
  btn.disabled = false;
  $('chestOverlay').classList.add('hidden');
  if (ok) {
    if (pendingChestWeapon) {
      save.gold += 60;
      persist();
      game.setTrialWeapon(pendingChestWeapon.id);
      showToast(i18n.t('trialActive', { name: pendingChestWeapon.name[i18n.lang] }) + ' (+60)');
    } else {
      save.gold += 120;
      persist();
      game.refreshWeapon();
      showToast('+120!');
    }
    sound.playCoin();
  }
});
$('btnChestClose').addEventListener('click', () => {
  $('chestOverlay').classList.add('hidden');
});

// Responsive resize
window.addEventListener('resize', () => {
  renderer.resize();
});

// Boot cleanly — 0.5s instant start!
applyTranslations();
game.start();
if (sdk.provider === 'mock' || sdk.provider === 'crazygames-basic') {
  sdk.gameLoadingFinished();
}

// Helpful console handle for inspection (safe, client-only)
window.__FLIP_SLASH__ = { game, sdk, save, LEVELS, WEAPONS, getWeaponById };
