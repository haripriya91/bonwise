# Performance

[Back to README](../README.md)

Bonwise's performance work focuses on reducing database round trips and loading independent dashboard sections separately.

## Recorded API baseline

The authenticated baseline contains five successful requests per scenario:

| Scenario | Median HTTP duration |
| --- | ---: |
| Account memberships (`/me`) | 1,213.55 ms |
| Home combined overview | 2,855.39 ms |
| First five purchases | 2,123.26 ms |
| Spending summary | 1,467.55 ms |
| Offer picker | 2,096.74 ms |

Source: `evaluation-results/authenticated-before.json`. These measurements describe HTTP requests, not browser rendering. Comparable hosted after-change timings have not yet been published.

## Database query improvements

| Operation | Previous reads | Revised reads |
| --- | ---: | ---: |
| Five-purchase page | 8 | 4 |
| Offer picker | 6 | 4 |
| Home offers with linked history | 6 | 4 |
| Home offers without linked history | 6 | 2 |
| Offer comparison | 6 | 3 |
| Activity calendar | 4 | 2 |

Isolated database fixtures verify these query counts. They are implementation measurements, rather than a claimed percentage improvement in hosted response time. Household access, offer validity and product compatibility checks remain enforced.

The dashboard loads budgets and offers independently. Calendar reads select the fields needed for display. Request profiling exposes content-free `Server-Timing` headers. The backend region is configured as Stockholm (`arn1`); deployment region and database location should remain aligned.

## Reproduce the API measurements

Run from the project root in a terminal:

```bash
python scripts/benchmark_readonly.py --authenticated \
  --output evaluation-results/authenticated-after.json

python scripts/compare_performance.py \
  evaluation-results/authenticated-before.json \
  evaluation-results/authenticated-after.json \
  --output evaluation-results/performance-comparison.json
```

The benchmark prompts for credentials and test parameters locally. Equivalent comparisons use the same household, dates, data, network and scenarios. The separate `--ledger-only` mode measures a different Home request and is reported separately.

## Browser and server measurements

Chrome DevTools Performance and Network panels capture page rendering and data readiness. Useful measures include LCP, CLS, INP and the time until budget, calendar and offer data appear. Initial and repeat loads are recorded separately under consistent cache and throttling conditions.

| Server timing | Meaning |
| --- | --- |
| `app` | Application entry to response headers |
| `auth` | Token validation and signing-key lookup |
| `db_connect` | Physical database connection setup |
| `db_query` | SQL cursor execution |
| `ai_stage` | Model/transcription stage, including parsing and validation |
| `retrieval` | Instrumented retrieval work |

These spans can overlap. They exclude some work, such as runtime startup before application entry, database pool wait and row fetching. No representative browser before/after comparison has been published.

Database connectivity diagnostics: `python scripts/diagnose_database.py`. Credentials, authenticated HAR files and raw response bodies remain outside published measurements.
