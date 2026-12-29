/* The bill, in cents. Cho Dang Gol is a real restaurant in New York, and these
   are the prices on its menu; the dinner and the people at it are made up. */

export const PLACE = { name: 'CHO DANG GOL', where: '55 W 35th St, New York', note: ['Table 6', 'Fri 7:42 PM'] };

export const ITEMS: { name: string; cents: number }[] = [
  { name: 'Shrimp pancake', cents: 1499 },
  { name: 'Handmade mandu', cents: 1499 },
  { name: 'Bulgogi', cents: 2999 },
  { name: 'Spicy galbi jjim', cents: 4999 },
  { name: 'Cod roe omelet', cents: 1499 },
  { name: 'Seafood tofu stew', cents: 1799 },
  { name: 'Tofu bibimbap', cents: 1699 },
  { name: 'Seafood rice cake', cents: 1799 },
];

export const SUBTOTAL = ITEMS.reduce((sum, item) => sum + item.cents, 0);
export const TAX = Math.round(SUBTOTAL * 0.08875);
export const TIP = Math.round(SUBTOTAL * 0.2);
export const TOTAL = SUBTOTAL + TAX + TIP;

/* Whoever is next at the table: one for each line, if it comes to that. */
export const PEOPLE = ['Mei', 'Sam', 'Jo', 'Kit', 'Ana', 'Leo', 'Noor', 'Tess'];

export const money = (cents: number) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

/* What each group of dishes comes to, with tax and tip shared out in
   proportion. Everyone is rounded down first, then the cents left over go to
   whoever lost most by it, so the shares always add up to the total. */
export function shares(groups: number[][]) {
  const own = groups.map((dishes) => dishes.reduce((sum, i) => sum + ITEMS[i].cents, 0));
  const exact = own.map((cents) => (cents * TOTAL) / SUBTOTAL);
  const out = exact.map(Math.floor);
  let left = TOTAL - out.reduce((a, b) => a + b, 0);
  const order = exact.map((_, i) => i).sort((a, b) => exact[b] - out[b] - (exact[a] - out[a]) || a - b);
  for (const i of order) {
    if (left-- <= 0) break;
    out[i]++;
  }
  return out;
}
