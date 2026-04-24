# Team onboarding — Onboarding Buddy

This guide is for engineers joining the project: local setup, how we deploy, and where documentation lives.

## Repository layout

| Area | Owner focus |
|------|-------------|
| `app/page.tsx` | Landing page and deployment status UI |
| `app/api/` | Next.js routes (webhooks, health) |
| `lib/` | Bot wiring, handlers, AI agent, GitHub client |
| `docs/` | Slack manifest source of truth, this guide |
| `.github/workflows/` | CI (lint, typecheck, tests, build) |

## Day-one setup

1. **Node 20+** and npm.
2. Clone the repo and install:

   ```bash
   npm ci
   ```

3. Copy environment template and fill secrets (see [README.md](../README.md) for variable meanings):

   ```bash
   cp .env.local.example .env.local
   ```

4. Run the app:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000). The **Deployment & config** panel calls `GET /api/health` and shows which integrations are configured (values are never exposed).

## Quality gates (run before pushing)

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same steps on pushes to `main` or `master` and on every pull request (see `.github/workflows/ci.yml`).

## Vercel & environments

- Production and preview deployments are created from the connected Git repository.
- Set **all** variables from `.env.local.example` in the Vercel project under **Settings → Environment Variables**. Use **Production** vs **Preview** scopes as appropriate (e.g. separate Slack apps or signing secrets per environment if you prefer).
- After changing env vars, **redeploy** so running instances pick them up.
- Vercel injects `VERCEL_ENV`, `VERCEL_URL`, and `VERCEL_GIT_COMMIT_SHA`; the landing page health panel surfaces these when present.

## Slack app

- Canonical manifest template: [docs/slack-app-manifest.yaml](./slack-app-manifest.yaml) — replace `WEBHOOK_BASE` with your deployment origin before pasting into Slack.
- Webhook path is always `/api/webhooks/slack`.

## Getting help

- Architecture and product behavior: [README.md](../README.md).
- Next.js in this repo may differ from older docs; prefer the version pinned in `package.json` and official Next.js docs for that major version.

## Build troubleshooting

If `next build` fails on Discord / `zlib-sync`, confirm `serverExternalPackages` in `next.config.ts` still matches the Discord-related packages you depend on (see [README.md](../README.md)).
