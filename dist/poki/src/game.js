import { LEVELS, cloneLevelState } from './levels.js';
import {
  BASE_GRAVITY,
  WORLD_HEIGHT,
  clamp,
  getBladeSegments,
  lerp,
  testBladeVsAABB,
  testBladeVsCircle,
} from './physics.js';
import { getWeaponById } from './weapons.js';

export class FlipSlashGame {
  constructor({ renderer, sound, sdk, translator, save, onSave, callbacks }) {
    this.renderer = renderer;
    this.sound = sound;
    this.sdk = sdk;
    this.i18n = translator;
    this.save = save;
    this.onSave = onSave;
    this.cb = callbacks || {};

    this.trialWeaponId = null;
    this.time = 0;
    this.paused = false;
    this.mode = 'ready'; // ready | playing | dying | revive_prompt | cleared
    this.hitstop = 0;
    this.shake = 0;
    this.deathTimer = 0;
    this.reviveUsed = false;
    this.checkpoint = null;
    this.lastProgress = 0;

    this.level = null;
    this.weapon = getWeaponById(this.save.equippedWeapon);
    this.blade = null;
    this.gravDir = 1;
    this.invulnTimer = 0;
    this.bounceCooldown = 0;
    this.stickPlatform = null;
    this.stickOffset = { x: 0, y: 0 };

    this.runGold = 0;
    this.runScore = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.clearData = null;

    this.particles = [];
    this.halves = [];
    this.popups = [];
    this.trail = [];

    this.camX = 0;
    this.camY = 0;
    this.camZoom = 1;

    this._raf = null;
    this._lastTs = 0;
    this._acc = 0;

    this.loadLevel(this.save.currentLevel || 1, { keepReady: true });
  }

  getActiveWeapon() {
    return getWeaponById(this.trialWeaponId || this.save.equippedWeapon);
  }

  setTrialWeapon(weaponId) {
    this.trialWeaponId = weaponId;
    this.weapon = this.getActiveWeapon();
    this.cb.onHudUpdate?.(this.getHudSnapshot());
  }

  refreshWeapon() {
    this.weapon = this.getActiveWeapon();
    this.cb.onHudUpdate?.(this.getHudSnapshot());
  }

  loadLevel(levelId, { keepReady = false, clearTrial = false } = {}) {
    const id = clamp(Math.floor(levelId), 1, LEVELS.length);
    if (clearTrial) this.trialWeaponId = null;
    this.save.currentLevel = id;
    this.onSave?.();

    const def = LEVELS[id - 1];
    this.level = cloneLevelState(def);
    this.weapon = this.getActiveWeapon();
    this.mode = keepReady ? 'ready' : 'ready';
    this.hitstop = 0;
    this.shake = 0;
    this.deathTimer = 0;
    this.reviveUsed = false;
    this.checkpoint = { x: def.spawn.x, y: def.spawn.y, gravDir: 1 };
    this.lastProgress = 0;
    this.clearData = null;

    this._resetBladeAt(def.spawn.x, def.spawn.y, 1, false);
    this.runGold = 0;
    this.runScore = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.particles = [];
    this.halves = [];
    this.popups = [];
    this.trail = [];

    this.camX = Math.max(0, this.blade.x - this.renderer.viewWorldW * 0.28);
    this.camY = 0;
    this.camZoom = 1;

    this.sdk?.gameplayStop?.();
    this.cb.onLevelLoaded?.(this.level.id);
    this.cb.onHudUpdate?.(this.getHudSnapshot());
  }

  _resetBladeAt(x, y, gravDir = 1, giveShield = false) {
    this.blade = {
      x,
      y,
      vx: 0,
      vy: 0,
      angle: -0.58,
      omega: 0,
      stuck: true,
      dead: false,
    };
    this.dead = false;
    this.gravDir = gravDir;
    this.stickPlatform = null;
    this.stickOffset = { x: 0, y: 0 };
    this.bounceCooldown = 0;
    this.invulnTimer = giveShield ? 1.85 : 0;
    this.trail = [];
  }

  reviveFromCheckpoint() {
    if (!this.level || !this.checkpoint) return;
    this.reviveUsed = true;
    this.mode = 'playing';
    this._resetBladeAt(this.checkpoint.x, this.checkpoint.y, this.checkpoint.gravDir || 1, true);
    this.blade.stuck = false;
    this.blade.vx = this.weapon.jumpX * 0.85;
    this.blade.vy = -this.weapon.jumpY * 0.72 * this.gravDir;
    this.blade.omega = this.weapon.flipSpin * 0.85 * this.gravDir;
    this.spawnBurst(this.blade.x, this.blade.y, '#38e4c8', 18, 220, 'diamond');
    this.sdk?.gameplayStart?.();
    this.cb.onHudUpdate?.(this.getHudSnapshot());
  }

  start() {
    if (this._raf) return;
    this._lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this._lastTs) / 1000));
      this._lastTs = now;
      this.update(dt);
      this.render();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
    if (this.paused) this.sdk?.gameplayStop?.();
    else if (this.mode === 'playing') this.sdk?.gameplayStart?.();
  }

  flip() {
    if (this.paused) return false;
    this.sound?.unlock?.();

    if (this.mode === 'ready') {
      this.mode = 'playing';
      this.sdk?.gameplayStart?.();
      this.cb.onFirstInput?.();
    }
    if (this.mode !== 'playing') return false;

    const w = this.weapon;
    const g = this.gravDir;
    this.blade.stuck = false;
    this.stickPlatform = null;
    this.blade.vx = w.jumpX;
    this.blade.vy = -w.jumpY * g;
    this.blade.omega = w.flipSpin * g;
    // Slight nudge away from surface so we don't immediately re-stick
    this.blade.y -= 5 * g;
    this.bounceCooldown = 0.08;

    this.sound?.playFlip?.(w.gravityScale);
    this.spawnBurst(this.blade.x, this.blade.y, w.trail[0], 5, 110, 'circle');
    return true;
  }

  getProgress() {
    if (!this.level) return 0;
    const start = this.level.spawn.x;
    const end = this.level.tower.x;
    return clamp((this.blade.x - start) / Math.max(1, end - start), 0, 1);
  }

  getHudSnapshot() {
    return {
      level: this.level?.id || 1,
      gold: this.save.gold,
      runGold: this.runGold,
      runScore: this.runScore,
      combo: this.combo,
      progress: this.getProgress(),
      gravDir: this.gravDir,
      trialWeaponName: this.trialWeaponId ? this.getActiveWeapon().name[this.i18n.lang] : null,
    };
  }

  update(dt) {
    if (this.paused) return;
    this.time += dt;

    // Gentle idle hover bob before first tap
    if (this.mode === 'ready') {
      this.blade.angle = -0.58 + Math.sin(this.time * 2.6) * 0.14;
      this.blade.y = this.level.spawn.y + Math.sin(this.time * 3.1) * 6;
      this._updateDynamicWorld(dt);
      this._updateFx(dt);
      this._updateCamera(dt);
      return;
    }

    // Decay screen shake & timers
    this.shake = Math.max(0, this.shake - dt * 36);
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this._updateFx(dt * 0.25);
      return;
    }

    if (this.mode === 'dying') {
      this._updateDynamicWorld(dt);
      this._updateFx(dt);
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) {
        this._instantRespawn();
      }
      return;
    }

    if (this.mode === 'revive_prompt' || this.mode === 'cleared') {
      this._updateDynamicWorld(dt);
      this._updateFx(dt);
      this._updateCamera(dt);
      return;
    }

    // Fixed-step physics with 4 substeps per 1/60s tick to prevent tunneling!
    const FIXED = 1 / 60;
    this._acc = Math.min(0.08, this._acc + dt);
    while (this._acc >= FIXED && this.mode === 'playing') {
      this._acc -= FIXED;
      this._stepSimulation(FIXED);
    }

    this._updateFx(dt);
    this._updateCamera(dt);
    this.cb.onHudUpdate?.(this.getHudSnapshot());
  }

  _updateDynamicWorld(dt) {
    const t = this.time;
    for (const p of this.level.platforms) {
      const oldX = p.x;
      const oldY = p.y;
      if (p.fallen) {
        p.vy += 1200 * dt;
        p.y += p.vy * dt;
      } else if (p.move) {
        const s = Math.sin(t * p.move.speed) * p.move.amp;
        if (p.move.axis === 'x') p.x = p.baseX + s;
        else p.y = p.baseY + s;
      }
      if (p.crumbleTimer !== null && !p.fallen) {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.fallen = true;
          p.vy = 40;
          if (this.stickPlatform === p) {
            this.stickPlatform = null;
            this.blade.stuck = false;
          }
        }
      }
      p.dx = p.x - oldX;
      p.dy = p.y - oldY;
    }

    for (const h of this.level.hazards) {
      if (h.move) {
        const s = Math.sin(t * h.move.speed) * h.move.amp;
        if (h.move.axis === 'x') h.x = h.baseX + s;
        else h.y = h.baseY + s;
      }
    }

    if (this.level.tower.move) {
      const m = this.level.tower.move;
      this.level.tower.dy = Math.sin(t * m.speed) * m.amp;
    }
  }

  _stepSimulation(dt) {
    this._updateDynamicWorld(dt);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.bounceCooldown > 0) this.bounceCooldown = Math.max(0, this.bounceCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Track last safe checkpoint for Second Chance revive
    const prog = this.getProgress();
    if (prog > this.lastProgress) this.lastProgress = prog;
    if (this.blade.stuck && this.stickPlatform && !this.stickPlatform.crumble && !this.stickPlatform.fallen) {
      this.checkpoint = {
        x: this.blade.x,
        y: clamp(this.blade.y - 18 * this.gravDir, 110, WORLD_HEIGHT - 160),
        gravDir: this.gravDir,
      };
    }

    // Check Gravity-Flip Zones
    let desiredGrav = 1;
    for (const gz of this.level.gravityZones) {
      if (
        this.blade.x >= gz.x && this.blade.x <= gz.x + gz.w &&
        this.blade.y >= gz.y && this.blade.y <= gz.y + gz.h
      ) {
        desiredGrav = gz.dir;
        break;
      }
    }
    if (desiredGrav !== this.gravDir) {
      this.gravDir = desiredGrav;
      this.blade.omega = -this.blade.omega * 0.65;
      this.sound?.playGravityFlip?.();
      this.spawnBurst(this.blade.x, this.blade.y, '#c084fc', 12, 180, 'diamond');
    }

    // Riding a moving platform if stuck!
    if (this.blade.stuck) {
      if (this.stickPlatform) {
        this.blade.x += this.stickPlatform.dx;
        this.blade.y += this.stickPlatform.dy;
      }
      return;
    }

    const substeps = 4;
    const sdt = dt / substeps;
    const g = BASE_GRAVITY * this.weapon.gravityScale * this.gravDir;

    for (let i = 0; i < substeps; i++) {
      this.blade.vy = clamp(this.blade.vy + g * sdt, -820, 820);
      this.blade.x += this.blade.vx * sdt;
      this.blade.y += this.blade.vy * sdt;
      this.blade.angle += this.blade.omega * sdt;

      // Keep inside gentle sky/bottom bounds
      if (this.blade.y < -140 || this.blade.y > WORLD_HEIGHT + 120) {
        this._triggerDeath();
        return;
      }
      if (this.blade.x < 16) {
        this.blade.x = 16;
        this.blade.vx = Math.abs(this.blade.vx) * 0.5;
      }

      // Check collisions in priority order: Tower -> Sliceables -> Hazards -> Platforms
      if (this._checkTowerCollision()) return;
      this._checkSliceables();
      if (this._checkHazards()) return;
      if (this._checkPlatforms()) return;
    }

    // Record crisp tip trail point
    const { tip } = getBladeSegments(this.blade, this.weapon);
    this.trail.push({ x: tip.x, y: tip.y });
    if (this.trail.length > 15) this.trail.shift();
  }

  _checkSliceables() {
    for (const s of this.level.sliceables) {
      if (s.sliced) continue;
      let hit = null;
      if (s.kind === 'pillar') {
        hit = testBladeVsAABB(this.blade, this.weapon, s.x, s.y, s.w, s.h, 4, 4);
      } else {
        hit = testBladeVsCircle(this.blade, this.weapon, s.x, s.y, s.r);
      }
      if (!hit) continue;

      if (hit.part === 'edge') {
        s.sliced = true;
        this.combo = Math.min(20, this.combo + 1);
        this.comboTimer = 2.4;
        this.save.totalSlices = (this.save.totalSlices || 0) + 1;

        const baseVal = Math.round(s.value * this.weapon.goldMult);
        const comboBonus = 1 + Math.min(1.5, (this.combo - 1) * 0.15);
        const gained = Math.max(1, Math.round(baseVal * comboBonus));
        this.runGold += gained;
        this.runScore += gained * 10;

        // Hitstop juice on big crystals/shields/relics/pillars
        if (s.hitstop) {
          this.hitstop = Math.max(this.hitstop, s.hitstop * this.weapon.hitstopScale);
          this.shake = Math.max(this.shake, 7);
        } else {
          this.shake = Math.max(this.shake, 3.5);
        }

        this.sound?.playSlice?.(this.combo, s.kind === 'pillar' ? 'wood' : s.kind);
        this._spawnSplitHalves(s);

        const col = s.kind === 'crystal'
          ? (s.variant === 'amber' ? '#ffbe3b' : '#38e4c8')
          : s.kind === 'relic' ? '#ffe680'
            : s.kind === 'shield' ? '#fbbf24'
              : s.kind === 'pillar' ? '#d4a373'
                : '#fb7185';
        this.spawnBurst(s.x + (s.w || 0) * 0.5, s.y + (s.h || 0) * 0.5, col, 14, 240, s.kind === 'crystal' ? 'diamond' : 'circle');

        const label = this.combo >= 2 ? `+${gained} x${this.combo}!` : `+${gained}`;
        this.popups.push({
          x: s.x + (s.w || 0) * 0.5,
          y: s.y - 16,
          vy: -78,
          text: label,
          color: this.combo >= 3 ? '#ffe680' : '#ffffff',
          size: this.combo >= 3 ? 24 : 19,
          life: 0.78,
          maxLife: 0.78,
        });
      } else if (this.bounceCooldown <= 0) {
        // Hilt hit on sliceable -> SAFE FUN BOUNCE!
        this._applyHiltBounce(hit.nx ?? -0.6, hit.ny ?? -0.8);
      }
    }
  }

  _checkPlatforms() {
    if (this.bounceCooldown > 0) return false;
    for (const p of this.level.platforms) {
      if (p.fallen) continue;
      const hit = testBladeVsAABB(this.blade, this.weapon, p.x, p.y, p.w, p.h, 2, 4);
      if (!hit) continue;

      if (hit.part === 'edge') {
        // Lodge cleanly into the platform!
        this.blade.stuck = true;
        this.blade.vx = 0;
        this.blade.vy = 0;
        this.blade.omega = 0;
        this.stickPlatform = p;
        // Pull pivot slightly back outside the hit face so blade visibly embeds nicely
        const push = this.weapon.length * 0.24;
        if (hit.ny < -0.5) {
          this.blade.y = p.y - push * 0.7;
          this.blade.angle = Math.PI * 0.42;
        } else if (hit.ny > 0.5) {
          this.blade.y = p.y + p.h + push * 0.7;
          this.blade.angle = -Math.PI * 0.42;
        } else if (hit.nx < 0) {
          this.blade.x = p.x - push * 0.6;
        } else {
          this.blade.x = p.x + p.w + push * 0.6;
        }

        if (p.crumble && p.crumbleTimer === null) {
          p.crumbleTimer = 0.36;
          this.spawnBurst(hit.x, hit.y, '#facc15', 10, 140, 'circle');
        } else {
          this.spawnBurst(hit.x, hit.y, '#e7d5b8', 7, 110, 'circle');
        }
        this.shake = Math.max(this.shake, 3);
        this.sound?.playStick?.();
        return true;
      } else {
        // Hilt bounce off safe platform!
        this._applyHiltBounce(hit.nx, hit.ny);
        return false;
      }
    }
    return false;
  }

  _checkHazards() {
    if (this.invulnTimer > 0) return false;
    for (const h of this.level.hazards) {
      let hit = null;
      if (h.kind === 'saw') {
        hit = testBladeVsCircle(this.blade, this.weapon, h.x, h.y, h.r - 2);
      } else {
        hit = testBladeVsAABB(this.blade, this.weapon, h.x + 4, h.y + 4, Math.max(4, h.w - 8), Math.max(4, h.h - 6), 1, 1);
      }
      if (hit) {
        this._triggerDeath();
        return true;
      }
    }
    return false;
  }

  _checkTowerCollision() {
    const tower = this.level.tower;
    let curY = tower.baseY + tower.dy;
    for (const sl of tower.slices) {
      const hit = testBladeVsAABB(this.blade, this.weapon, tower.x, curY, tower.w, sl.h, 3, 4);
      if (hit) {
        if (hit.part === 'edge') {
          sl.hit = true;
          let finalMult = sl.mult;
          if (sl.fake && !sl.revealed) {
            sl.revealed = true;
            finalMult = sl.revealMult ?? -2;
            this.popups.push({
              x: tower.x + tower.w * 0.5,
              y: curY - 22,
              vy: -60,
              text: this.i18n.t('fakeWord'),
              color: '#ff4d6d',
              size: 28,
              life: 1.2,
              maxLife: 1.2,
            });
          }

          this.blade.stuck = true;
          this.blade.vx = 0;
          this.blade.vy = 0;
          this.blade.omega = 0;
          this.blade.x = tower.x - this.weapon.length * 0.22;
          this.blade.angle = 0.06;

          this.hitstop = 0.05;
          this.shake = finalMult >= 50 ? 14 : 9;
          this.sound?.playTowerClear?.(finalMult);
          if (finalMult >= 50) this.sdk?.happyTime?.();
          this.spawnBurst(
            tower.x + 10,
            curY + sl.h * 0.5,
            finalMult < 0 ? '#ff4d6d' : finalMult >= 50 ? '#e9d5ff' : '#ffbe3b',
            finalMult >= 50 ? 38 : 24,
            340,
            'diamond',
          );

          this._completeLevel(finalMult);
          return true;
        } else if (this.bounceCooldown <= 0) {
          this._applyHiltBounce(-0.85, -0.55);
          return false;
        }
      }
      curY += sl.h;
    }

    // If blade flew past the tower completely, gently bounce it back into the tower or clear at x2
    if (this.blade.x > tower.x + tower.w + 130) {
      this._triggerDeath();
      return true;
    }
    return false;
  }

  _applyHiltBounce(nx, ny) {
    this.bounceCooldown = 0.14;
    const bx = clamp(nx || -0.5, -1, 1);
    const by = clamp(ny || -0.8, -1, 1);
    this.blade.vx = Math.abs(bx) > 0.25 ? bx * 195 : this.weapon.jumpX * 0.72;
    this.blade.vy = (by < 0 ? -Math.max(290, Math.abs(by) * 340) : Math.max(200, by * 280)) * (this.gravDir > 0 ? 1 : -0.85);
    this.blade.omega = -this.weapon.flipSpin * 0.55 * this.gravDir;
    this.sound?.playBounce?.();
    this.spawnBurst(this.blade.x, this.blade.y, '#f8fafc', 7, 130, 'circle');
    this.popups.push({
      x: this.blade.x,
      y: this.blade.y - 26,
      vy: -55,
      text: this.i18n.t('bounceWord'),
      color: '#e2e8f0',
      size: 16,
      life: 0.55,
      maxLife: 0.55,
    });
  }

  _triggerDeath() {
    if (this.mode !== 'playing') return;
    this.dead = true;
    this.shake = 12;
    this.sound?.playDeath?.();
    this.sdk?.recordDeath?.();
    this.spawnBurst(this.blade.x, this.blade.y, '#ff4d6d', 22, 290, 'diamond');
    this.spawnBurst(this.blade.x, this.blade.y, '#ffd166', 12, 210, 'circle');

    // GDD: Second Chance near the finish line (max 1 per level, only when ads enabled)
    if (this.sdk?.adsEnabled && !this.reviveUsed && this.lastProgress >= 0.55) {
      this.mode = 'revive_prompt';
      this.sdk?.gameplayStop?.();
      this.cb.onRevivePrompt?.(Math.round(this.lastProgress * 100));
    } else {
      this.mode = 'dying';
      this.deathTimer = 0.26; // Snappy ~0.25s instant respawn!
    }
  }

  _instantRespawn() {
    this.sdk?.maybeShowCommercialBreak?.('deaths').finally(() => {
      this.loadLevel(this.level.id);
      this.mode = 'playing';
      this.blade.stuck = false;
      this.blade.vx = this.weapon.jumpX * 0.45;
      this.blade.vy = -this.weapon.jumpY * 0.65;
      this.blade.omega = this.weapon.flipSpin * 0.65;
      this.sdk?.gameplayStart?.();
    });
  }

  forceInstantRetry() {
    this.mode = 'dying';
    this.deathTimer = 0.2;
  }

  _completeLevel(mult) {
    this.mode = 'cleared';
    this.sdk?.gameplayStop?.();
    this.sdk?.recordLevelClear?.();

    const baseGold = Math.max(12, this.runGold);
    const totalGold = mult > 0
      ? baseGold * mult
      : Math.max(5, Math.floor(baseGold / Math.abs(mult)));

    const totalScore = Math.max(this.runScore, baseGold * 10) * (mult > 0 ? mult : 1);
    this.save.gold += totalGold;
    if (totalScore > this.save.bestScore) this.save.bestScore = totalScore;
    if (this.level.id >= this.save.unlockedLevel && this.level.id < LEVELS.length) {
      this.save.unlockedLevel = this.level.id + 1;
    }
    const prev = this.save.clearedLevels[this.level.id] || 0;
    this.save.clearedLevels[this.level.id] = Math.max(prev, mult);
    this.onSave?.();

    this.clearData = {
      levelId: this.level.id,
      baseGold,
      mult,
      totalGold,
      doubled: false,
      isTrap: mult < 0,
      isMega: mult >= 50,
    };

    this.cb.onHudUpdate?.(this.getHudSnapshot());
    setTimeout(() => {
      if (this.mode === 'cleared') {
        this.cb.onLevelClear?.(this.clearData, this.save.bestScore);
      }
    }, 520);
  }

  applyDoubleReward() {
    if (!this.clearData || this.clearData.doubled || this.clearData.isTrap) return 0;
    const extra = this.clearData.totalGold;
    this.save.gold += extra;
    this.clearData.totalGold += extra;
    this.clearData.doubled = true;
    this.onSave?.();
    this.sound?.playCoin?.();
    this.cb.onHudUpdate?.(this.getHudSnapshot());
    return this.clearData.totalGold;
  }

  _spawnSplitHalves(s) {
    const cx = s.kind === 'pillar' ? s.x + s.w * 0.5 : s.x;
    const cy = s.kind === 'pillar' ? s.y + s.h * 0.5 : s.y;
    const cutAngle = this.blade.angle;
    const nx = -Math.sin(cutAngle);
    const ny = Math.cos(cutAngle);

    if (s.kind === 'pillar') {
      for (const side of [-1, 1]) {
        this.halves.push({
          shape: 'rect',
          x: cx + side * 6,
          y: cy + side * 18,
          w: s.w,
          h: s.h * 0.5,
          vx: (side * 90) + Math.random() * 60,
          vy: side < 0 ? -240 : -110,
          angle: side * 0.12,
          omega: side * (4 + Math.random() * 3),
          color: '#9c5a2c',
          inner: '#f3d5b5',
          life: 1.15,
        });
      }
      return;
    }

    const palette = s.kind === 'fruit'
      ? { color: s.variant === 'melon' ? '#16a34a' : s.variant === 'citrus' ? '#ea580c' : '#ec4899', inner: '#fff1f2' }
      : s.kind === 'crystal'
        ? { color: s.variant === 'amber' ? '#ffbe3b' : '#2dd4bf', inner: '#ffffff' }
        : s.kind === 'shield'
          ? { color: '#b45309', inner: '#fef08a' }
          : { color: '#ffcb47', inner: '#ffffff' };

    for (const side of [-1, 1]) {
      this.halves.push({
        shape: 'semi',
        side,
        r: s.r,
        x: cx + nx * side * 4,
        y: cy + ny * side * 4,
        vx: nx * side * 135 + 85,
        vy: ny * side * 120 - 180,
        angle: cutAngle,
        omega: side * (5 + Math.random() * 4),
        color: palette.color,
        inner: palette.inner,
        life: 1.1,
      });
    }
  }

  spawnBurst(x, y, color, count = 10, speed = 200, shape = 'circle') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      const maxLife = 0.35 + Math.random() * 0.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 3 + Math.random() * 4.5,
        color,
        shape,
        angle: Math.random() * Math.PI,
        life: maxLife,
        maxLife,
      });
    }
  }

  _updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += 5 * dt;
    }

    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i];
      h.life -= dt;
      if (h.life <= 0) {
        this.halves.splice(i, 1);
        continue;
      }
      h.vy += 900 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.angle += h.omega * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
  }

  _updateCamera(dt) {
    const targetZoom = this.blade.x > this.level.tower.x - 420 ? 0.92 : 1;
    this.camZoom = lerp(this.camZoom, targetZoom, clamp(dt * 3.5, 0, 1));
    const viewW = this.renderer.viewWorldW / this.camZoom;
    const lookAhead = this.mode === 'cleared' ? viewW * 0.45 : viewW * 0.28;
    const maxCamX = Math.max(0, this.level.length - viewW + 220);
    const desiredX = clamp(this.blade.x - lookAhead, 0, maxCamX);
    this.camX = lerp(this.camX, desiredX, clamp(dt * 7.5, 0, 1));
  }

  render() {
    this.renderer.render({
      level: this.level,
      blade: this.blade,
      weapon: this.weapon,
      dead: this.dead,
      invulnTimer: this.invulnTimer,
      gravDir: this.gravDir,
      trail: this.trail,
      particles: this.particles,
      halves: this.halves,
      popups: this.popups,
      camX: this.camX,
      camY: this.camY,
      camZoom: this.camZoom,
      shake: this.shake,
      time: this.time,
      mode: this.mode,
    });
  }
}
