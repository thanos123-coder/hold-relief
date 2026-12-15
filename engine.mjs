function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function single(data, name = "settings") {
  ok(Array.isArray(data) && data.length === 1, "Provide exactly one row in " + name);
  return data[0];
}

export const example = {
  settings: [{ budget: 12 }],
  titles: [
    { title: "River Crossing", holds: 17, copies: 2, target: 5, price: 6, cap: 2 },
    { title: "Night Atlas", holds: 8, copies: 1, target: 4, price: 5, cap: 1 },
    { title: "Blue Hour", holds: 3, copies: 1, target: 4, price: 3, cap: 1 },
  ],
};
export function analyze({ settings, titles }) {
  const { budget } = single(settings);
  whole(budget, "budget", 0, 10000);
  rows(titles, "titles", ["title"], 80, 1);
  const pressure = titles.map((t) => {
    whole(t.holds, "holds");
    whole(t.copies, "copies");
    whole(t.target, "target", 1);
    whole(t.price, "price", 1);
    whole(t.cap, "cap", 0, 20);
    return Math.max(0, t.holds - t.copies * t.target);
  });
  const before = pressure.reduce((sum, n) => sum + n, 0);
  function plan(clearFirst) {
    // One additional cleared title beats every possible change in total excess.
    // The highest composite score stays below 6.5 billion with these input bounds.
    const bonus = clearFirst ? before + 1 : 0;
    let score = new Float64Array(budget + 1).fill(-1);
    score[0] = 0;
    const history = [];
    for (const [i, t] of titles.entries()) {
      const excess = pressure[i];
      const max = Math.min(t.cap, Math.ceil(excess / t.target), Math.floor(budget / t.price));
      const next = new Float64Array(budget + 1).fill(-1),
        choice = new Uint8Array(budget + 1);
      for (let spent = 0; spent <= budget; spent++) {
        if (score[spent] < 0) continue;
        for (let n = 0; n <= max; n++) {
          const cost = spent + n * t.price;
          if (cost > budget) break;
          const gain = Math.min(excess, n * t.target);
          const value = score[spent] + gain + (excess > 0 && gain === excess ? bonus : 0);
          if (value > next[cost]) {
            next[cost] = value;
            choice[cost] = n;
          }
        }
      }
      score = next;
      history.push(choice);
    }
    let spent = 0;
    for (let n = 1; n <= budget; n++) if (score[n] > score[spent]) spent = n;
    let cursor = spent,
      remaining = 0,
      cleared = 0;
    const purchases = [];
    for (let i = titles.length - 1; i >= 0; i--) {
      const t = titles[i],
        extra = history[i][cursor],
        cost = extra * t.price;
      const after = Math.max(0, pressure[i] - extra * t.target);
      purchases.push({
        title: t.title,
        before: pressure[i],
        extra,
        cost,
        after,
        capReached: extra === t.cap,
        reductionWithOneMore: Math.min(after, t.target),
        additionalBudget: after && extra < t.cap ? Math.max(0, t.price - (budget - spent)) : "",
        totalCopies: t.copies + extra,
      });
      cursor -= cost;
      remaining += after;
      if (pressure[i] > 0 && !after) cleared++;
    }
    return {
      purchases: purchases.reverse(),
      cleared,
      totals: { budget, spent, unused: budget - spent, before, reduction: before - remaining, remaining },
    };
  }
  const relief = plan(false),
    breadth = plan(true);
  const titleTradeoffs = relief.purchases.map((r, i) => {
    const alt = breadth.purchases[i];
    return {
      title: r.title,
      before: r.before,
      reliefCopies: r.extra,
      clearanceCopies: alt.extra,
      copyChange: alt.extra - r.extra,
      reliefExcess: r.after,
      clearanceExcess: alt.after,
      clearanceCost: alt.cost,
    };
  });
  // Keep each order intact and use its unspent funds before asking for
  // extra budget. A cap cannot be overcome by additional budget alone.
  const nextClearance = [];
  for (const [priority, base] of [
    ["Remove excess", relief],
    ["Clear titles", breadth],
  ]) {
    const choices = [];
    for (const [i, p] of base.purchases.entries()) {
      if (!p.after) continue;
      const t = titles[i],
        copiesNeeded = Math.ceil(p.after / t.target),
        freeCapacity = t.cap - p.extra;
      const allowed = copiesNeeded <= freeCapacity;
      const cost = copiesNeeded * t.price;
      choices.push({
        priority,
        title: p.title,
        excess: p.after,
        copiesNeeded,
        capRemaining: freeCapacity,
        orderCost: allowed ? cost : "",
        extraBudget: allowed ? Math.max(0, cost - base.totals.unused) : "",
        status: allowed ? "Can clear" : "Purchase cap prevents clearance",
      });
    }
    choices.sort(
      (a, b) =>
        Number(a.extraBudget === "") - Number(b.extraBudget === "") ||
        a.extraBudget - b.extraBudget ||
        b.excess - a.excess,
    );
    nextClearance.push(...choices);
  }
  return {
    nextClearance,
    summary: [relief.totals],
    purchases: relief.purchases,
    orderComparison: [
      { priority: "Remove excess", titlesCleared: relief.cleared, ...relief.totals },
      { priority: "Clear titles", titlesCleared: breadth.cleared, ...breadth.totals },
    ],
    titleTradeoffs,
  };
}
