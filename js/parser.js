// Calcula el tiempo visual acumulado (SV) en un instante dado t (búsqueda binaria O(log N)).
export function svAt(svMap, t) {
  if (!svMap || !svMap.segments || !svMap.segments.length) return t;
  const segs = svMap.segments;
  if (t < segs[0].time) {
    return segs[0].sv + (t - segs[0].time) * svMap.initialRate;
  }
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segs[mid].time <= t) lo = mid;
    else hi = mid - 1;
  }
  const s = segs[lo];
  return s.sv + (t - s.time) * s.rate;
}

// Construye la curva continua de Scroll Velocity (SV) a partir de [TimingPoints] de osu!mania.
function buildSvMap(timingPoints, lastNoteTime) {
  if (!timingPoints.length) return { baseBeatLength: 500, initialRate: 1, segments: [] };

  const sorted = [...timingPoints].sort((a, b) => {
    if (a.time !== b.time) return a.time - b.time;
    if (a.uninherited !== b.uninherited) return b.uninherited - a.uninherited; // red line primero
    return a.idx - b.idx;
  });

  const reds = sorted.filter((tp) => tp.uninherited === 1 && tp.beatLength > 0);
  let baseBeatLength = 500;

  if (reds.length === 1) {
    baseBeatLength = reds[0].beatLength;
  } else if (reds.length > 1) {
    const endTime = Math.max(lastNoteTime || 0, reds[reds.length - 1].time + 1);
    const durations = new Map();
    for (let i = 0; i < reds.length; i++) {
      const nextTime = i + 1 < reds.length ? reds[i + 1].time : Math.max(endTime, reds[i].time);
      const dur = Math.max(0, nextTime - reds[i].time);
      const key = Math.round(reds[i].beatLength * 1000);
      const prev = durations.get(key);
      durations.set(key, { dur: (prev ? prev.dur : 0) + dur, bl: reds[i].beatLength });
    }
    let bestDur = -1;
    for (const entry of durations.values()) {
      if (entry.dur > bestDur) {
        bestDur = entry.dur;
        baseBeatLength = entry.bl;
      }
    }
  }

  let curRed = reds.length ? reds[0].beatLength : baseBeatLength;
  let curGreen = 1;
  const initialRate = baseBeatLength / curRed;
  const segments = [];

  for (const tp of sorted) {
    if (tp.uninherited === 1) {
      if (tp.beatLength > 0) {
        curRed = tp.beatLength;
        curGreen = 1; // Toda línea roja resetea el multiplicador heredado en osu!mania
      }
    } else if (tp.beatLength < 0) {
      curGreen = Math.max(0, Math.min(10000, -100 / tp.beatLength));
    }

    const rate = (baseBeatLength / curRed) * curGreen;
    if (!segments.length) {
      segments.push({ time: tp.time, sv: tp.time * initialRate, rate });
    } else {
      const prev = segments[segments.length - 1];
      if (tp.time === prev.time) {
        prev.rate = rate;
      } else {
        const sv = prev.sv + (tp.time - prev.time) * prev.rate;
        segments.push({ time: tp.time, sv, rate });
      }
    }
  }

  return { baseBeatLength, initialRate, segments };
}

// Lee un archivo .osu: notas, OD, teclas, metadatos, efectos de sonido y puntos de SV.
export function parseOsu(text) {
  let section = '', od = 5, keys = 4;
  const meta = { mode: 0, previewTime: -1, title: '', artist: '', creator: '', version: '', video: null, videoOffset: 0, background: null };
  const raw = [];
  const timingPoints = [];
  for (let line of text.split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith('//')) continue;
    if (line[0] === '[') { section = line; continue; }
    const i = line.indexOf(':');
    const k = line.slice(0, i), v = line.slice(i + 1).trim();
    if (section === '[General]') {
      if (k === 'Mode') meta.mode = parseInt(v);
      if (k === 'PreviewTime') meta.previewTime = parseInt(v);
    } else if (section === '[Metadata]') {
      if (k === 'Title') meta.title = v;
      if (k === 'Artist') meta.artist = v;
      if (k === 'Creator') meta.creator = v;
      if (k === 'Version') meta.version = v;
    } else if (section === '[Difficulty]') {
      if (k === 'OverallDifficulty') od = parseFloat(v);
      if (k === 'CircleSize') keys = parseFloat(v);
    } else if (section === '[Events]') {
      const p = line.split(',');
      if (p[0] === 'Video' || p[0] === '1') {
        meta.video = (p[2] || '').replace(/"/g, '').trim();
        meta.videoOffset = parseInt(p[1]) || 0;
      } else if (p[0] === '0' || p[0] === 'Background') {
        const bg = (p[2] || '').replace(/"/g, '').trim();
        if (bg) meta.background = bg;
      }
    } else if (section === '[TimingPoints]') {
      const p = line.split(',');
      const time = parseFloat(p[0]);
      const beatLength = parseFloat(p[1]);
      const uninherited = p[6] !== undefined ? parseInt(p[6]) : (beatLength > 0 ? 1 : 0);
      if (Number.isFinite(time) && Number.isFinite(beatLength)) {
        timingPoints.push({ time, beatLength, uninherited, idx: timingPoints.length });
      }
    } else if (section === '[HitObjects]') raw.push(line.split(','));
  }
  const customSamples = new Set();
  const notes = raw.map((p) => {
    const x = parseInt(p[0]), time = parseInt(p[2]), type = parseInt(p[3]);
    const isLN = (type & 128) !== 0;
    const end = isLN ? parseInt((p[5] || '').split(':')[0]) : time;
    const hitSound = parseInt(p[4]) || 0;

    // hitSample: normalSet:additionSet:index:volume:filename
    let sampleStr = isLN ? (p[5] || '').split(':').slice(1).join(':') : (p[5] || '');
    const sParts = sampleStr.split(':');
    const customSample = sParts[4] ? sParts[4].trim() : '';
    const sampleVolume = parseInt(sParts[3]) || 0;
    if (customSample) customSamples.add(customSample);

    return {
      col: Math.min(keys - 1, Math.floor((x * keys) / 512)),
      time,
      end,
      isLN,
      hitSound,
      customSample,
      sampleVolume,
    };
  });
  notes.sort((a, b) => a.time - b.time || a.col - b.col);
  const lastNoteTime = notes.reduce((m, n) => Math.max(m, n.end), 0);
  const svMap = buildSvMap(timingPoints, lastNoteTime);
  for (const n of notes) {
    n.svTime = svAt(svMap, n.time);
    n.svEnd = n.isLN ? svAt(svMap, n.end) : n.svTime;
  }

  return {
    notes,
    od,
    keys,
    meta,
    svMap,
    lnCount: notes.filter((n) => n.isLN).length,
    customSamples: Array.from(customSamples),
  };
}
