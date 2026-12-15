# Hold Relief

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Help a librarian allocate a limited acquisition budget among titles whose waiting lists exceed local targets.**

## Who would open it

At a library acquisitions meeting you have room for a few extra licenses. A title with 17 holds, two copies and a target of five holds per copy has seven excess holds. A third copy removes five of that excess and a fourth removes two.

## Compare two acquisition priorities

A selector can reduce the total number of holds above target by concentrating spending on one very popular title. Several smaller queues might remain over their limits. Hold Relief computes one optimal order for total excess removed. A librarian who wants more titles brought back within target must currently try different budgets and rebuild the comparison.

Added a second exact order that prioritizes clearing more titles before reducing total excess and minimizing spend.

Select `orderComparison` in **Results**. Compare titlesCleared and reduction at the same budget. Use titleTradeoffs to see which copy counts change when more queues reaching target takes priority.

**Worked example** — With ten units, one ten-unit license can remove eight excess holds on a single title. Two five-unit licenses that each remove three instead clear two titles and remove six holds.

## Research and comparison

* [Beloit Public Library · Collection development policy](https://beloitlibrary.org/wp-content/uploads/2022/09/Collection-Development-Policy-9.2022.pdf#page=2) — The library describes different holds ratios for popular books and movies. Keep each title’s own threshold when comparing which queues can be brought within target.

* [Collection development policies · Polaris Holds Purchase Alert](https://static.libnet.info/frontend-images/pdfs/ccpl/Library_Policies/Collection_Development_Policy.pdf#page=29) — The weekly purchase alert identifies titles whose demand warrants review using preset holds ratios. Those titles form a natural unit for judging how broadly an order addresses the alerts.

A ratio alert identifies which titles need attention. Hold Relief already accounts for the diminishing gain from the final copy. A second ordering rule can make the cost of clearing more alerts explicit under exactly the same spending cap.

## Design and verification for version 0.2

Compare the existing purchase list with a plan that maximizes the number of previously over-target titles brought within target. Show the difference in copies by title, total excess removed, titles cleared and unspent budget.

For each title retain the affordable quantities up to its cap and the first quantity clearing its excess. Run a second budget table comparing outcomes by titles cleared, then excess removed, then lower spend. Keep a compact quantity history to reconstruct the order. The extra pass has the same budget, title and license bounds as the first.

**Check this case** — With ten units to spend, one ten-unit license could eliminate eight excess holds. Two five-unit licenses for other titles could eliminate three each. The two plans clear one versus two titles and remove eight versus six holds. Exclude titles already within target and never count a capped partial reduction as a clearance.

Neither objective estimates days waited. A hold counts once regardless of how long it has been open, and prices need comparable licensing terms.

**Implementation limits** — A title already within target does not count as cleared. Holds measure demand and cannot determine waiting time.

## Follow-up review

Added ranked top-ups showing how much extra budget each remaining title needs to reach target under either order.

Filter nextClearance by priority. The first affordable route uses any unspent funds before counting extraBudget. A blank amount marks a title blocked by its purchase cap.

**Regression case** — With six budget units and a four-unit copy already ordered, a second copy clearing four holds needs two additional units. A title above its cap has no quoted top-up.

Each top-up keeps the base order intact and can use the same unspent funds. Recalculate before combining purchases.

## Alternate example · River Crossing licenses go on sale

Cut a River Crossing license from six to three. Two extra copies plus one Night Atlas copy now clear all 11 excess holds for 11 budget units.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `purchases` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check whether the license cap is reached. The reduction from one more copy is hypothetical if the cap blocks the purchase.

## Why build a separate tool

Compute excess holds above a per-title copies target and compare integer purchase bundles by the excess they remove, accounting for price and order caps.

Try that task with [Koha-Community/Koha](https://github.com/Koha-Community/Koha) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`library hold ratios stars:>=1000`](https://github.com/search?type=repositories&q=library+hold+ratios+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`library hold ratios in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=library+hold+ratios+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 0 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`settings`** — One row with budget in whole local currency units for the purchasing period.

* **`titles`** — Use a unique title code, holds for outstanding requests, copies for active licenses, target for allowed holds per copy, price per extra license and cap for the most extra licenses permitted. Use whole counts and positive prices and targets.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

For each title enumerate purchase counts from zero through its cap, stopping when excess reaches zero. Combine those choices by total spend using a budget table. Retain the greatest reduction in excess at each spend and pick the cheapest maximum, keeping the first tie. Limit budget to 10,000 units, 80 titles and 20 extra copies per title.

## What to do with the result

Review purchases for quantities and remaining excess and summary for total spend and unused budget. Compare a tighter cap or a different target before asking acquisitions to check prices.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`settings`** — `budget` (number)

* **`titles`** — `title` (string), `holds` (number), `copies` (number), `target` (number), `price` (number), `cap` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`nextClearance`** · 2 → 0 rows. `priority`, `title`, `excess`, `copiesNeeded`, `capRemaining`, `orderCost`, `extraBudget`, `status`.

* **`summary`** · 1 → 1 rows. `budget`, `spent`, `unused`, `before`, `reduction`, `remaining`.

* **`purchases`** · 3 → 3 rows. `title`, `before`, `extra`, `cost`, `after`, `capReached`, `reductionWithOneMore`, `additionalBudget`, `totalCopies`.

* **`orderComparison`** · 2 → 2 rows. `priority`, `titlesCleared`, `budget`, `spent`, `unused`, `before`, `reduction`, `remaining`.

* **`titleTradeoffs`** · 3 → 3 rows. `title`, `before`, `reliefCopies`, `clearanceCopies`, `copyChange`, `reliefExcess`, `clearanceExcess`, `clearanceCost`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Holds above target measure queue pressure. They do not predict exact waiting time. Prices must cover comparable license terms.

## Acceptance cases

An affordable third copy in the example leaves two excess holds. A title already meeting target gets zero extras even with spare budget.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Split spending to remove nine excess holds for eleven units
* Higher budget buys the fourth copy without overspending on the third title
* Two medium purchases beat a single tempting title
* Stop before an oversized budget allocates memory
* Replaying an exported workspace preserves the original rows and result
* Budget table matches exhaustive purchases at every budget through 24
* Marginal hold reduction is bounded by remaining excess and flagged at the cap
* Smaller queues can clear twice as many titles at lower total relief
* A capped partial gain and a title already at target never count as cleared
* Clearance priority agrees with exhaustive title choices across budgets
* Next clearance subtracts unspent funds and separates queues blocked by caps

## Pilot before broader release

Replay a prior purchase round using its actual prices and compare excess removed per unit spent with staff selections.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
