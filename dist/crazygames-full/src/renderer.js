import { THEMES } from './levels.js';
import { WORLD_HEIGHT } from './physics.js';

export function drawWeaponShape(ctx, weapon, scale = 1) {
  ctx.save();
  ctx.scale(scale, scale);

  const half = weapon.length * 0.5;
  const hiltLen = weapon.length * weapon.hiltRatio;
  const guardX = -half + hiltLen;
  const tipX = half;
  const c = weapon.colors;

  // Soft outer glow for energy/rare blades
  if (weapon.style === 'laser' || weapon.style === 'fang' || weapon.style === 'glaive' || weapon.style === 'scythe') {
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = weapon.style === 'laser' ? 16 : 9;
  }

  // Hilt / Handle
  ctx.fillStyle = c.hilt;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-half, -4.2, hiltLen + 2, 8.4, 3);
  ctx.fill();
  ctx.stroke();

  // Handle wrap lines
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.2;
  for (let x = -half + 5; x < guardX - 2; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, -4);
    ctx.lineTo(x + 2, 4);
    ctx.stroke();
  }

  // Pommel gem
  ctx.fillStyle = c.guard;
  ctx.beginPath();
  ctx.arc(-half, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Blade body by style
  if (weapon.style === 'axe') {
    // Shaft continuation
    ctx.fillStyle = c.hilt;
    ctx.fillRect(guardX - 2, -3.6, tipX - guardX - 4, 7.2);
    // Double-curved axe head near tip
    ctx.fillStyle = c.blade;
    ctx.strokeStyle = c.spine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(guardX + 12, -4);
    ctx.quadraticCurveTo(tipX - 8, -22, tipX, -13);
    ctx.quadraticCurveTo(tipX + 6, 0, tipX, 13);
    ctx.quadraticCurveTo(tipX - 8, 22, guardX + 12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright cutting edge
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tipX - 1, -13);
    ctx.quadraticCurveTo(tipX + 6, 0, tipX - 1, 13);
    ctx.stroke();
  } else if (weapon.style === 'cleaver') {
    ctx.fillStyle = c.blade;
    ctx.strokeStyle = c.spine;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(guardX, -7);
    ctx.lineTo(tipX - 6, -12);
    ctx.lineTo(tipX + 2, -6);
    ctx.lineTo(tipX + 1, 10);
    ctx.lineTo(guardX, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.edge;
    ctx.fillRect(guardX + 2, 5.5, tipX - guardX - 3, 3.5);
  } else if (weapon.style === 'boomerang') {
    ctx.fillStyle = c.blade;
    ctx.strokeStyle = c.spine;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(guardX - 2, -5);
    ctx.quadraticCurveTo(guardX + 22, -19, tipX, -5);
    ctx.lineTo(tipX - 4, 2);
    ctx.quadraticCurveTo(guardX + 18, -8, guardX + 6, 7);
    ctx.lineTo(guardX - 2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(guardX + 2, -5);
    ctx.quadraticCurveTo(guardX + 22, -18, tipX - 1, -5);
    ctx.stroke();
  } else if (weapon.style === 'scythe') {
    ctx.fillStyle = c.hilt;
    ctx.fillRect(guardX - 2, -3, tipX - guardX - 6, 6);
    ctx.fillStyle = c.blade;
    ctx.strokeStyle = c.spine;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tipX - 14, -4);
    ctx.quadraticCurveTo(tipX + 2, -20, tipX + 4, 10);
    ctx.quadraticCurveTo(tipX - 10, 24, guardX + 8, 12);
    ctx.quadraticCurveTo(tipX - 12, 10, tipX - 14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weapon.style === 'laser') {
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = c.spine;
    ctx.beginPath();
    ctx.roundRect(guardX, -6.5, tipX - guardX, 13, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(guardX + 1, -3.2, tipX - guardX - 3, 6.4, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (weapon.style === 'katana' || weapon.style === 'sabre') {
    ctx.fillStyle = c.blade;
    ctx.strokeStyle = c.spine;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(guardX, -5.5);
    ctx.quadraticCurveTo((guardX + tipX) * 0.5, -10.5, tipX, -2.5);
    ctx.quadraticCurveTo((guardX + tipX) * 0.5, 4.5, guardX, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(guardX + 2, 4.5);
    ctx.quadraticCurveTo((guardX + tipX) * 0.5, 3.6, tipX - 1, -2);
    ctx.stroke();
  } else {
    // dagger / fang / glaive
    const w = weapon.style === 'glaive' ? 7.5 : 8.5;
    ctx.fillStyle = c.blade;
    ctx.strokeStyle = c.spine;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(guardX, -w);
    ctx.lineTo(tipX - 14, -w * 0.72);
    ctx.lineTo(tipX + 2, 0);
    ctx.lineTo(tipX - 14, w * 0.72);
    ctx.lineTo(guardX, w);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center bevel highlight
    ctx.fillStyle = c.edge;
    ctx.beginPath();
    ctx.moveTo(guardX + 2, 0);
    ctx.lineTo(tipX - 14, -w * 0.6);
    ctx.lineTo(tipX + 1, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Crossguard
  ctx.shadowBlur = 0;
  ctx.fillStyle = c.guard;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(guardX - 4, -10.5, 7, 21, 3);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.vw = 1280;
    this.vh = 720;
    this.scale = 1;
    this.viewWorldW = 1280;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.vw = Math.max(320, rect.width || window.innerWidth);
    this.vh = Math.max(320, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.vw * this.dpr);
    this.canvas.height = Math.round(this.vh * this.dpr);
    // Keep vertical world consistent; zoom slightly more on narrow portrait phones
    this.scale = this.vh / WORLD_HEIGHT;
    this.viewWorldW = this.vw / this.scale;
  }

  render(state) {
    const ctx = this.ctx;
    const theme = THEMES[state.level.theme] || THEMES.dawn;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Sky & Parallax Background
    this._drawBackground(ctx, theme, state.camX, state.time);

    // 2. World Transform (with smooth camera zoom & micro screen shake)
    const camZoom = state.camZoom || 1;
    const totalScale = this.scale * camZoom;
    const shakeX = (Math.random() - 0.5) * 2 * state.shake;
    const shakeY = (Math.random() - 0.5) * 2 * state.shake;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    ctx.scale(totalScale, totalScale);
    const viewW = this.vw / totalScale;
    const viewH = this.vh / totalScale;
    ctx.translate(-state.camX, -state.camY + (viewH - WORLD_HEIGHT) * 0.5);

    // 3. Gravity-Flip Zones (behind foreground entities)
    for (const gz of state.level.gravityZones) {
      this._drawGravityZone(ctx, gz, state.time);
    }

    // 4. Moving platform rail tracks
    for (const p of state.level.platforms) {
      if (p.move && !p.fallen) {
        this._drawMoveRail(ctx, p);
      }
    }

    // 5. Hazards (lava behind floor edges, spikes & traps on top)
    for (const h of state.level.hazards) {
      if (h.kind === 'lava') {
        this._drawLava(ctx, h, state.time);
      }
    }

    // 6. Platforms
    for (const p of state.level.platforms) {
      this._drawPlatform(ctx, p, theme, state.time);
    }

    // 7. Spikes, Traps & Saws
    for (const h of state.level.hazards) {
      if (h.kind !== 'lava') {
        this._drawHazard(ctx, h, state.time);
      }
    }

    // 8. Final Multiplier Tower
    this._drawTower(ctx, state.level.tower, state.time);

    // 9. Sliceable Props
    for (const s of state.level.sliceables) {
      if (!s.sliced) {
        this._drawSliceable(ctx, s, state.time);
      }
    }

    // 10. Sliced Flying Halves
    for (const half of state.halves) {
      this._drawSlicedHalf(ctx, half);
    }

    // 11. Blade Motion Trail
    this._drawTrail(ctx, state.trail, state.weapon);

    // 12. Player Blade (if alive)
    if (!state.dead) {
      this._drawBlade(ctx, state.blade, state.weapon, state.invulnTimer, state.gravDir, state.time);
    }

    // 13. Particles
    this._drawParticles(ctx, state.particles);

    // 14. Floating Text Popups
    this._drawPopups(ctx, state.popups);

    // 15. Subtle directional indicator chevron near start
    if (state.mode === 'ready' && state.level.id === 1) {
      this._drawStartArcHint(ctx, state.level.spawn, state.time);
    }

    ctx.restore();

    // Soft atmospheric vignette
    const vig = ctx.createRadialGradient(
      this.vw * 0.5, this.vh * 0.45, Math.min(this.vw, this.vh) * 0.34,
      this.vw * 0.5, this.vh * 0.5, Math.max(this.vw, this.vh) * 0.78,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10,6,20,0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.vw, this.vh);

    // Keep unused warning clean
    void viewW;
    ctx.restore();
  }

  _drawBackground(ctx, theme, camX, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.vh);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.55, theme.skyMid);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.vw, this.vh);

    // Sun / Celestial Relic Orb
    const sunX = this.vw * 0.74 - ((camX * 0.02) % (this.vw * 0.4));
    const sunY = this.vh * 0.24;
    const sunR = Math.min(this.vw, this.vh) * 0.1;

    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.1);
    halo.addColorStop(0, theme.sunGlow);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle floating ancient rings around sun
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(time * 0.08);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, sunR * 1.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Parallax Layer 1: Distant low-poly pyramids & ridges
    this._drawRidgeLayer(ctx, theme.farHill, camX * 0.06, this.vh * 0.74, 110, 320, true);
    // Parallax Layer 2: Mid ruins & temple silhouettes
    this._drawRidgeLayer(ctx, theme.midHill, camX * 0.14, this.vh * 0.81, 84, 240, false);
    // Parallax Layer 3: Subtle floating monoliths
    ctx.fillStyle = theme.nearHill;
    ctx.globalAlpha = 0.28;
    const span = 420;
    const offset = -((camX * 0.22) % span);
    for (let x = offset - span; x < this.vw + span; x += span) {
      const bob = Math.sin(time * 1.1 + x * 0.01) * 8;
      ctx.beginPath();
      ctx.moveTo(x + 90, this.vh * 0.34 + bob);
      ctx.lineTo(x + 114, this.vh * 0.4 + bob);
      ctx.lineTo(x + 108, this.vh * 0.56 + bob);
      ctx.lineTo(x + 76, this.vh * 0.56 + bob);
      ctx.lineTo(x + 72, this.vh * 0.4 + bob);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Horizon mist band
    ctx.fillStyle = theme.fog;
    ctx.fillRect(0, this.vh * 0.62, this.vw, this.vh * 0.38);
  }

  _drawRidgeLayer(ctx, color, scroll, baseY, amp, step, pyramids) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-20, this.vh + 20);
    const offset = -(scroll % step);
    let idx = Math.floor(scroll / step);
    for (let x = offset - step; x <= this.vw + step * 2; x += step) {
      const seed = Math.sin(idx * 1.7) * 0.5 + 0.5;
      const peakY = baseY - amp * (0.35 + seed * 0.85);
      if (pyramids) {
        ctx.lineTo(x + step * 0.22, baseY + 8);
        ctx.lineTo(x + step * 0.5, peakY);
        ctx.lineTo(x + step * 0.78, baseY + 8);
      } else {
        ctx.lineTo(x, peakY + 26);
        ctx.lineTo(x + step * 0.28, peakY);
        ctx.lineTo(x + step * 0.58, peakY);
        ctx.lineTo(x + step * 0.75, baseY + 12);
      }
      idx++;
    }
    ctx.lineTo(this.vw + 20, this.vh + 20);
    ctx.closePath();
    ctx.fill();
  }

  _drawMoveRail(ctx, p) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    if (p.move.axis === 'x') {
      ctx.moveTo(p.baseX - p.move.amp + p.w * 0.5, p.baseY + p.h * 0.5);
      ctx.lineTo(p.baseX + p.move.amp + p.w * 0.5, p.baseY + p.h * 0.5);
    } else {
      ctx.moveTo(p.baseX + p.w * 0.5, p.baseY - p.move.amp + p.h * 0.5);
      ctx.lineTo(p.baseX + p.w * 0.5, p.baseY + p.move.amp + p.h * 0.5);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawPlatform(ctx, p, theme, time) {
    const isWood = p.style === 'wood';
    const topC = p.crumble ? '#eab308' : isWood ? theme.woodTop : theme.stoneTop;
    const bodyC = p.crumble ? '#854d0e' : isWood ? theme.woodBody : theme.stoneBody;
    const edgeC = p.crumble ? '#422006' : isWood ? theme.woodEdge : theme.stoneEdge;

    let ox = 0;
    if (p.crumbleTimer !== null && !p.fallen) {
      ox = Math.sin(time * 55) * 4;
    }

    ctx.save();
    ctx.translate(ox, 0);

    // Subtle drop shadow
    ctx.fillStyle = 'rgba(10, 6, 18, 0.25)';
    ctx.beginPath();
    ctx.roundRect(p.x + 5, p.y + 8, p.w, p.h, 8);
    ctx.fill();

    // Main block body
    ctx.fillStyle = bodyC;
    ctx.strokeStyle = edgeC;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 8);
    ctx.fill();
    ctx.stroke();

    // Beveled top cap
    const capH = Math.min(20, p.h * 0.35);
    ctx.fillStyle = topC;
    ctx.beginPath();
    ctx.roundRect(p.x + 2, p.y + 2, p.w - 4, capH, [7, 7, 3, 3]);
    ctx.fill();

    // Architectural stone lines / wood grain
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2;
    if (isWood) {
      for (let gx = p.x + 22; gx < p.x + p.w - 14; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, p.y + 6);
        ctx.lineTo(gx, p.y + p.h - 6);
        ctx.stroke();
      }
    } else {
      for (let gx = p.x + 48; gx < p.x + p.w - 18; gx += 58) {
        ctx.beginPath();
        ctx.moveTo(gx, p.y + capH);
        ctx.lineTo(gx, p.y + Math.min(p.h, 120));
        ctx.stroke();
      }
    }

    // Cracked telegraph for Level Devil crumbling platforms
    if (p.crumble) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      const cx = p.x + p.w * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - 18, p.y + 4);
      ctx.lineTo(cx - 6, p.y + 20);
      ctx.lineTo(cx + 8, p.y + 15);
      ctx.lineTo(cx + 16, p.y + p.h - 6);
      ctx.stroke();
    }

    // Small glowing edge glyph on moving platforms
    if (p.move) {
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(p.x + 14, p.y + p.h * 0.55, 4, 0, Math.PI * 2);
      ctx.arc(p.x + p.w - 14, p.y + p.h * 0.55, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawGravityZone(ctx, gz, time) {
    ctx.save();
    const grad = ctx.createLinearGradient(gz.x, gz.y, gz.x, gz.y + gz.h);
    grad.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
    grad.addColorStop(0.5, 'rgba(56, 228, 200, 0.16)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(gz.x, gz.y, gz.w, gz.h);

    // Side rune boundaries
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -time * 40;
    ctx.beginPath();
    ctx.moveTo(gz.x, gz.y);
    ctx.lineTo(gz.x, gz.y + gz.h);
    ctx.moveTo(gz.x + gz.w, gz.y);
    ctx.lineTo(gz.x + gz.w, gz.y + gz.h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rising chevrons inside zone
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.45)';
    ctx.lineWidth = 3;
    const cols = Math.max(2, Math.floor(gz.w / 140));
    const stepX = gz.w / cols;
    for (let i = 0; i < cols; i++) {
      const cx = gz.x + stepX * (i + 0.5);
      for (let j = 0; j < 5; j++) {
        const py = gz.y + gz.h - (((time * 95 + j * 150 + i * 40) % gz.h));
        ctx.beginPath();
        ctx.moveTo(cx - 16, py + 12);
        ctx.lineTo(cx, py - 4);
        ctx.lineTo(cx + 16, py + 12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawLava(ctx, h, time) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, h.y, 0, h.y + 80);
    grad.addColorStop(0, '#ffd166');
    grad.addColorStop(0.18, '#ff5400');
    grad.addColorStop(0.7, '#9d0208');
    grad.addColorStop(1, '#370617');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(h.x, h.y + h.h);
    ctx.lineTo(h.x, h.y);
    const waveStep = 24;
    for (let x = h.x; x <= h.x + h.w + waveStep; x += waveStep) {
      const wx = Math.min(h.x + h.w, x);
      const wy = h.y + Math.sin(time * 4.5 + wx * 0.045) * 5;
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(h.x + h.w, h.y + h.h);
    ctx.closePath();
    ctx.fill();

    // Glowing crest highlight
    ctx.strokeStyle = 'rgba(255, 240, 150, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = h.x; x <= h.x + h.w; x += waveStep) {
      const wy = h.y + Math.sin(time * 4.5 + x * 0.045) * 5;
      if (x === h.x) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawHazard(ctx, h, time) {
    ctx.save();
    if (h.kind === 'spikes') {
      const count = Math.max(2, Math.round(h.w / 24));
      const sw = h.w / count;
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#4c0519';
      ctx.lineWidth = 2;
      for (let i = 0; i < count; i++) {
        const sx = h.x + i * sw;
        ctx.beginPath();
        if (h.dir === 'down') {
          ctx.moveTo(sx, h.y);
          ctx.lineTo(sx + sw * 0.5, h.y + h.h);
          ctx.lineTo(sx + sw, h.y);
        } else {
          ctx.moveTo(sx, h.y + h.h);
          ctx.lineTo(sx + sw * 0.5, h.y);
          ctx.lineTo(sx + sw, h.y + h.h);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Metallic glint on left slope
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        if (h.dir === 'down') {
          ctx.moveTo(sx + 4, h.y + 2);
          ctx.lineTo(sx + sw * 0.5, h.y + h.h - 4);
          ctx.lineTo(sx + sw * 0.45, h.y + 2);
        } else {
          ctx.moveTo(sx + 4, h.y + h.h - 2);
          ctx.lineTo(sx + sw * 0.5, h.y + 4);
          ctx.lineTo(sx + sw * 0.45, h.y + h.h - 2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e11d48';
      }
    } else if (h.kind === 'trap') {
      // Red unbreakable magma block
      const pulse = 0.85 + Math.sin(time * 6) * 0.15;
      ctx.shadowColor = '#ff2e63';
      ctx.shadowBlur = 12 * pulse;
      ctx.fillStyle = '#9f1239';
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(h.x, h.y, h.w, h.h, 7);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner X rune
      ctx.strokeStyle = '#fecdd3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x + 11, h.y + 11);
      ctx.lineTo(h.x + h.w - 11, h.y + h.h - 11);
      ctx.moveTo(h.x + h.w - 11, h.y + 11);
      ctx.lineTo(h.x + 11, h.y + h.h - 11);
      ctx.stroke();
    } else if (h.kind === 'saw') {
      ctx.translate(h.x, h.y);
      ctx.rotate(time * 7.5);
      const teeth = 10;
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#4c0519';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const rad = i % 2 === 0 ? h.r + 5 : h.r - 5;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(0, 0, h.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c0519';
      ctx.beginPath();
      ctx.arc(0, 0, h.r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawSliceable(ctx, s, time) {
    ctx.save();
    const bob = s.kind === 'pillar' ? 0 : Math.sin(time * 3 + s.x * 0.02) * 4;

    if (s.kind === 'pillar') {
      // Wooden relic pillar
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(s.x + 4, s.y + 4, s.w, s.h);
      ctx.fillStyle = '#9c5a2c';
      ctx.strokeStyle = '#4e2710';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(s.x, s.y, s.w, s.h, 5);
      ctx.fill();
      ctx.stroke();
      // Decorative gold bands
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(s.x + 2, s.y + 18, s.w - 4, 8);
      ctx.fillRect(s.x + 2, s.y + s.h - 28, s.w - 4, 8);
      // Center cut diamond hint
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(s.x + s.w * 0.5, s.y + s.h * 0.5 - 8);
      ctx.lineTo(s.x + s.w * 0.5 + 8, s.y + s.h * 0.5);
      ctx.lineTo(s.x + s.w * 0.5, s.y + s.h * 0.5 + 8);
      ctx.lineTo(s.x + s.w * 0.5 - 8, s.y + s.h * 0.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.translate(s.x, s.y + bob);

      if (s.kind === 'fruit') {
        const rind = s.variant === 'melon' ? '#16a34a' : s.variant === 'citrus' ? '#ea580c' : '#ec4899';
        const inner = s.variant === 'melon' ? '#f43f5e' : s.variant === 'citrus' ? '#facc15' : '#fdba74';
        ctx.fillStyle = rind;
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        // Specular shine
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-s.r * 0.28, -s.r * 0.32, s.r * 0.22, s.r * 0.12, -0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'crystal') {
        const isAmber = s.variant === 'amber';
        ctx.shadowColor = isAmber ? '#ffbe3b' : '#38e4c8';
        ctx.shadowBlur = 14;
        ctx.fillStyle = isAmber ? '#ffbe3b' : '#2dd4bf';
        ctx.strokeStyle = isAmber ? '#fef08a' : '#ccfbf1';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -s.r * 1.18);
        ctx.lineTo(s.r * 0.85, -s.r * 0.18);
        ctx.lineTo(s.r * 0.62, s.r * 1.0);
        ctx.lineTo(0, s.r * 1.15);
        ctx.lineTo(-s.r * 0.65, s.r * 0.9);
        ctx.lineTo(-s.r * 0.85, -s.r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Facet highlight
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.moveTo(0, -s.r * 1.1);
        ctx.lineTo(s.r * 0.35, -s.r * 0.1);
        ctx.lineTo(-s.r * 0.55, -s.r * 0.2);
        ctx.closePath();
        ctx.fill();
      } else if (s.kind === 'shield') {
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'relic') {
        ctx.shadowColor = '#ffbe3b';
        ctx.shadowBlur = 20;
        ctx.rotate(time * 1.5);
        ctx.strokeStyle = 'rgba(255, 240, 170, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 1.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-time * 0.7);
        ctx.fillStyle = '#ffcb47';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -s.r);
        ctx.lineTo(s.r * 0.85, 0);
        ctx.lineTo(0, s.r);
        ctx.lineTo(-s.r * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
    ctx.restore();
  }

  _drawSlicedHalf(ctx, half) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, half.life * 1.4));
    ctx.translate(half.x, half.y);
    ctx.rotate(half.angle);

    if (half.shape === 'rect') {
      ctx.fillStyle = half.color;
      ctx.strokeStyle = half.inner;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-half.w * 0.5, -half.h * 0.5, half.w, half.h, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = half.color;
      ctx.beginPath();
      ctx.arc(0, 0, half.r, half.side > 0 ? 0 : Math.PI, half.side > 0 ? Math.PI : Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = half.inner;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-half.r, 0);
      ctx.lineTo(half.r, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawTower(ctx, tower, time) {
    ctx.save();
    const x = tower.x;
    const w = tower.w;
    let curY = tower.baseY + tower.dy;

    // Monument pedestal shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.roundRect(x + 8, curY + 8, w, tower.totalH + 20, 12);
    ctx.fill();

    // Ornate golden crown finial on top
    ctx.fillStyle = '#ffbe3b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 8, curY);
    ctx.lineTo(x + w * 0.28, curY - 22);
    ctx.lineTo(x + w * 0.5, curY - 8);
    ctx.lineTo(x + w * 0.72, curY - 26);
    ctx.lineTo(x + w - 8, curY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stacked multiplier slices
    for (const sl of tower.slices) {
      const displayLabel = sl.revealed && sl.revealLabel ? sl.revealLabel : sl.label;
      const isTrap = sl.trap || (sl.revealed && sl.revealMult < 0);
      const isFakeShimmer = sl.fake && !sl.revealed && Math.sin(time * 9) > 0.72;

      if (sl.hit) {
        ctx.shadowColor = isTrap ? '#ff4d6d' : '#fff4b8';
        ctx.shadowBlur = 22;
      }

      ctx.fillStyle = isTrap ? '#e11d48' : isFakeShimmer ? '#be123c' : sl.color;
      ctx.strokeStyle = sl.hit ? '#ffffff' : 'rgba(20, 12, 32, 0.55)';
      ctx.lineWidth = sl.hit ? 4 : 2.5;
      ctx.beginPath();
      ctx.roundRect(x, curY, w, sl.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Top inner gloss
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(x + 4, curY + 4, w - 8, Math.min(12, sl.h * 0.24), 4);
      ctx.fill();

      // Label
      ctx.fillStyle = isTrap ? '#fff1f2' : '#140f26';
      ctx.font = `900 ${sl.mult >= 50 || isTrap ? 24 : 22}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(displayLabel, x + w * 0.5, curY + sl.h * 0.52);

      // Tiny warning shimmer icon on fake slices (fair Level Devil clue!)
      if (sl.fake && !sl.revealed) {
        ctx.fillStyle = isFakeShimmer ? '#fff' : 'rgba(255,255,255,0.5)';
        ctx.font = '800 10px sans-serif';
        ctx.fillText('?', x + w - 12, curY + 12);
      }

      curY += sl.h;
    }

    ctx.restore();
  }

  _drawTrail(ctx, trail, weapon) {
    if (trail.length < 2) return;
    ctx.save();
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const t = i / trail.length;
      ctx.strokeStyle = i > trail.length * 0.55 ? weapon.trail[0] : weapon.trail[1];
      ctx.globalAlpha = t * 0.52;
      ctx.lineWidth = Math.max(1.5, t * (weapon.style === 'laser' ? 14 : 9));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBlade(ctx, blade, weapon, invulnTimer, gravDir, time) {
    ctx.save();
    ctx.translate(blade.x, blade.y);

    // Invulnerability shield ring after Second Chance revive
    if (invulnTimer > 0) {
      ctx.strokeStyle = `rgba(56, 228, 200, ${0.45 + Math.sin(time * 20) * 0.3})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, weapon.length * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle upward gravity arrow halo when inverted
    if (gravDir < 0) {
      ctx.fillStyle = 'rgba(216, 180, 254, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.lineTo(-8, -32);
      ctx.lineTo(8, -32);
      ctx.closePath();
      ctx.fill();
    }

    ctx.rotate(blade.angle);
    drawWeaponShape(ctx, weapon, 1);
    ctx.restore();
  }

  _drawParticles(ctx, particles) {
    ctx.save();
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.shape === 'diamond') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawPopups(ctx, popups) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife * 1.4));
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size || 20}px "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 10, 28, 0.78)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color || '#fff';
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  _drawStartArcHint(ctx, spawn, time) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 240, 180, ${0.28 + Math.sin(time * 4) * 0.12})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(spawn.x + 28, spawn.y - 10);
    ctx.quadraticCurveTo(spawn.x + 120, spawn.y - 108, spawn.x + 215, spawn.y - 38);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}
