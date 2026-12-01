# AI purchase insights

[Back to README](../README.md)

**Your spending, explained** appears inside Spending overview on the Analysis screen. It offers up to three useful findings from confirmed purchases, with links to the relevant records or next action.

## Supported findings

| Finding | Evidence | Action |
| --- | --- | --- |
| Repeat purchases | The same product appears on multiple purchase records in the selected period | Review purchases and check items already at home |
| Higher recorded unit price | The same confirmed product and unit has an unambiguous higher price on a later date | Compare compatible offers |
| Weekly-list review | Clothing appears in the selected purchase history | Review its inclusion in a grocery shopping list |
| Budget pressure | Spending and open reservations exceed the relevant dated budget | Review purchases, reservations or the target |
| Missing target | No single budget covers the selected dates | Open budget settings |

A large spending category alone does not establish overspending. Budget findings retain the actual budget dates and distinguish recorded spending from reservations. Price comparisons show dates and absolute changes without inferring why prices changed.

## How generation works

Python calculates the evidence and eligible findings. The model selects from those candidates; validated code templates supply the displayed wording, figures and actions. Invalid responses fall back to verified factual cards.

The model receives minimized aggregates and action references. Product names, merchants, account IDs, purchase IDs and receipt images are excluded from the insights payload. Suggestions do not infer waste, health, affordability or household circumstances.

## Loading and freshness

- Generation starts only after **AI suggestions for this period** is selected.
- The section requires at least one confirmed purchase, including periods with zero net spending after returns.
- Empty periods or periods without eligible findings make no model call.
- Changes to the account, household or selected dates discard stale results.
- Relevant writes invalidate local results; backend checks detect changes during generation.
- Results stay in component state. Regeneration is explicit; there is no shared persistent cache.

Endpoint: `POST /households/{household_id}/analysis/insights`, with `start_date` and `end_date`. Responses are `ready`, `fallback` or `no_data`.

Tests cover evidence rules, fallback and stale-result handling. Model selection checks are described in [Evaluation](EVALUATION.md).
