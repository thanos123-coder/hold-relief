import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("split spending to remove nine excess holds for eleven units", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.purchases.map((t) => t.extra),
    [1, 1, 0],
  );
  assert.equal(r.purchases[0].after, 2);
  assert.equal(r.summary[0].unused, 1);
  assert.equal(r.summary[0].reduction, 9);
});
test("higher budget buys the fourth copy without overspending on the third title", () => {
  const r = analyze({ ...example, settings: [{ budget: 40 }] });
  assert.equal(r.summary[0].spent, 17);
  assert.equal(r.summary[0].remaining, 0);
});
test("two medium purchases beat a single tempting title", () => {
  const titles = [
    ["A", 6, 4],
    ["B", 4, 3],
    ["C", 4, 3],
  ].map(([title, holds, price]) => ({ title, holds, copies: 0, target: holds, price, cap: 1 }));
  assert.equal(analyze({ settings: [{ budget: 6 }], titles }).summary[0].reduction, 8);
});
test("stop before an oversized budget allocates memory", () =>
  assert.throws(() => analyze({ ...example, settings: [{ budget: 10001 }] }), /budget/));

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});
test("budget table matches exhaustive purchases at every budget through 24", () => {
  const titles = [
    { ...example.titles[0], cap: 3 },
    { ...example.titles[1], holds: 13, cap: 2 },
    { ...example.titles[2], holds: 19, cap: 3 },
  ];
  for (let budget = 0; budget <= 24; budget++) {
    let best = 0,
      least = 0;
    for (let a = 0; a <= 3; a++)
      for (let b = 0; b <= 2; b++)
        for (let c = 0; c <= 3; c++) {
          const cost = 6 * a + 5 * b + 3 * c;
          if (cost > budget) continue;
          const gain = Math.min(7, 5 * a) + Math.min(9, 4 * b) + Math.min(15, 4 * c);
          if (gain > best || (gain === best && cost < least)) {
            best = gain;
            least = cost;
          }
        }
    const r = analyze({ settings: [{ budget }], titles });
    assert.deepEqual([r.summary[0].reduction, r.summary[0].spent], [best, least]);
    assert.equal(
      r.purchases.reduce((v, p) => v + p.cost, 0),
      least,
    );
  }
});

test("Marginal hold reduction is bounded by remaining excess and flagged at the cap", () => {
  const x = structuredClone(example);
  const first = analyze(x).purchases[0];
  assert.deepEqual([first.reductionWithOneMore, first.capReached, first.additionalBudget], [2, false, 5]);
  x.titles[0].cap = 1;
  const limited = analyze(x).purchases[0];
  assert.deepEqual([limited.capReached, limited.additionalBudget], [true, ""]);
});

test("Smaller queues can clear twice as many titles at lower total relief", () => {
  const titles = [8, 3, 3].map((holds, i) => ({
    title: String(i),
    holds,
    copies: 0,
    target: holds,
    price: i ? 5 : 10,
    cap: 1,
  }));
  const r = analyze({ settings: [{ budget: 10 }], titles });
  assert.deepEqual(
    r.orderComparison.map((p) => [p.titlesCleared, p.reduction]),
    [
      [1, 8],
      [2, 6],
    ],
  );
  assert.deepEqual(
    r.titleTradeoffs.map((t) => t.copyChange),
    [-1, 1, 1],
  );
});
test("A capped partial gain and a title already at target never count as cleared", () => {
  const x = structuredClone(example);
  x.titles[0].cap = 1;
  x.titles[1].cap = 0;
  const r = analyze(x).orderComparison[1];
  assert.deepEqual([r.titlesCleared, r.reduction, r.spent], [0, 5, 6]);
});
test("Clearance priority agrees with exhaustive title choices across budgets", () => {
  for (let budget = 0; budget <= 19; budget++) {
    const outcomes = [];
    for (let a = 0; a <= 2; a++)
      for (let b = 0; b <= 1; b++)
        if (6 * a + 5 * b <= budget)
          outcomes.push([Number(a === 2) + b, Math.min(7, 5 * a) + 4 * b, 6 * a + 5 * b]);
    outcomes.sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[2] - b[2]);
    const p = analyze({ ...example, settings: [{ budget }] }).orderComparison[1];
    assert.deepEqual([p.titlesCleared, p.reduction, p.spent], outcomes[0]);
  }
});

test("Next clearance subtracts unspent funds and separates queues blocked by caps", () => {
  const titles = [
    { title: "One", holds: 9, copies: 0, target: 5, price: 4, cap: 2 },
    { title: "Two", holds: 12, copies: 0, target: 3, price: 9, cap: 3 },
  ];
  const r = analyze({ settings: [{ budget: 6 }], titles });
  for (const priority of ["Remove excess", "Clear titles"]) {
    const rows = r.nextClearance.filter((t) => t.priority === priority);
    assert.deepEqual(
      rows.map((t) => [t.title, t.excess, t.copiesNeeded, t.orderCost, t.extraBudget]),
      [
        ["One", 4, 1, 4, 2],
        ["Two", 12, 4, "", ""],
      ],
    );
  }
  assert.ok(analyze({ settings: [{ budget: 8 }], titles }).nextClearance.every((t) => t.title === "Two"));
});
