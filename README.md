# Onboarding Buddy

[![CI](https://github.com/michaelmazilu/my-onboarding-pal/actions/workflows/ci.yml/badge.svg)](https://github.com/michaelmazilu/my-onboarding-pal/actions/workflows/ci.yml)

AI-powered onboarding assistant that helps new team members get up to speed — walks them through repo structure, recent big commits, and key contacts, all via DM conversation across Slack, Discord, Teams, and GitHub.

Built with [Vercel AI SDK](https://sdk.vercel.ai) + [AI Gateway](https://vercel.com/ai-gateway) + [Chat SDK](https://chat-sdk.dev).

## Documentation

| Doc | Purpose |
|-----|---------|
| [docs/TEAM_ONBOARDING.md](docs/TEAM_ONBOARDING.md) | New engineers: clone, env, CI, Vercel, Slack |
| [docs/slack-app-manifest.yaml](docs/slack-app-manifest.yaml) | Slack app manifest (replace `WEBHOOK_BASE` before pasting into Slack) |

The production landing page (`/`) includes a **Deployment & config** panel powered by `GET /api/health`. It reports overall health, Vercel metadata when present, and whether required secrets are set — **never** returning secret values.

## How It Works

```
New member joins Slack → @mentions Onboarding Buddy
  → Bot subscribes to the thread for multi-turn conversation
  → AI agent uses tools to fetch real repo data from GitHub
  → Responds with structured, friendly onboarding guidance
```

The bot can:

- **Explore repo structure** — fetches the directory tree and explains what each part does
- **Summarize recent changes** — highlights impactful commits from the last 30 days
- **Identify key contacts** — maps contributors to their areas of expertise
- **Search the codebase** — finds specific files, patterns, or concepts

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Chat Platforms                      │
│   Slack  ·  Discord  ·  Teams  ·  GitHub Issues     │
└──────────────────────┬──────────────────────────────┘
                       │ webhooks
        ┌──────────────▼──────────────┐
        │   Next.js App (Vercel)      │
        │                             │
        │  POST /api/webhooks/[plat]  │
        │  GET  /api/health           │
        │         │                   │
        │    Chat SDK Core            │
        │         │                   │
        │    Event Handlers           │
        │    (onMention, onMessage)   │
        │         │                   │
        │    AI Agent Layer           │
        │    (Vercel AI SDK)          │
        │         │                   │
        │    Tools ──► GitHub API     │
        └──────────┬──────────────────┘
                   │
        ┌──────────▼──────────────────┐
        │   External Services         │
        │                             │
        │  · Vercel AI Gateway (LLM)  │
        │  · GitHub REST API (data)   │
        │  · Redis (state/sessions)   │
        └─────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Bot Framework** | [Chat SDK](https://chat-sdk.dev) — unified multi-platform bot SDK |
| **AI Engine** | [Vercel AI SDK](https://sdk.vercel.ai) v6 with `streamText` and tool calling |
| **AI Provider** | [Vercel AI Gateway](https://vercel.com/ai-gateway) — single key for OpenAI, Anthropic, Google, etc. |
| **Deployment** | [Next.js](https://nextjs.org) App Router on Vercel |
| **Repo Analysis** | [Octokit](https://github.com/octokit/rest.js) — GitHub REST API |
| **State** | Redis (production) / In-memory (development) |

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── health/route.ts                # JSON health & config surface
│   │   └── webhooks/[platform]/route.ts   # Webhook handler for all platforms
│   ├── components/DeploymentStatus.tsx    # Landing page status UI
│   ├── layout.tsx
│   ├── page.tsx                           # Landing page
│   └── globals.css
├── docs/
│   ├── slack-app-manifest.yaml            # Slack manifest source of truth
│   └── TEAM_ONBOARDING.md                 # Internal team onboarding
├── lib/
│   ├── deployment-health.ts               # Health payload (shared with /api/health)
│   ├── bot.ts                             # Chat SDK instance + adapters
│   ├── handlers.ts                        # Event handlers (onMention, onMessage)
│   ├── ai/
│   │   ├── agent.ts                       # AI agent with system prompt + tools
│   │   └── tools.ts                       # Tool definitions (repo, commits, people)
│   └── github/
│       └── client.ts                      # GitHub API wrapper
├── .github/workflows/ci.yml               # Lint, typecheck, tests, build
├── .env.local.example                     # Environment variable template
├── vercel.json                            # Vercel install/build commands
├── package.json
└── tsconfig.json
```

## CI and code quality

Every push and pull request runs **ESLint**, **TypeScript** (`tsc --noEmit`), **Vitest**, and **`next build`**. Workflow: [.github/workflows/ci.yml](.github/workflows/ci.yml).

Local equivalents:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

TypeScript uses `strict` plus `noUnusedLocals`, `noUnusedParameters`, and `noImplicitOverride`.

## Getting Started

### Prerequisites

- Node.js 20+
- npm
- A Slack workspace where you can install apps
- A [Vercel AI Gateway](https://vercel.com/ai-gateway) API key
- A GitHub personal access token (with `repo` read scope)

### 1. Clone and Install

```bash
git clone https://github.com/michaelmazilu/my-onboarding-pal.git
cd my-onboarding-pal
npm ci
```

### 2. Configure Environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and fill in your credentials. At minimum you need:

| Variable | Description |
|----------|-------------|
| `SLACK_BOT_TOKEN` | Slack bot token (starts with `xoxb-`) |
| `SLACK_SIGNING_SECRET` | Slack app signing secret |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway key (starts with `vg_`) |
| `GITHUB_TOKEN` | GitHub PAT with repo read access |
| `GITHUB_DEFAULT_OWNER` | Default GitHub org/user to analyze |
| `GITHUB_DEFAULT_REPO` | Default repo name to analyze |

### 3. Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click **Create New App** → **From an app manifest**
3. Open [docs/slack-app-manifest.yaml](docs/slack-app-manifest.yaml), replace every `WEBHOOK_BASE` with your deployment origin (no trailing slash), paste into Slack, and create the app.
4. Install the app to your workspace
5. Copy the **Bot User OAuth Token** → `SLACK_BOT_TOKEN`
6. Copy the **Signing Secret** → `SLACK_SIGNING_SECRET`

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and confirm the deployment panel shows your local configuration state.

For local development with Slack webhooks, use a tunnel like [ngrok](https://ngrok.com):

```bash
ngrok http 3000
```

Then update your Slack app's webhook URLs to the ngrok URL.

## Vercel project and deployment pipeline

1. **Create the project** — In the [Vercel dashboard](https://vercel.com/dashboard), **Add New… → Project**, import this Git repository. Vercel detects Next.js; this repo includes [vercel.json](vercel.json) with `npm ci` and `npm run build` for reproducible installs.
2. **Environment variables** — Under **Settings → Environment Variables**, add every key from `.env.local.example` that your deployment needs. Use **Production** and **Preview** scopes as you prefer (e.g. separate Slack signing secrets per environment).
3. **Redeploy after changes** — Editing env vars does not restart existing deployments; trigger a redeploy from the **Deployments** tab.
4. **Build-time secrets** — `next build` evaluates server modules that read `process.env`. Ensure the same variables used in production are present for CI (see `.github/workflows/ci.yml` placeholders) and for Vercel builds if your code paths read them at build time.

On Vercel, `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_GIT_COMMIT_SHA`, and `VERCEL_GIT_COMMIT_MESSAGE` are set automatically; the health API exposes them to the landing page (no secrets).

### Discord / Turbopack note

`next.config.ts` lists Discord-related packages under `serverExternalPackages` so production builds do not try to bundle the optional `zlib-sync` native dependency. If you change Discord dependencies, keep that list aligned or builds may fail.

## Adding More Platforms

The bot auto-detects platform credentials from environment variables. To add a platform:

### Discord

1. Create a Discord application at [discord.com/developers](https://discord.com/developers/applications)
2. Add bot user and copy the token
3. Set `DISCORD_BOT_TOKEN` and `DISCORD_PUBLIC_KEY` in your environment
4. Set the interactions endpoint URL to `https://your-domain.com/api/webhooks/discord`

### Microsoft Teams

1. Register a bot in the [Azure Bot Service](https://portal.azure.com)
2. Set `TEAMS_BOT_ID` and `TEAMS_BOT_PASSWORD` in your environment
3. Set the messaging endpoint to `https://your-domain.com/api/webhooks/teams`

### GitHub Issues

1. Create a GitHub App
2. Set `GITHUB_APP_ID` and `GITHUB_PRIVATE_KEY` in your environment
3. Set the webhook URL to `https://your-domain.com/api/webhooks/github`

## Production Checklist

- [ ] Set up Redis for state persistence (`REDIS_URL`)
- [ ] Configure all platform credentials
- [ ] Set `AI_GATEWAY_API_KEY` in Vercel environment variables
- [ ] Update Slack app manifest with production webhook URLs ([docs/slack-app-manifest.yaml](docs/slack-app-manifest.yaml))
- [ ] Confirm `GET /api/health` returns `healthy` for required integrations
- [ ] Test the bot by @mentioning it in Slack

## License

MIT
