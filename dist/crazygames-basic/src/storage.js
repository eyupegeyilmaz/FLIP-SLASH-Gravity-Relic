const STORAGE_KEY = 'flip_and_slash_gravity_relic_v1';

export const DEFAULT_SAVE = {
  gold: 0,
  bestScore: 0,
  unlockedLevel: 1,
  currentLevel: 1,
  clearedLevels: {},
  unlockedWeapons: ['bronze_relic'],
  equippedWeapon: 'bronze_relic',
  muted: false,
  lang: null,
  totalSlices: 0,
};

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSave() {
  const store = getSafeStorage();
  if (!store) return { ...DEFAULT_SAVE, clearedLevels: {}, unlockedWeapons: ['bronze_relic'] };
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, clearedLevels: {}, unlockedWeapons: ['bronze_relic'] };
    const parsed = JSON.parse(raw);
    const unlockedWeapons = Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length
      ? Array.from(new Set(['bronze_relic', ...parsed.unlockedWeapons]))
      : ['bronze_relic'];
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      gold: Math.max(0, Math.floor(Number(parsed.gold) || 0)),
      bestScore: Math.max(0, Math.floor(Number(parsed.bestScore) || 0)),
      unlockedLevel: Math.min(20, Math.max(1, Math.floor(Number(parsed.unlockedLevel) || 1))),
      currentLevel: Math.min(20, Math.max(1, Math.floor(Number(parsed.currentLevel) || 1))),
      clearedLevels: parsed.clearedLevels && typeof parsed.clearedLevels === 'object' ? { ...parsed.clearedLevels } : {},
      unlockedWeapons,
      equippedWeapon: unlockedWeapons.includes(parsed.equippedWeapon) ? parsed.equippedWeapon : 'bronze_relic',
      muted: Boolean(parsed.muted),
      lang: parsed.lang === 'tr' || parsed.lang === 'en' ? parsed.lang : null,
      totalSlices: Math.max(0, Math.floor(Number(parsed.totalSlices) || 0)),
    };
  } catch {
    return { ...DEFAULT_SAVE, clearedLevels: {}, unlockedWeapons: ['bronze_relic'] };
  }
}

export function writeSave(save) {
  const store = getSafeStorage();
  if (!store) return false;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
