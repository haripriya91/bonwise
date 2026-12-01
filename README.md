# Bonwise

### Understand your purchases. Plan your next shop.

Bonwise is an AI-assisted household spending companion. It brings receipt capture, spending questions, offer comparisons and shopping plans into one application.

**AI proposes. Code verifies. People approve.**

[Open Bonwise](https://bonwise.vercel.app/)

## Features

- **Capture and review:** add German or English purchases using a receipt, voice or text. Check and edit the details before saving.
- **Ask Bonwise:** ask spending questions by text or voice, follow up with retained date context, and open the supporting purchase records.
- **Understand spending:** explore category charts, dated budgets and on-demand AI insights linked to useful actions.
- **Compare offers:** compare compatible products and unit prices from labelled sample offers.
- **Plan a weekly shop:** review an AI-proposed list based on purchase history, household preferences, budget and offers. Approval records a budget reservation, not a payment.
- **Keep records private:** Supabase authentication and household access checks separate each household's data. The account flow supports Google sign-in and email/password access.

Product matching combines correction memory with RAG. OpenAI embeddings and Pinecone retrieve relevant catalogue and correction context; application code validates proposed matches.

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React, TypeScript, Vite, TanStack Query |
| Backend | Python 3.14, FastAPI, Pydantic, SQLAlchemy, Alembic |
| AI | OpenAI vision, speech, language models and embeddings; LangChain; LangGraph |
| Retrieval | Pinecone |
| Authentication and data | Supabase Auth, PostgreSQL and private Storage |
| Tracing and evaluation | LangSmith and component evaluation scripts |
| Hosting | Vercel frontend and backend |

## Local development

The project targets **Python 3.14**. The frontend requires a compatible Node.js LTS release. Supabase, OpenAI and Pinecone credentials are configured through environment variables.

See the [setup guide](docs/SETUP.md) for installation, authentication and deployment.

## Testing and demo data

Automated tests cover financial calculations, household isolation, purchase review, authentication interactions and planner approval. Model responses are simulated in regression tests; live AI evaluation is a separate workflow documented in the [evaluation guide](docs/EVALUATION.md).

The demonstration uses labelled sample offers while a live retailer integration is developed. Offer comparisons illustrate product compatibility and unit pricing; they are not current retailer quotes. Recorded receipts represent the purchases saved in Bonwise, rather than a complete household spending record.

## Documentation

| Guide | Purpose |
| --- | --- |
| [Setup](docs/SETUP.md) | Run locally, configure Google/email login and deploy |
| [Technical overview](docs/TECHNICAL_OVERVIEW.md) | Architecture, AI workflows and repository structure |
| [AI insights](docs/AI_INSIGHTS.md) | Supported findings, evidence and user actions |
| [Evaluation](docs/EVALUATION.md) | Test coverage, live evaluation and LangSmith feedback |
| [Performance](docs/PERFORMANCE_RESULTS.md) | API baseline, query improvements and measurement commands |
| [Security checks](docs/privacy/00_RUNBOOK.md) | Household isolation, receipt access and data handling |
| [Image credits](docs/IMAGE_CREDITS.md) | Photography sources and licence |

API reference: [`docs/openapi.json`](docs/openapi.json).
