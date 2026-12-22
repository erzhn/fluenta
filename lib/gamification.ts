const XP_LEVELS = [0, 500, 1200, 2200, 3500, 5000, 7000, 10000] as const;

const LEVEL_NAMES = [
  "Новичок",
  "Начинающий",
  "Элементарный",
  "Средний",
  "Выше среднего",
  "Продвинутый",
  "Эксперт",
  "Мастер",
] as const;

interface LevelInfo {
  level: number;
  name: string;
  current: number;  // XP into this level
  next: number;     // XP needed for this level
  progress: number; // 0–100
  totalXP: number;
}

export function getLevelFromXP(xp: number): LevelInfo {
  let level = 0;
  for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
    if (xp >= XP_LEVELS[i]) { level = i; break; }
  }
  const isMax = level === XP_LEVELS.length - 1;
  const floorXP = XP_LEVELS[level];
  const ceilXP = isMax ? XP_LEVELS[level] + 3000 : XP_LEVELS[level + 1];
  const current = xp - floorXP;
  const next = ceilXP - floorXP;
  return {
    level,
    name: LEVEL_NAMES[level],
    current,
    next,
    progress: isMax ? 100 : Math.min(100, Math.round((current / next) * 100)),
    totalXP: xp,
  };
}
