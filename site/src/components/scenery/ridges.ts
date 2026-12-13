export const WIDTH = 1440;
export const HEIGHT = 640;

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function ridge(seed: number, base: number, amplitude: number, step: number): string {
  const next = random(seed);
  const points: string[] = [`M0 ${HEIGHT}`];
  let y = base;
  for (let x = 0; x <= WIDTH + step; x += step) {
    y = Math.min(HEIGHT - 20, Math.max(base - amplitude, y + (next() - 0.5) * amplitude * 0.9));
    points.push(`L${x} ${Math.round(y)}`);
  }
  points.push(`L${WIDTH} ${HEIGHT} Z`);
  return points.join(" ");
}

export const LAYERS = [
  { seed: 7, base: 250, amplitude: 120, step: 90, fill: "var(--ridge-1)", depth: 0.05 },
  { seed: 19, base: 330, amplitude: 120, step: 72, fill: "var(--ridge-2)", depth: 0.12 },
  { seed: 31, base: 410, amplitude: 110, step: 60, fill: "var(--ridge-3)", depth: 0.2 },
  { seed: 43, base: 490, amplitude: 90, step: 48, fill: "var(--ridge-4)", depth: 0.3 },
  { seed: 57, base: 575, amplitude: 60, step: 40, fill: "var(--ridge-5)", depth: 0.42 },
].map((layer) => ({ ...layer, d: ridge(layer.seed, layer.base, layer.amplitude, layer.step) }));

export const TRAIL = "M120 640 C 260 600, 300 560, 420 548 S 610 500, 700 470 S 860 420, 930 380 S 1060 330, 1120 286";

export const CAMPS = [
  { x: 420, y: 548, label: "Setup steps" },
  { x: 700, y: 470, label: "Contribution rules" },
  { x: 930, y: 380, label: "Architecture map" },
  { x: 1120, y: 286, label: "Good first areas" },
];
