# Hold Relief

Help a librarian allocate a limited acquisition budget among titles whose waiting lists exceed local targets.

At a library acquisitions meeting you have room for a few extra licenses. A title with 17 holds, two copies and a target of five holds per copy has seven excess holds. A third copy removes five of that excess and a fourth removes two.

## Compare two acquisition priorities

Added a second exact order that prioritizes clearing more titles before reducing total excess and minimizing spend. With ten units, one ten-unit license can remove eight excess holds on a single title. Two five-unit licenses that each remove three instead clear two titles and remove six holds.

Added ranked top-ups showing how much extra budget each remaining title needs to reach target under either order.

![Hold Relief offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `orderComparison` in Results. Compare titlesCleared and reduction at the same budget. Use titleTradeoffs to see which copy counts change when more queues reaching target takes priority.

Filter nextClearance by priority. The first affordable route uses any unspent funds before counting extraBudget. A blank amount marks a title blocked by its purchase cap.

A title already within target does not count as cleared. Holds measure demand and cannot determine waiting time. Each top-up keeps the base order intact and can use the same unspent funds. Recalculate before combining purchases.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**River Crossing licenses go on sale** — Cut a River Crossing license from six to three. Two extra copies plus one Night Atlas copy now clear all 11 excess holds for 11 budget units.

Choose **Compare examples** to load the second case and inspect `purchases`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check whether the license cap is reached. The reduction from one more copy is hypothetical if the cap blocks the purchase.

## Input reference

- **`settings`** · One row with budget in whole local currency units for the purchasing period.
  
  Headers — `budget`
- **`titles`** · Use a unique title code, holds for outstanding requests, copies for active licenses, target for allowed holds per copy, price per extra license and cap for the most extra licenses permitted. Use whole counts and positive prices and targets.
  
  Headers — `title`, `holds`, `copies`, `target`, `price`, `cap`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `nextClearance` · 2 sample rows
- `summary` · 1 sample rows
- `purchases` · 3 sample rows
- `orderComparison` · 2 sample rows
- `titleTradeoffs` · 3 sample rows

First row of `orderComparison` from the included example

```json
{
  "priority": "Remove excess",
  "titlesCleared": 1,
  "budget": 12,
  "spent": 11,
  "unused": 1,
  "before": 11,
  "reduction": 9,
  "remaining": 2
}
```

Review purchases for quantities and remaining excess and summary for total spend and unused budget. Compare a tighter cap or a different target before asking acquisitions to check prices.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv orderComparison
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace settings=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `hold-relief --demo`. Remove it with `npm uninstall --global hold-relief`.

## Method and limits

For each title enumerate purchase counts from zero through its cap, stopping when excess reaches zero. Combine those choices by total spend using a budget table. Retain the greatest reduction in excess at each spend and pick the cheapest maximum, keeping the first tie. Limit budget to 10,000 units, 80 titles and 20 extra copies per title.

Holds above target measure queue pressure. They do not predict exact waiting time. Prices must cover comparable license terms.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
