// Lógica pura del juego (sin DOM). Reglas basadas en la wiki de osu!mania (ScoreV1, stable).
export const GRADES = ['max', '300', '200', '100', '50', 'miss'];

// hv = valor del golpe, bv = valor de bono, add = sube el bono, pun = lo baja
const TABLE = {
  max: { hv: 320, bv: 32, add: 2, pun: 0 },
  300: { hv: 300, bv: 32, add: 1, pun: 0 },
  200: { hv: 200, bv: 16, add: 0, pun: 8 },
  100: { hv: 100, bv: 8, add: 0, pun: 24 },
  50: { hv: 50, bv: 4, add: 0, pun: 44 },
  miss: { hv: 0, bv: 0, add: 0, pun: Infinity },
};
const ACC = { max: 300, 300: 300, 200: 200, 100: 100, 50: 50, miss: 0 };

export function windows(od) {
  const d = 3 * od;
  return { max: 16, 300: 64 - d, 200: 97 - d, 100: 127 - d, 50: 151 - d, miss: 188 - d };
}

// Nota normal. delta = tiempoActual - tiempoNota.
export function judgeTap(delta, w) {
  const a = Math.abs(delta);
  for (const g of GRADES.slice(0, 5)) if (a <= w[g]) return g;
  return 'miss';
}

// Cola de nota larga: en osu!mania la ventana de liberación es 1.5x más permisiva.
export function judgeRelease(delta, w) {
  const a = Math.abs(delta) / 1.5;
  for (const g of GRADES.slice(0, 5)) if (a <= w[g]) return g;
  return 'miss';
}

export class Engine {
  constructor(notes, od, keys = 4, svMap = null) {
    this.w = windows(od);
    this.keys = keys;
    this.svMap = svMap;
    // Intervalo de ticks de combo mientras se mantiene una nota larga (~medio beat en osu!mania)
    const baseBL = svMap && svMap.baseBeatLength ? svMap.baseBeatLength : 400;
    this.tickInterval = Math.max(120, Math.min(250, baseBL / 2));
    this.notes = notes.map((n) => ({ ...n, head: null, h: 0, holding: false, broken: false, done: false, touched: false, nextTick: 0 }));
    this.cols = Array.from({ length: keys }, () => []);
    this.notes.forEach((n) => this.cols[n.col].push(n));
    this.ptr = Array(keys).fill(0);
    this.holdingNote = Array(keys).fill(null);
    this.keyDown = Array(keys).fill(false);
    this.pending = []; // notas largas rotas esperando el juicio de su cola
    this.counts = Object.fromEntries(GRADES.map((g) => [g, 0]));
    // Cada nota normal = 1 juicio; cada nota larga = 2 juicios (cabeza + cola, como osu!mania)
    this.total = this.notes.reduce((sum, n) => sum + (n.isLN ? 2 : 1), 0) || 1;
    this.judged = 0; this.score = 0; this.accPoints = 0; this.bonus = 100;
    this.combo = 0; this.maxCombo = 0;
    this.last = null;
    this.lastTime = this.notes.reduce((m, n) => Math.max(m, n.end), 0);
  }

  record(grade, t) {
    const r = TABLE[grade];
    this.counts[grade]++; this.judged++; this.accPoints += ACC[grade];
    if (grade === 'miss') { this.combo = 0; this.bonus = 0; }
    else { this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo); this.bonus = Math.min(100, Math.max(0, this.bonus + r.add - r.pun)); }
    const unit = 500000 / this.total; // mitad base, mitad bono
    this.score += unit * (r.hv / 320) + unit * ((r.bv * Math.sqrt(this.bonus)) / 320);
    this.last = { grade, t };
  }

  advance(col) {
    const l = this.cols[col];
    while (this.ptr[col] < l.length && l[this.ptr[col]].head !== null) this.ptr[col]++;
    return l[this.ptr[col]];
  }

  expire(col, t) {
    let n;
    while ((n = this.advance(col)) && t - n.time > this.w[50]) {
      n.head = 'miss';
      if (n.isLN) {
        n.broken = true;
        this.pending.push(n);
        this.record('miss', t);
      } else {
        n.done = true;
        this.record('miss', t);
      }
    }
  }

  touchPending(t) {
    for (const n of this.pending) {
      if (this.keyDown[n.col] && t >= n.end - this.w[50] * 1.5 && t <= n.end + this.w[100] * 1.5) n.touched = true;
    }
  }

  // Devuelve la nota golpeada (para el sonido) o null.
  press(col, t) {
    this.keyDown[col] = true;
    this.expire(col, t);
    this.touchPending(t);
    const n = this.advance(col);
    if (!n) return null;
    const delta = t - n.time;
    if (delta < -this.w.miss) return null; // demasiado temprano: no tiene efecto
    const g = judgeTap(delta, this.w);
    n.head = g; n.h = Math.abs(delta);
    if (n.isLN) {
      if (g === 'miss') {
        n.broken = true;
        this.pending.push(n);
        this.record('miss', t);
        return null;
      }
      // Registra inmediatamente la cabeza (muestra juicio + suma combo) y comienza a sostener
      this.record(g, t);
      n.holding = true;
      n.nextTick = n.time + this.tickInterval;
      this.holdingNote[col] = n;
      return n;
    }
    n.done = true; this.record(g, t);
    return g === 'miss' ? null : n;
  }

  // Devuelve la nota si se completó la cola de una nota larga (para el sonido) o null.
  release(col, t) {
    this.keyDown[col] = false;
    const n = this.holdingNote[col];
    if (!n) return null;
    this.holdingNote[col] = null; n.holding = false;
    const early = n.end - t;
    if (early > this.w[50] * 1.5) {
      // Soltada demasiado pronto antes de la cola: rompe combo y espera el fin en pending
      n.broken = true;
      this.combo = 0;
      this.bonus = 0;
      this.pending.push(n);
      return null;
    }
    const g = judgeRelease(t - n.end, this.w);
    n.done = true;
    this.record(g, t);
    return g === 'miss' ? null : n;
  }

  update(t) {
    for (let c = 0; c < this.keys; c++) {
      this.expire(c, t);
      const h = this.holdingNote[c];
      if (h) {
        // Sumar ticks de combo mientras mantiene la nota larga presionada (como osu!mania)
        while (t >= h.nextTick && h.nextTick < h.end - 30) {
          this.combo++;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          h.nextTick += this.tickInterval;
        }
        // Si mantiene presionada la tecla demasiado tiempo pasada la cola sin soltar:
        // En osu!mania ScoreV1 penaliza la cola con 50 (Meh) en lugar de regalar MAX.
        if (t - h.end > this.w[50] * 1.5) {
          this.holdingNote[c] = null; h.holding = false;
          h.done = true;
          this.record('50', t);
        }
      }
    }
    this.touchPending(t);
    // Una nota larga rota se juzga al cerrarse la ventana de su cola:
    // MEH (50) si volvió a mantenerla en esa ventana, MISS si no.
    this.pending = this.pending.filter((n) => {
      if (t <= n.end + this.w[100] * 1.5) return true;
      n.done = true; this.record(n.touched ? '50' : 'miss', t);
      return false;
    });
  }

  isFinished(t) { return t > this.lastTime + 1000; }

  stats() {
    const total = this.total || 1;
    const acc = (this.accPoints / (total * 300)) * 100;
    const liveAcc = this.judged ? (this.accPoints / (this.judged * 300)) * 100 : 100;
    const rank = acc >= 100 ? 'SS' : acc > 95 ? 'S' : acc > 90 ? 'A' : acc > 80 ? 'B' : acc > 70 ? 'C' : 'D';
    return { acc, liveAcc, score: Math.round(this.score), rank, maxCombo: this.maxCombo, counts: { ...this.counts } };
  }
}
