export const pct = (x: number | null | undefined, digits = 1) =>
  x === null || x === undefined ? "N/A" : `${(x * 100).toFixed(digits)}%`;

export const inr = (x: number) =>
  "₹" + Math.round(x).toLocaleString("en-IN");

export function inrShort(x: number) {
  if (x >= 1e7) return `₹${(x / 1e7).toFixed(2)} Cr`;
  if (x >= 1e5) return `₹${(x / 1e5).toFixed(2)} L`;
  return inr(x);
}
