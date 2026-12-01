# Technical overview

[Back to README](../README.md)

Bonwise combines multimodal purchase capture with grounded spending analysis and a shopping-plan workflow. PostgreSQL holds confirmed records; AI interprets inputs and proposes actions.

## Architecture

```mermaid
flowchart TD
    WEB["React frontend · Vercel"] --> AUTH["Supabase Auth"]
    WEB --> API["FastAPI backend · Vercel"]
    AUTH -.-> API
    API --> CAP["Vision, voice and text capture"]
    API --> QA["LangChain spending questions and insights"]
    API --> PLAN["LangGraph shopping planner"]
    CAP <--> RAG["Correction memory and product RAG"]
    RAG <--> VECTOR["OpenAI embeddings · Pinecone"]
    CAP --> REVIEW["Code validation and user confirmation"]
    REVIEW --> DB["Supabase PostgreSQL"]
    QA --> DB
    PLAN --> DB
    OFFERS["Validated offer imports"] --> DB
    API --> STORAGE["Private receipt Storage"]
    API -.-> TRACE["LangSmith traces and evaluation feedback"]
```

## Main workflows

| Workflow | AI responsibility | Application responsibility |
| --- | --- | --- |
| Purchase capture | Interpret receipt images, transcribed speech or typed descriptions; use retrieved product context | Validate totals and matches, flag duplicates, and save after confirmation |
| Ask Bonwise | Interpret supported spending questions using LangChain structured requests | Calculate answers from authorized records and return supporting evidence |
| Spending insights | Select up to three eligible findings | Compute the facts, validate selections and provide factual fallback cards |
| Weekly planning | Propose eligible items and interpret requested edits | Price the list, validate changes, pause for review and recheck the budget before approval |
| Offer comparison | Product interpretation is supported during capture by correction memory and RAG | Compare confirmed product links, dated offers, pack compatibility and unit prices |

## State and access

Supabase Auth handles Google and email/password identities. FastAPI validates signed access tokens and checks household membership. New households receive an owner membership and begin with empty purchase records.

Chat follow-up context is held in browser memory. Shopping drafts and household-scoped LangGraph checkpoints are stored in PostgreSQL so a plan can pause for review and resume on approval. Correction memory and Pinecone retrieval provide product interpretation context; accepted corrections do not retrain model weights.

Receipt images use private Storage and authenticated retrieval. Manual image covers and text checks reduce personal information sent for extraction. Spending insights send minimized aggregate facts. LangSmith traces exclude receipt and conversation content. Database row-level security and grants complement API access checks; privileged database connections still require application-level authorization.

## Repository structure

| Path | Responsibility |
| --- | --- |
| `frontend/src` | React screens, authentication and shared UI |
| `backend/app/api` | HTTP endpoints and authenticated request handling |
| `backend/app/services` | Database reads, calculations and approval rules |
| `backend/app/ai` | Model calls, retrieval and tracing |
| `backend/app/workflows` | LangGraph planner and durable checkpoints |
| `backend/alembic` | Database migrations |
| `backend/tests` | Automated backend tests |
| `scripts`, `data/evaluations` | Imports, indexing, diagnostics and evaluation inputs |

## Development direction

- Household invitations and membership management.
- Verified live retailer data and improved semantic product matching.
- Broader receipt and retrieval evaluation, with published live model results.
- Comparisons between equivalent spending periods.
- Persistent chat history, retention controls and account deletion.
- CAPTCHA integration and per-account AI usage limits for wider public access.

[Setup](SETUP.md) · [Evaluation](EVALUATION.md) · [Security checks](privacy/00_RUNBOOK.md)
