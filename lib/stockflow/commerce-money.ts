// Money uses integer cents; stored database amounts use exact decimal strings.
export const MAX_LINES = 40;
export const MAX_QUANTITY = 1000000;
export const MAX_STOCK = 2147483647;
export function priceCents(value: string): bigint | null {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}
export function decimalString(cents: bigint): string {
  const sign = cents < BigInt(0) ? "-" : "";
  const abs = cents < BigInt(0) ? -cents : cents;
  return sign + String(abs / BigInt(100)) + "." + String(abs % BigInt(100)).padStart(2, "0");
}
export function formatMoney(value: string): string {
  const [whole, fraction = "00"] = value.split(".");
  return "LKR " + BigInt(whole).toLocaleString("en-LK") + "." + fraction.padEnd(2, "0");
}
export function validQuantity(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^\d{1,7}$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= MAX_QUANTITY ? n : null;
}
export type CommerceLine = { productId: string; quantity: number; unitCost?: string };
export function parseLines(raw: string, purchase: boolean): CommerceLine[] {
  if (raw.length > 20000) throw Error("Order is too large.");
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw Error("Invalid product list."); }
  if (!Array.isArray(input) || input.length < 1 || input.length > MAX_LINES) throw Error("Add 1–40 different products.");
  const seen = new Set<string>();
  return input.map((line: unknown) => {
    if (!line || typeof line !== "object") throw Error("Invalid line item.");
    const item = line as Record<string, unknown>;
    if (typeof item.productId !== "string" || !item.productId || item.productId.length > 100 || seen.has(item.productId)) throw Error("Select each product only once.");
    const quantity = validQuantity(item.quantity);
    if (quantity === null) throw Error("Enter a whole quantity between 1 and 1,000,000.");
    seen.add(item.productId);
    if (!purchase) return { productId: item.productId, quantity };
    if (typeof item.unitCost !== "string" || priceCents(item.unitCost) === null) throw Error("Enter a valid unit cost with up to two decimals.");
    return { productId: item.productId, quantity, unitCost: decimalString(priceCents(item.unitCost)!) };
  }).sort((a, b) => a.productId.localeCompare(b.productId));
}
export function sumLines(lines: { quantity: number; unitPrice: string }[]): string {
  let sum = BigInt(0);
  for (const line of lines) {
    const cents = priceCents(line.unitPrice);
    if (cents === null) throw Error("A catalog price is outside the supported range.");
    sum += cents * BigInt(line.quantity);
  }
  return decimalString(sum);
}
