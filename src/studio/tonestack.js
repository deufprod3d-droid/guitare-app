// Circuit de tonalité « TMB » (aigus / médiums / graves) des amplis à lampes,
// d'après l'analyse de D. Yeh et J. O. Smith (Fender Bassman '59).
// On calcule la fonction de transfert analogique à partir des valeurs des composants,
// puis on la discrétise (transformation bilinéaire) pour un IIRFilterNode.

// Valeurs des composants : C en farads, R en ohms.
export const STACKS = {
  bassman: { C1: 250e-12, C2: 20e-9, C3: 20e-9, R1: 250e3, R2: 1e6, R3: 25e3, R4: 56e3 },
  blackface: { C1: 250e-12, C2: 100e-9, C3: 47e-9, R1: 250e3, R2: 250e3, R3: 10e3, R4: 100e3 },
  marshall: { C1: 470e-12, C2: 22e-9, C3: 22e-9, R1: 220e3, R2: 1e6, R3: 22e3, R4: 33e3 },
  vox: { C1: 50e-12, C2: 22e-9, C3: 22e-9, R1: 1e6, R2: 1e6, R3: 10e3, R4: 100e3 },
  mesa: { C1: 250e-12, C2: 47e-9, C3: 22e-9, R1: 250e3, R2: 250e3, R3: 25e3, R4: 100e3 },
};

// Coefficients analogiques : H(s) = (b1 s + b2 s² + b3 s³) / (1 + a1 s + a2 s² + a3 s³)
// bass, mid, treble entre 0 et 1 (le potentiomètre de graves est logarithmique).
export function analog(k, bass, mid, treble) {
  const { C1, C2, C3, R1, R2, R3, R4 } = k;
  const l = Math.exp((Math.min(1, Math.max(0, bass)) - 1) * 3.4);
  const m = Math.min(1, Math.max(0.001, mid));
  const t = Math.min(1, Math.max(0, treble));
  const b1 = t * C1 * R1 + m * C3 * R3 + l * (C1 * R2 + C2 * R2) + (C1 * R3 + C2 * R3);
  const b2 = t * (C1 * C2 * R1 * R4 + C1 * C3 * R1 * R4)
    - m * m * (C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + m * (C1 * C3 * R1 * R3 + C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + l * (C1 * C2 * R1 * R2 + C1 * C2 * R2 * R4 + C1 * C3 * R2 * R4)
    + l * m * (C1 * C3 * R2 * R3 + C2 * C3 * R2 * R3)
    + (C1 * C2 * R1 * R3 + C1 * C2 * R3 * R4 + C1 * C3 * R3 * R4);
  const b3 = l * m * (C1 * C2 * C3 * R1 * R2 * R3 + C1 * C2 * C3 * R2 * R3 * R4)
    - m * m * (C1 * C2 * C3 * R1 * R3 * R3 + C1 * C2 * C3 * R3 * R3 * R4)
    + m * (C1 * C2 * C3 * R1 * R3 * R3 + C1 * C2 * C3 * R3 * R3 * R4)
    + t * C1 * C2 * C3 * R1 * R3 * R4 - t * m * C1 * C2 * C3 * R1 * R3 * R4
    + t * l * C1 * C2 * C3 * R1 * R2 * R4;
  const a1 = (C1 * R1 + C1 * R3 + C2 * R3 + C2 * R4 + C3 * R4) + m * C3 * R3 + l * (C1 * R2 + C2 * R2);
  const a2 = m * (C1 * C3 * R1 * R3 - C2 * C3 * R3 * R4 + C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + l * m * (C1 * C3 * R2 * R3 + C2 * C3 * R2 * R3)
    - m * m * (C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + l * (C1 * C2 * R2 * R4 + C1 * C2 * R1 * R2 + C1 * C3 * R2 * R4 + C2 * C3 * R2 * R4)
    + (C1 * C2 * R1 * R4 + C1 * C3 * R1 * R4 + C1 * C2 * R3 * R4 + C1 * C2 * R1 * R3 + C1 * C3 * R3 * R4 + C2 * C3 * R3 * R4);
  const a3 = l * m * (C1 * C2 * C3 * R1 * R2 * R3 + C1 * C2 * C3 * R2 * R3 * R4)
    - m * m * (C1 * C2 * C3 * R1 * R3 * R3 + C1 * C2 * C3 * R3 * R3 * R4)
    + m * (C1 * C2 * C3 * R3 * R3 * R4 + C1 * C2 * C3 * R1 * R3 * R3 - C1 * C2 * C3 * R1 * R3 * R4)
    + l * C1 * C2 * C3 * R1 * R2 * R4 + C1 * C2 * C3 * R1 * R3 * R4;
  return { b: [0, b1, b2, b3], a: [1, a1, a2, a3] };
}

// Gain analogique |H(j2πf)|
export function analogMag(co, f) {
  const w = 2 * Math.PI * f;
  // s = jw : s² = -w², s³ = -j w³
  const re = (p) => p[0] - p[2] * w * w;
  const im = (p) => p[1] * w - p[3] * w * w * w;
  return Math.hypot(re(co.b), im(co.b)) / Math.hypot(re(co.a), im(co.a));
}

// Transformation bilinéaire d'un filtre d'ordre 3
export function digital(co, fs) {
  const c = 2 * fs;
  const [, b1, b2, b3] = co.b;
  const [a0, a1, a2, a3] = co.a;
  const c2 = c * c;
  const c3 = c2 * c;
  const B = [
    -b1 * c - b2 * c2 - b3 * c3,
    -b1 * c + b2 * c2 + 3 * b3 * c3,
    b1 * c + b2 * c2 - 3 * b3 * c3,
    b1 * c - b2 * c2 + b3 * c3,
  ];
  const A = [
    -a0 - a1 * c - a2 * c2 - a3 * c3,
    -3 * a0 - a1 * c + a2 * c2 + 3 * a3 * c3,
    -3 * a0 + a1 * c + a2 * c2 - 3 * a3 * c3,
    -a0 + a1 * c - a2 * c2 + a3 * c3,
  ];
  return { b: B.map((x) => x / A[0]), a: A.map((x) => x / A[0]) };
}

// Gain moyen à mi-course : sert à remettre chaque circuit au même niveau
export function makeup(k) {
  const co = analog(k, 0.5, 0.5, 0.5);
  let s = 0;
  const fs = [100, 200, 400, 800, 1600, 3200];
  fs.forEach((f) => { s += analogMag(co, f); });
  return fs.length / s;
}
