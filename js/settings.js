const KEY = 'osu-mania-web:settings:v1';
const SCORES_KEY = 'osu-mania-web:scores:v1';

export const DEFAULT_NOTE_COLORS = ['#9bb2ff', '#ffffff', '#ffffff', '#9bb2ff'];

export const DEFAULTS = {
  speed: 14,          // 1-40, similar a la velocidad de scroll de osu!mania
  musicVol: 2,        // 0-100 (por defecto 2%)
  sfxVol: 50,         // 0-100
  bgDim: 60,          // 0-100 (oscurecer fondo)
  fieldOpacity: 55,   // 0-100 (opacidad del campo de juego)
  offset: 0,          // ms
  video: true,        // video de fondo (si la canción tiene)
  videoOffsets: {},   // ajuste fino de video por canción (ms)
  pauseOnBlur: false, // false = sigue jugando en segundo plano al cambiar de pestaña
  scroll: 'down',     // 'down' | 'up'
  keys: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'],
  noteColors: [...DEFAULT_NOTE_COLORS],
};

const VOL_INIT_KEY = 'osu-mania-web:vol-default-2';

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEFAULTS, ...raw };
    if (!localStorage.getItem(VOL_INIT_KEY)) {
      s.musicVol = 2;
      localStorage.setItem(VOL_INIT_KEY, 'true');
      saveSettings(s);
    }
    if (!Array.isArray(s.keys) || s.keys.length !== 4) s.keys = [...DEFAULTS.keys];
    if (!Array.isArray(s.noteColors) || s.noteColors.length !== 4) s.noteColors = [...DEFAULT_NOTE_COLORS];
    if (!s.videoOffsets || typeof s.videoOffsets !== 'object') s.videoOffsets = {};
    if (typeof s.pauseOnBlur !== 'boolean') s.pauseOnBlur = false;
    return s;
  } catch { return { ...DEFAULTS, keys: [...DEFAULTS.keys], noteColors: [...DEFAULT_NOTE_COLORS] }; }
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin storage */ }
}

export const keyLabel = (code) => code.replace(/^Key|^Digit/, '').replace('Semicolon', ';');

// ---------- Récords locales (por navegador / PC en localStorage) ----------
export function loadScores() {
  try {
    const raw = JSON.parse(localStorage.getItem(SCORES_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch { return {}; }
}

export function scoreKey(songId, chartFile) {
  return `${songId}::${chartFile}`;
}

export function getBestScore(scores, songId, chartFile) {
  const list = scores[scoreKey(songId, chartFile)];
  return Array.isArray(list) && list.length ? list[0] : null;
}

export function getSongBestRank(scores, song) {
  if (!song || !Array.isArray(song.charts)) return null;
  let best = null;
  for (const c of song.charts) {
    const b = getBestScore(scores, song.id, c);
    if (b && (!best || b.score > best.score)) best = b;
  }
  return best;
}

export function saveScoreRecord(scores, songId, chartFile, entry) {
  const k = scoreKey(songId, chartFile);
  const prevBest = getBestScore(scores, songId, chartFile);
  const isNewRecord = !prevBest || entry.score > prevBest.score;
  const list = Array.isArray(scores[k]) ? [...scores[k]] : [];
  list.push({ ...entry, date: Date.now() });
  list.sort((a, b) => b.score - a.score || b.acc - a.acc);
  scores[k] = list.slice(0, 5);
  try { localStorage.setItem(SCORES_KEY, JSON.stringify(scores)); } catch { /* sin storage */ }
  return { isNewRecord, best: scores[k][0] };
}
