/* The names down the side. Each stays beside its paper, but two are never
   printed over each other: the one in the hand goes where its paper goes,
   and the rest make way. One that has to change sides fades and comes back
   on the other, as there is no way past. */

export interface Label {
  shown: boolean;
  y: number;
  vy: number;
  alpha: number;
  /* Less than 1 while another, more important one is too near. */
  clear: number;
  hop: boolean;
  side: 1 | -1;
  /* The amount, and the one before it while they change over. */
  cents: number;
  was: number;
  t: number;
}

export const newLabel = (): Label => ({ shown: false, y: 0, vy: 0, alpha: 0, clear: 1, hop: false, side: 1, cents: 0, was: 0, t: 1 });

const near = (n: number, to: number, w: number, dt: number) => to + (n - to) * Math.exp(-w * dt);

/* Where each name should be, given where its paper is (null: it has none),
   and which of them goes first. */
function spread(labels: Label[], want: (number | null)[], lead: number, apart: number, [top, foot]: number[]) {
  const at = [...want];
  const rest = want.map((_, i) => i).filter((i) => want[i] !== null && i !== lead);
  rest.sort((a, b) => want[a]! - want[b]! || a - b);
  const first = lead >= 0 ? want[lead] : null;
  if (first === null) {
    rest.forEach((i, k) => {
      if (k) at[i] = Math.max(at[i]!, at[rest[k - 1]]! + apart);
    });
    return at;
  }
  // It has to be clearly past before the others change sides.
  for (const i of rest) if (Math.abs(want[i]! - first) > 5) labels[i].side = want[i]! > first ? 1 : -1;
  // Nor may they be pushed off either end.
  const sided = (side: number) => rest.filter((i) => labels[i].side === side);
  for (const [side, most] of [[-1, (first - top) / apart], [1, (foot - first) / apart]]) {
    const some = sided(side);
    if (side < 0) some.reverse();
    const over = some.length - Math.max(0, Math.floor(most + 0.01));
    for (const i of some.slice(0, Math.max(0, over))) labels[i].side = side < 0 ? 1 : -1;
  }
  let edge = first;
  for (const i of sided(-1).reverse()) edge = at[i] = Math.min(at[i]!, edge - apart);
  edge = first;
  for (const i of sided(1)) edge = at[i] = Math.max(at[i]!, edge + apart);
  return at;
}

export function stepNames(labels: Label[], want: (number | null)[], lead: number, apart: number, ends: number[], dt: number) {
  const at = spread(labels, want, lead, apart, ends);
  labels.forEach((label, i) => {
    const to = at[i];
    if (to !== null) {
      if (label.alpha < 0.02 && label.y !== to) {
        label.y = to;
        label.vy = 0;
        label.hop = false;
      }
      const between = labels.some((o, k) => k !== i && o.shown && o.alpha > 0.05 && (o.y - label.y) * (o.y - to) < 0);
      if (between && i !== lead) label.hop = true;
      if (!label.hop) {
        const w = i === lead ? 34 : 15;
        label.vy += ((to - label.y) * w * w - label.vy * 2 * w) * dt;
        label.y += label.vy * dt;
        if (Math.abs(label.y - to) < 0.05 && Math.abs(label.vy) < 0.5) label.vy = 0;
      }
    }
    const full = to !== null && !label.hop ? 1 : 0;
    if (label.alpha !== full) {
      label.alpha = Math.abs(label.alpha - full) < 0.01 ? full : near(label.alpha, full, full ? 9 : 26, dt);
    }
    if (label.t < 1) {
      label.t = Math.min(1, label.t + dt / 0.28);
    }
  });
  // The one in the hand pushes the others out of its way, as they are not
  // quick enough by themselves.
  if (lead >= 0 && at[lead] !== null) {
    for (const side of [-1, 1]) {
      const line = labels.filter((l, i) => i !== lead && at[i] !== null && !l.hop && l.side === side).sort((a, b) => (a.y - b.y) * side);
      let edge = labels[lead].y;
      for (const label of line) {
        const short = edge + side * apart - label.y;
        if (short * side > 0) label.y += side * Math.min(short * side, 1100 * dt);
        edge = label.y;
      }
    }
  }
  // Whatever the springs did, no two are ever seen in the same place.
  const order = labels.map((_, i) => i).sort((a, b) => rank(b) - rank(a) || a - b);
  function rank(i: number) {
    return i === lead ? 3 : labels[i].shown && !labels[i].hop ? 2 : labels[i].shown ? 1 : 0;
  }
  order.forEach((i, k) => {
    let clear = 1;
    for (const o of order.slice(0, k)) {
      if (labels[o].alpha * labels[o].clear < 0.02) continue;
      clear = Math.min(clear, Math.max(0, (Math.abs(labels[o].y - labels[i].y) - apart * 0.95) / (apart * 0.04)));
    }
    labels[i].clear = Math.min(1, clear);
  });
}
