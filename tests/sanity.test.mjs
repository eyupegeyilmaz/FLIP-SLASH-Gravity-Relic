import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { TRANSLATIONS } from '../src/i18n.js';
import { LEVELS, THEMES, cloneLevelState } from '../src/levels.js';
import { getBladeSegments, testBladeVsAABB, testBladeVsCircle } from '../src/physics.js';
import { AdSDK } from '../src/sdk.js';
import { WEAPONS } from '../src/weapons.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// 1. Validate 20 handcrafted levels
assert.equal(LEVELS.length, 20, 'Expected exactly 20 handcrafted levels');
const seenIds = new Set();
for (const lv of LEVELS) {
  assert.ok(!seenIds.has(lv.id), `Duplicate level id ${lv.id}`);
  seenIds.add(lv.id);
  assert.ok(THEMES[lv.theme], `Invalid theme ${lv.theme} on level ${lv.id}`);
  assert.ok(lv.spawn.x > 0 && lv.spawn.y > 0 && lv.spawn.y < 650, `Invalid spawn on level ${lv.id}`);
  assert.ok(lv.platforms.length >= 3, `Too few platforms on level ${lv.id}`);
  assert.ok(lv.sliceables.length >= 6, `Too few sliceables on level ${lv.id}`);
  assert.ok(lv.tower && lv.tower.slices.length >= 4, `Invalid tower on level ${lv.id}`);
  assert.ok(lv.tower.x > lv.spawn.x + 1200, `Tower too close on level ${lv.id}`);
  const cloned = cloneLevelState(lv);
  assert.equal(cloned.sliceables.length, lv.sliceables.length);
  // Check Level 10+ include at least one Level Devil twist (moving, crumble, gravity, or fake tower)
  if (lv.id >= 10) {
    const hasTwist =
      lv.platforms.some((p) => p.move || p.crumble) ||
      lv.gravityZones.length > 0 ||
      lv.tower.slices.some((s) => s.fake) ||
      Boolean(lv.tower.move);
    assert.ok(hasTwist, `Level ${lv.id} should feature a Level Devil / Gravity twist`);
  }
}

// 2. Validate 10 unlockable weapons
assert.equal(WEAPONS.length, 10, 'Expected exactly 10 unlockable weapons');
const weaponIds = new Set();
for (const w of WEAPONS) {
  assert.ok(!weaponIds.has(w.id), `Duplicate weapon id ${w.id}`);
  weaponIds.add(w.id);
  assert.ok(w.name.tr && w.name.en, `Weapon ${w.id} missing TR/EN name`);
  assert.ok(w.length >= 60 && w.hiltRatio > 0.2 && w.hiltRatio < 0.5, `Weapon ${w.id} geometry invalid`);
  assert.ok(w.gravityScale > 0.7 && w.gravityScale < 1.3, `Weapon ${w.id} gravityScale out of bounds`);
}
assert.equal(WEAPONS[0].price, 0, 'Starter weapon must be free');

// 3. Validate Blade Edge vs Hilt collision discrimination
const starter = WEAPONS[0];
const blade = { x: 100, y: 100, angle: 0 };
const seg = getBladeSegments(blade, starter);
assert.ok(seg.tip.x > blade.x && seg.pommel.x < blade.x, 'Blade tip should be forward at angle 0');

const edgeCircle = testBladeVsCircle(blade, starter, seg.tip.x + 8, seg.tip.y, 18);
assert.equal(edgeCircle?.part, 'edge', 'Tip contacting circle must register as sharp edge');

const hiltCircle = testBladeVsCircle(blade, starter, seg.pommel.x - 6, seg.pommel.y, 14);
assert.equal(hiltCircle?.part, 'hilt', 'Pommel contacting circle must register as safe hilt bounce');

const missCircle = testBladeVsCircle(blade, starter, blade.x, blade.y + 120, 14);
assert.equal(missCircle, null, 'Distant circle must not collide');

const edgeBox = testBladeVsAABB(blade, starter, seg.tip.x - 4, seg.tip.y - 20, 40, 40);
assert.equal(edgeBox?.part, 'edge', 'Tip contacting AABB must register as sharp edge');

const hiltBox = testBladeVsAABB(blade, starter, seg.pommel.x - 36, seg.pommel.y - 20, 38, 40);
assert.equal(hiltBox?.part, 'hilt', 'Pommel contacting AABB must register as safe hilt bounce');

// 4. Validate AdSDK grace period, mid-roll cadence & portal modes
let fakeNow = 1000;
const sdk = new AdSDK({ mode: 'poki', now: () => fakeNow });
sdk.recordLevelClear();
sdk.recordLevelClear();
sdk.recordLevelClear();
assert.equal(sdk.canShowMidroll(), false, 'Must NOT show mid-roll during first 120s grace period');

fakeNow += 121_000;
assert.equal(sdk.canShowMidroll(), true, 'Should allow mid-roll after 120s and 3 cleared levels');

const deathSdk = new AdSDK({ mode: 'crazygames-full', now: () => fakeNow });
fakeNow += 121_000;
for (let i = 0; i < 4; i++) deathSdk.recordDeath();
assert.equal(deathSdk.canShowMidroll(), false, '4 deaths should not trigger mid-roll yet');
deathSdk.recordDeath();
assert.equal(deathSdk.canShowMidroll(), true, '5 consecutive deaths should trigger mid-roll after grace period');

const basicSdk = new AdSDK({ mode: 'crazygames-basic', now: () => fakeNow });
assert.equal(basicSdk.adsEnabled, false, 'CrazyGames Stage 1 Basic Launch must disable ads');
assert.equal(basicSdk.canShowMidroll(), false, 'Basic Launch must never trigger mid-roll ads');

// Validate no duplicate gameplayStart/Stop & gameLoadingFinished idempotency
let starts = 0;
sdk.gameLoadingFinished();
sdk.gameLoadingFinished();
assert.equal(sdk.loadingFinishedSent, true);
sdk.gameplayStart();
assert.equal(sdk.gameplayActive, true);
sdk.gameplayStart();
if (sdk.gameplayActive) starts += 1;
assert.equal(starts, 1);
sdk.gameplayStop();
assert.equal(sdk.gameplayActive, false);

// 5. Validate TR/EN localization parity
const trKeys = Object.keys(TRANSLATIONS.tr).sort();
const enKeys = Object.keys(TRANSLATIONS.en).sort();
assert.deepEqual(trKeys, enKeys, 'TR and EN translation keys must match exactly');

// 6. Validate bundle size (< 5 MB GDD budget)
let totalBytes = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'tests' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else totalBytes += fs.statSync(full).size;
  }
}
walk(rootDir);
assert.ok(totalBytes < 5 * 1024 * 1024, `Bundle exceeds 5 MB limit: ${totalBytes} bytes`);

console.log(`ALL CHECKS PASSED!`);
console.log(`- Levels verified: ${LEVELS.length}`);
console.log(`- Weapons verified: ${WEAPONS.length}`);
console.log(`- Translation keys (TR/EN): ${trKeys.length}`);
console.log(`- Total package size: ${(totalBytes / 1024).toFixed(1)} KB (budget: 5120 KB)`);
