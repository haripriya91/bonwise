# Testing and AI evaluation

[Back to README](../README.md)

Bonwise uses regression tests for application rules and separate live evaluations for model behaviour. LangSmith records workflow traces and numeric evaluation feedback.

## Automated verification

The latest recorded source check passed **260 backend tests**, **16 authentication interaction checks** and the frontend production build. These checks use isolated databases and simulated model/Auth responses. The backend reference run used Python 3.12; the application runtime target is Python 3.14.

```bash
# Project root, with the backend environment active
(cd backend && python -m unittest discover -s tests -v)

# Frontend
cd frontend
npm ci
npm run test:auth
npm run build
```

The tests cover financial calculations, household isolation, input validation, authentication form behaviour and planner controls. Real Google login and email delivery are verified against the configured services.

## Live AI coverage

| Component | Measurements |
| --- | --- |
| Receipt extraction | Merchant, date, currency, total and numeric item-line accuracy on German/English examples |
| Voice capture | Transcript word-error rate and extracted purchase fields |
| Product matching/RAG | Paired baseline/RAG hit@1, hit@3, suggestion precision, abstention and retrieved correction evidence |
| Ask Bonwise | Structured routing, dates, calculated facts and valid evidence references |
| Purchase insights | Valid evidence selections and inclusion of an eligible budget constraint |
| Shopping planner | Edit interpretation and candidate selection within known cost bounds |

Live results have not yet been published. The component evaluations use synthetic reference inputs; they do not measure complete hosted user journeys. Model-quality thresholds are not currently enforced in CI.

## Run the evaluations

From the project root, with backend dependencies installed:

```bash
# List cases and prerequisites without calling providers
python scripts/evaluate_ai_workflows.py

# Run real provider calls using the configured backend/.env
python scripts/evaluate_ai_workflows.py --live --limit 2 \
  --household-id EVALUATION_HOUSEHOLD_UUID \
  --user-id AUTHORIZED_MEMBER_UUID
```

Live runs incur provider charges. RAG requires the configured catalogue/index and an authorized evaluation household. The runner reads context without saving purchases, approving plans or reserving budget. `--limit` controls the sample size; dedicated datasets contain 16 RAG cases and 25 planner-edit cases.

Voice inputs are local files under `private_audio/evaluation/`, each below 2 MB:

- `voice_en.wav`: “On November tenth 2026 I bought two packs of milk at one euro nineteen each and one bread at one euro eighty-nine at Demo Markt. The total was four euros twenty-seven.”
- `voice_de.wav`: “Am zehnten November 2026 habe ich im Demo Markt zwei Packungen Milch zu je einem Euro neunzehn und ein Brot für einen Euro neunundachtzig gekauft. Insgesamt waren es vier Euro siebenundzwanzig.”

Receipt images are generated in memory. Private audio is excluded from Git.

## Results and LangSmith

Results are written to `evaluation-results/live-ai-components.json`, including case counts, scores, failures, latency, model/prompt versions and dataset hashes. Missing prerequisites are marked blocked; provider errors remain in the executed-case denominator. Reports exclude raw receipts, transcripts, model answers and account identifiers.

With LangSmith configured and `LANGSMITH_TRACING=true`, the runner creates a `bonwise_evaluation` trace with numeric feedback. Delivery status is recorded in the JSON report. This provides component-level evaluation; approval, security and full browser journeys are covered separately.

RAG metrics distinguish exact-memory matches from semantic evidence. Transcript word errors and purchase-field accuracy are separate scores. Insight usefulness requires human review, and small synthetic samples do not establish general real-world accuracy.
