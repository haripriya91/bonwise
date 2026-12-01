# Setup and deployment

[Back to README](../README.md)

## Requirements

- **Python 3.14**, as specified in `backend/.python-version`.
- Node.js LTS compatible with Vite 7 and the frontend lockfile.
- Supabase Auth, PostgreSQL and a private `receipts` Storage bucket.
- OpenAI and Pinecone credentials; LangSmith credentials for tracing and evaluation feedback.

## Backend

From the project root:

```bash
python3.14 -m venv .venv
source .venv/bin/activate
python --version
python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
```

Configure the environment before starting the API:

| Service | Main variables |
| --- | --- |
| Database | `DATABASE_URL`, `MIGRATION_DATABASE_URL` |
| Auth and Storage | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` |
| JWT validation | `SUPABASE_JWT_ISSUER`, `SUPABASE_JWT_AUDIENCE`, `SUPABASE_JWKS_URL` |
| Models | `OPENAI_API_KEY`, `LLM_MODEL`, `VISION_MODEL`, `TRANSCRIPTION_MODEL` |
| Retrieval | `EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS`, `PINECONE_API_KEY`, `PINECONE_INDEX_NAME`, `PINECONE_INDEX_HOST` |
| Tracing | `LANGSMITH_API_KEY`, `LANGSMITH_PROJECT`, `LANGSMITH_ENDPOINT`, `LANGSMITH_TRACING` |
| Application | `FRONTEND_ORIGIN`, `APP_ENV`, `CORRECTION_RAG_ENABLED` |

Auth URLs default from `SUPABASE_URL`. The Pinecone index dimension must match `EMBEDDING_DIMENSIONS`. Secrets stay in backend configuration.

```bash
python -m alembic -c alembic.ini upgrade head
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

API health: `http://localhost:8000/health`. Interactive reference: `http://localhost:8000/docs`.

## Frontend

In another terminal, from the project root:

```bash
cd frontend
npm ci
cp .env.example .env
```

Set `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_BROWSER_KEY
```

Set backend `FRONTEND_ORIGIN` to `http://localhost:5173`, then run `npm run dev`. Service-role and secret keys never belong in `VITE_*` variables. Voice capture requires microphone permission and HTTPS or localhost.

## Google sign-in

1. In Supabase **Authentication → Providers → Google**, copy the OAuth callback URL.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure an external app named **Bonwise** with support/contact details. Basic scopes are `openid`, `userinfo.email` and `userinfo.profile`.
3. Create a **Web application** OAuth client using the values below.
4. Save its Client ID and secret in the Supabase Google provider and enable it.
5. Set Supabase Site URL to `https://bonwise.vercel.app` and add the allowed return URLs.

| Setting | Value |
| --- | --- |
| Google JavaScript origins | `https://bonwise.vercel.app`, `http://localhost:5173` |
| Google authorized redirect URI | Supabase callback, normally `https://PROJECT-REF.supabase.co/auth/v1/callback` |
| Supabase allowed return URLs | `https://bonwise.vercel.app/?auth=google`, `http://localhost:5173/?auth=google` |

Google returns to Supabase first; Supabase then returns to Bonwise. Credentials remain in the provider configuration. Test users are configured under Google's Audience settings; public access requires the appropriate production publishing status and any requirements shown by Google. Supabase must allow new sign-ups.

A successful new login leads to **Create household**. Household creation records an owner membership and empty settings without copying demo records. Existing users retain their memberships.

## Email/password access

Public email verification and password recovery require custom SMTP in Supabase. Google sign-in does not require this email service. Email/password registration uses **Confirm email** and a minimum password length of 12.

For Resend, a verified sending domain and API key are configured in Supabase's SMTP settings. Email templates retain `{{ .ConfirmationURL }}`. Additional allowed return URLs are:

```text
https://bonwise.vercel.app/?auth=confirmed
https://bonwise.vercel.app/?auth=recovery
http://localhost:5173/?auth=confirmed
http://localhost:5173/?auth=recovery
```

## Tests and deployment

Backend tests run from the project root with the Python environment active:

```bash
(cd backend && python -m unittest discover -s tests -v)
```

Frontend checks run from `frontend`:

```bash
npm run test:auth
npm run build
```

Deploy `frontend` and `backend` as separate Vercel projects. The frontend build command is `npm run build`, with output directory `dist`. The backend uses `backend/vercel.json`; migrations run separately. Configure backend secrets and frontend public variables in their respective projects, with matching CORS origins, Supabase project and callback URLs.

Deployment checks cover new-account onboarding, login/logout, Google cancellation, expired email links, password recovery, account isolation and private receipt access. Authentication interaction tests simulate provider responses; real delivery and OAuth redirects require a live check. Supabase rate limits apply separately from the UI resend cooldown; CAPTCHA and per-account AI quotas remain development work.

[Google setup reference](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [SMTP reference](https://supabase.com/docs/guides/auth/auth-smtp) · [Security checks](privacy/00_RUNBOOK.md)
