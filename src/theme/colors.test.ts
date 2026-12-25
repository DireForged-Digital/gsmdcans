import { type Colors, palettes } from "./colors";

type Pair = [text: keyof Colors, background: keyof Colors];

const textPairs: Pair[] = [
  ["ink", "surface"],
  ["muted", "surface"],
  ["ink", "card"],
  ["muted", "card"],
  ["ink", "inProgressCard"],
  ["muted", "inProgressCard"],
  ["inProgress", "inProgressCard"],
  ["muted", "endedCard"],
  ["muted", "cancelledCard"],
  ["cancelled", "cancelledCard"],
  ["onHeader", "header"],
  ["onPrimary", "primary"],
  ["info", "infoBackground"],
];
// Icons and control edges.
const shapePairs: Pair[] = [["primary", "surface"]];

describe.each(["light", "dark"] as const)("%s mode", (mode) => {
  const colors = palettes[mode];

  test.each(textPairs)("%s text on %s is at least 4.5:1", (text, background) => {
    expect(contrast(colors[text], colors[background])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(shapePairs)("%s on %s is at least 3:1", (shape, background) => {
    expect(contrast(colors[shape], colors[background])).toBeGreaterThanOrEqual(3);
  });
});

test("the contrast formula gives known answers", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
});

/** https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio */
function contrast(a: string, b: string): number {
  const [darker, lighter] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (lighter + 0.05) / (darker + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
