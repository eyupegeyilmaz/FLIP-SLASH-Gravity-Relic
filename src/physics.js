// Pure geometry & blade collision math (shared by browser game and headless tests)

export const WORLD_HEIGHT = 720;
export const BASE_GRAVITY = 1120;

export function getBladeSegments(blade, weapon) {
  const cos = Math.cos(blade.angle);
  const sin = Math.sin(blade.angle);
  const half = weapon.length * 0.5;
  const hiltLen = weapon.length * weapon.hiltRatio;
  // Blade spans from pommel (-half) through guard (-half + hiltLen) to tip (+half)
  const pommel = {
    x: blade.x - cos * half,
    y: blade.y - sin * half,
  };
  const guard = {
    x: blade.x + cos * (-half + hiltLen),
    y: blade.y + sin * (-half + hiltLen),
  };
  const tip = {
    x: blade.x + cos * half,
    y: blade.y + sin * half,
  };
  return { pommel, guard, tip, cos, sin };
}

export function distSqPointToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    const dx = px - ax;
    const dy = py - ay;
    return { distSq: dx * dx + dy * dy, t: 0, cx: ax, cy: ay };
  }
  let t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return { distSq: dx * dx + dy * dy, t, cx, cy };
}

export function segmentIntersectsCircle(ax, ay, bx, by, cx, cy, r) {
  const res = distSqPointToSegment(cx, cy, ax, ay, bx, by);
  return {
    hit: res.distSq <= r * r,
    cx: res.cx,
    cy: res.cy,
    t: res.t,
    dist: Math.sqrt(res.distSq),
  };
}

// Liang-Barsky segment vs axis-aligned bounding box
export function segmentIntersectsAABB(ax, ay, bx, by, rx, ry, rw, rh, pad = 0) {
  const minX = rx - pad;
  const minY = ry - pad;
  const maxX = rx + rw + pad;
  const maxY = ry + rh + pad;

  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;

  const checks = [
    [-dx, ax - minX],
    [dx, maxX - ax],
    [-dy, ay - minY],
    [dy, maxY - ay],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }

  const hx = ax + dx * t0;
  const hy = ay + dy * t0;
  // Approximate outward normal of nearest face
  const dLeft = Math.abs(hx - minX);
  const dRight = Math.abs(maxX - hx);
  const dTop = Math.abs(hy - minY);
  const dBottom = Math.abs(maxY - hy);
  const minD = Math.min(dLeft, dRight, dTop, dBottom);
  let nx = 0;
  let ny = -1;
  if (minD === dLeft) { nx = -1; ny = 0; }
  else if (minD === dRight) { nx = 1; ny = 0; }
  else if (minD === dBottom) { nx = 0; ny = 1; }

  return { hit: true, t: t0, x: hx, y: hy, nx, ny };
}

/**
 * Classifies blade collision against a circle (fruits, crystals, shields, relics).
 * Sharp edge takes priority if both overlap (feels generous & heroic!).
 */
export function testBladeVsCircle(blade, weapon, cx, cy, r) {
  const { pommel, guard, tip } = getBladeSegments(blade, weapon);
  const edgeHit = segmentIntersectsCircle(guard.x, guard.y, tip.x, tip.y, cx, cy, r + weapon.bladeRadius * 0.65);
  if (edgeHit.hit) {
    return { part: 'edge', x: edgeHit.cx, y: edgeHit.cy };
  }
  const hiltHit = segmentIntersectsCircle(pommel.x, pommel.y, guard.x, guard.y, cx, cy, r + 6);
  if (hiltHit.hit) {
    const dx = blade.x - cx;
    const dy = blade.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { part: 'hilt', x: hiltHit.cx, y: hiltHit.cy, nx: dx / len, ny: dy / len };
  }
  return null;
}

/**
 * Classifies blade collision against an AABB (pillars, platforms, tower slices, hazards).
 */
export function testBladeVsAABB(blade, weapon, rx, ry, rw, rh, edgePad = 4, hiltPad = 5) {
  const { pommel, guard, tip } = getBladeSegments(blade, weapon);
  const edgeHit = segmentIntersectsAABB(guard.x, guard.y, tip.x, tip.y, rx, ry, rw, rh, edgePad);
  if (edgeHit) {
    return { part: 'edge', ...edgeHit };
  }
  const hiltHit = segmentIntersectsAABB(pommel.x, pommel.y, guard.x, guard.y, rx, ry, rw, rh, hiltPad);
  if (hiltHit) {
    return { part: 'hilt', ...hiltHit };
  }
  return null;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
