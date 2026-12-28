/** Turns a fingerprint into a woven buta. Same record, same weave. The craft picks the family it is drawn in. */
export const SIZE = 33;
const HALF = (SIZE - 1) / 2;

type Yarn = { ground: string; main: string; accent: string };
type Shape = "buta" | "saree" | "phool" | "rings" | "jaal";

export const YARNS: Yarn[] = [
  { ground: "#b3124f", main: "#f0b429", accent: "#ffe3ea" },
  { ground: "#0d4436", main: "#f0b429", accent: "#f58fb2" },
  { ground: "#27306f", main: "#f3c14b", accent: "#e9edff" },
  { ground: "#7c1f3a", main: "#f2c879", accent: "#6cc0a4" },
  { ground: "#0c5a68", main: "#ffd166", accent: "#ffd9cc" },
  { ground: "#5a2465", main: "#f0b429", accent: "#b7e3cf" },
];

// Each craft in the colours and shapes its own work is known for.
const SILK: Yarn[] = [YARNS[0], YARNS[2], YARNS[5], { ground: "#0d4436", main: "#f0b429", accent: "#ffe3ea" }];
const FAMILIES: Record<string, { shape: Shape; yarns: Yarn[] }> = {
  // Rows of small butis on silk, with a zari border of temple teeth
  "banarasi-saree": { shape: "saree", yarns: SILK },
  saree: { shape: "saree", yarns: SILK },
  zardozi: { shape: "buta", yarns: [{ ground: "#5e1224", main: "#e8b84a", accent: "#f6e3a8" }, { ground: "#1b2350", main: "#e8b84a", accent: "#f6e3a8" }, { ground: "#1a1a1a", main: "#d9a93c", accent: "#f3dc9a" }] },
  carpet: { shape: "buta", yarns: [{ ground: "#8e1f1f", main: "#f1dcb4", accent: "#22336b" }, { ground: "#22336b", main: "#e9d6ae", accent: "#b5432f" }] },
  // White thread on soft cloth
  // White flowers embroidered all over soft cloth, with a little shadow work
  chikankari: { shape: "phool", yarns: [{ ground: "#8fb6c4", main: "#ffffff", accent: "#4f7c8c" }, { ground: "#9cc3ad", main: "#ffffff", accent: "#55866b" }, { ground: "#d9a2ad", main: "#ffffff", accent: "#a5636f" }] },
  // Round, thrown or blown
  "black-pottery": { shape: "rings", yarns: [{ ground: "#17140f", main: "#c9ccd1", accent: "#8d939c" }] },
  terracotta: { shape: "rings", yarns: [{ ground: "#b4552d", main: "#f2dcc0", accent: "#2a1b14" }, { ground: "#9a4424", main: "#f6e4cc", accent: "#e8a33c" }] },
  ceramic: { shape: "rings", yarns: [{ ground: "#f4efe4", main: "#1f4e9c", accent: "#3aa7a3" }, { ground: "#1f4e9c", main: "#f4efe4", accent: "#f2c14b" }] },
  glassware: { shape: "rings", yarns: [{ ground: "#4b1d6e", main: "#f2c14b", accent: "#2fbf8f" }, { ground: "#a3122f", main: "#f2c14b", accent: "#5fb4ff" }] },
  brassware: { shape: "rings", yarns: [{ ground: "#2b1d12", main: "#d4a537", accent: "#f1d27a" }] },
  attar: { shape: "rings", yarns: [{ ground: "#6e3410", main: "#f0c264", accent: "#eba3ad" }] },
  // Lattices: carved, printed, woven flat or plaited
  "wood-carving": { shape: "jaal", yarns: [{ ground: "#4a2c1a", main: "#c8915a", accent: "#ecca9c" }] },
  "block-print": { shape: "jaal", yarns: [{ ground: "#22336b", main: "#f3ead8", accent: "#c4553c" }, { ground: "#efe3c8", main: "#b5432f", accent: "#2b2420" }] },
  dari: { shape: "jaal", yarns: [{ ground: "#2a3d7a", main: "#f1e6cf", accent: "#c0392b" }, { ground: "#d6a23c", main: "#2a3d7a", accent: "#f6efe0" }] },
  moonj: { shape: "jaal", yarns: [{ ground: "#d9b56a", main: "#b3124f", accent: "#2f7d4e" }] },
  leather: { shape: "jaal", yarns: [{ ground: "#7e4320", main: "#e3b57f", accent: "#3a2214" }] },
};

export function weave(hash: string, craft = "") {
  const bytes = hash.match(/../g)!.map((h) => parseInt(h, 16));
  const bit = (n: number) => (bytes[(n >> 3) % 32] >> (n & 7)) & 1;
  const family = FAMILIES[craft] ?? { shape: "buta" as Shape, yarns: YARNS };
  const size = 10 + (bytes[28] % 4);
  const twill = 2 + (bytes[29] % 3);

  // 0 ground, 1 main thread, 2 accent thread
  const buta = (x: number, y: number, edge: number): 0 | 1 | 2 => {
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

  // Bands round a centre, like a pot on the wheel or a bangle: each band's pattern comes from the record.
  const petals = 6 + 2 * (bytes[27] % 4);
  const rings = (cx: number, cy: number): 0 | 1 | 2 => {
    const r = Math.round(Math.hypot(cx, cy));
    if (r > HALF - 2) {
      const c = Math.abs(Math.abs(cx) - 13) + Math.abs(Math.abs(cy) - 13);
      return c === 0 ? 2 : c === 1 && bit(202) ? 1 : 0;
    }
    if (r === 0) return 2;
    const turn = (Math.atan2(cy, cx) / (2 * Math.PI) + 1) % 1;
    const sector = Math.floor(turn * petals * (1 + (r >> 3)));
    const kind = (bit(r * 3) << 1) | bit(r * 3 + 1);
    if (kind === 0) return 0; // plain band
    if (kind === 1) return 1; // solid line
    if (kind === 2) return sector % 2 ? 1 : 0; // dashed band
    return sector % 2 ? 2 : r % 2 ? 1 : 0; // petals
  };

  // A diagonal lattice, like a jaali screen or a printed jaal: each cell holds its own small mark.
  const step = 8 + 2 * (bytes[26] % 2);
  const jaal = (x: number, y: number): 0 | 1 | 2 => {
    const u = (x + y) % step;
    const v = (((x - y) % step) + step) % step;
    if (u < 2 || v < 2) return 1; // the screen itself, two threads thick
    const id = Math.floor((x + y) / step) * 7 + Math.floor((x - y + SIZE) / step);
    const d = Math.abs(u - (step + 1) / 2) + Math.abs(v - (step + 1) / 2);
    if (d <= 1) return 2;
    if (d === 2) return bit(id * 2) ? 2 : 0;
    return d === 3 && bit(id * 2 + 1) ? 1 : 0;
  };

  // Small butis, five threads across, as a weaver draws them: # main thread, o accent.
  const BUTIS = [
    ["..#..", ".###.", "##o##", ".###.", "..#.."], // flower
    [".#.#.", "##.##", "..o..", "##.##", ".#.#."], // four petals
    ["..#..", ".#o#.", ".#o#.", "..#..", ".#.#."], // bud
    ["#...#", ".#.#.", "..o..", ".#.#.", "#...#"], // star
    ["..#..", ".#.#.", "#.o.#", ".#.#.", "..#.."], // ring of dots
    ["..#..", ".###.", "#####", ".#o#.", "..#.."], // betel leaf
  ];
  const pick = [BUTIS[bytes[23] % 6], BUTIS[(bytes[23] + 1 + (bytes[22] % 5)) % 6]];
  // Butis set in staggered rows, like brickwork, across the cloth.
  const gap = 8 + (bytes[25] % 2);
  const field = (cx: number, cy: number): 0 | 1 | 2 => {
    const row = Math.floor((cy + 4 * gap + 2) / gap);
    const shift = row % 2 ? Math.floor(gap / 2) : 0;
    const dx = (((cx + shift + 2) % gap) + gap) % gap;
    const dy = (((cy + 2) % gap) + gap) % gap;
    if (dx > 4 || dy > 4) return 0;
    const t = pick[row % 2][dy][dx];
    return t === "#" ? 1 : t === "o" ? 2 : 0;
  };

  // A saree: butis over the body, a narrow edge at the top, a broad zari border of temple teeth below.
  const tooth = 6 + (bytes[24] % 2) * 2;
  const saree = (cx: number, cy: number): 0 | 1 | 2 => {
    const top = cy + HALF; // rows from the top edge
    const low = HALF - cy; // rows from the bottom edge
    if (top === 2 || top === 4) return 1;
    if (top === 3) return cx % 2 ? 2 : 0;
    if (low <= 10 && low >= 2) {
      if (low === 10 || low === 2) return 1;
      if (low === 9) return 0;
      if (low === 3) return ((cx % 2) + 2) % 2 ? 2 : 0;
      const q = 8 - low; // 0 at the tips, 4 at the base
      const t = (((cx + HALF) % tooth) + tooth) % tooth;
      const fromMid = Math.abs(t - (tooth - 1) / 2);
      if (fromMid <= q * 0.75 + 0.5) return q === 2 && fromMid < 1 && bit(220) ? 2 : 1;
      return 0;
    }
    if (top < 7 || low < 12) return 0;
    return field(cx, cy);
  };

  // Chikan: flowers scattered over the whole piece, with a dotted outline like a hem.
  const phool = (cx: number, cy: number, edge: number): 0 | 1 | 2 => {
    if (edge === HALF - 2) return 0;
    if (edge === HALF - 3) return (cx + cy) % 3 === 0 ? 2 : 0;
    return field(cx, cy);
  };

  const cell = (cx: number, cy: number): 0 | 1 | 2 => {
    const x = Math.abs(cx);
    const y = Math.abs(cy);
    const edge = Math.max(x, y);
    if (edge === HALF) return 0;
    if (edge === HALF - 1) return (x + y) % 2 ? 1 : 0;
    if (family.shape === "saree") return saree(cx, cy);
    if (family.shape === "phool") return phool(cx, cy, edge);
    if (family.shape === "rings") return rings(cx, cy);
    if (family.shape === "jaal") return edge === HALF - 2 ? 0 : jaal(x, y);
    return buta(x, y, edge);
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
  return { rows, yarn: family.yarns[bytes[30] % family.yarns.length] };
}
