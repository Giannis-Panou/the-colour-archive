/** Drop counts: whole or decimal ("2", "0.5"), up to two decimal places. Saved as text with a dot. */

/** The count as it should be saved, or null when it isn't one. Reads a comma as a decimal point. */
export function cleanDrops(text: string): string | null {
  const value = text.trim().replace(",", ".");
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(value) || Number(value) <= 0) return null;
  return String(Number(value));
}

/** All of a mix's drops. Rounded, because decimals don't add up exactly (0.1 + 0.2). */
export function totalDrops(paints: { drops: string }[]): number {
  const total = paints.reduce((sum, paint) => sum + (Number(paint.drops) || 0), 0);
  return Math.round(total * 100) / 100;
}
