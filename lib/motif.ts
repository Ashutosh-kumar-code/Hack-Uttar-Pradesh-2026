/** Turns a fingerprint into a woven buta. Same record, same weave. */
export const SIZE = 33;
const HALF = (SIZE - 1) / 2;

export const YARNS = [
  { ground: "#b3124f", main: "#f0b429", accent: "#ffe3ea" },
  { ground: "#0d4436", main: "#f0b429", accent: "#f58fb2" },
  { ground: "#27306f", main: "#f3c14b", accent: "#e9edff" },
  { ground: "#7c1f3a", main: "#f2c879", accent: "#6cc0a4" },
  { ground: "#0c5a68", main: "#ffd166", accent: "#ffd9cc" },
  { ground: "#5a2465", main: "#f0b429", accent: "#b7e3cf" },
];

export function weave(hash: string) {
  const bytes = hash.match(/../g)!.map((h) => parseInt(h, 16));
  const bit = (n: number) => (bytes[(n >> 3) % 32] >> (n & 7)) & 1;
  const size = 10 + (bytes[28] % 4);
  const twill = 2 + (bytes[29] % 3);

  // 0 ground, 1 main thread, 2 accent thread
  const cell = (cx: number, cy: number): 0 | 1 | 2 => {
    const x = Math.abs(cx);
    const y = Math.abs(cy);
    const edge = Math.max(x, y);
    if (edge === HALF) return 0;
    if (edge === HALF - 1) return (x + y) % 2 ? 1 : 0;
    const ring = x + y;
    const slant = Math.abs(x - y);
    if (ring > size + 3) {
      // small corner flower, pointing back at the centre
      const c = Math.abs(x - 12) + Math.abs(y - 12);
      if (c > 2 + bit(200)) return 0;
      return c === 0 ? 2 : c % 2 === bit(201) ? 1 : 0;
    }
    if (ring > size) return ring === size + 2 ? 0 : ring === size + 1 ? 1 : slant % 2 ? 0 : 2;
    if (ring === 0) return 2;
    const petal = bit(ring * 3) ^ bit(40 + slant * 2);
    const line = bit(80 + edge) & (slant % twill === 0 ? 1 : 0);
    if (line) return 2;
    return petal ? 1 : bit(120 + ring * 5 + slant) & bit(160 + edge) ? 2 : 0;
  };

  const rows = Array.from({ length: SIZE }, (_, r) => {
    const paths = ["", ""];
    for (let c = 0; c < SIZE; c++) {
      const tone = cell(c - HALF, r - HALF);
      if (!tone) continue;
      let end = c;
      while (end + 1 < SIZE && cell(end + 1 - HALF, r - HALF) === tone) end++;
      paths[tone - 1] += `M${c} ${r}h${end - c + 1}v.86h-${end - c + 1}z`;
      c = end;
    }
    return { main: paths[0], accent: paths[1] };
  });
  return { rows, yarn: YARNS[bytes[30] % YARNS.length] };
}
