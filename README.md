# Onboarding Buddy

AI-powered onboarding assistant that helps new team members get up to speed — walks them through repo structure, recent big commits, and key contacts, all via DM conversation across Slack, Discord, Teams, and GitHub.

Built with [Vercel AI SDK](https://sdk.vercel.ai) + [AI Gateway](https://vercel.com/ai-gateway) + [Chat SDK](https://chat-sdk.dev).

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
│   ├── api/webhooks/[platform]/route.ts   # Webhook handler for all platforms
│   ├── layout.tsx                         # Root layout
│   ├── page.tsx                           # Landing page
│   └── globals.css
├── lib/
│   ├── bot.ts                             # Chat SDK instance + adapters
│   ├── handlers.ts                        # Event handlers (onMention, onMessage)
│   ├── ai/
│   │   ├── agent.ts                       # AI agent with system prompt + tools
│   │   └── tools.ts                       # Tool definitions (repo, commits, people)
│   └── github/
│       └── client.ts                      # GitHub API wrapper
├── .env.local.example                     # Environment variable template
├── package.json
└── tsconfig.json
```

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
npm install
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
3. Select your workspace and paste this manifest:

```yaml
display_information:
  name: Onboarding Buddy
  description: AI-powered onboarding assistant

features:
  bot_user:
    display_name: Onboarding Buddy
    always_online: true

oauth_config:
  scopes:
    bot:
      - app_mentions:read
      - channels:history
      - channels:read
      - chat:write
      - groups:history
      - groups:read
      - im:history
      - im:read
      - im:write
      - mpim:history
      - mpim:read
      - reactions:read
      - reactions:write
      - users:read

settings:
  event_subscriptions:
    request_url: https://your-domain.com/api/webhooks/slack
    bot_events:
      - app_mention
      - message.channels
      - message.groups
      - message.im
      - message.mpim
  interactivity:
    is_enabled: true
    request_url: https://your-domain.com/api/webhooks/slack
  org_deploy_enabled: false
  socket_mode_enabled: false
  token_rotation_enabled: false
```

4. Replace `https://your-domain.com` with your deployed URL
5. Install the app to your workspace
6. Copy the **Bot User OAuth Token** → `SLACK_BOT_TOKEN`
7. Copy the **Signing Secret** → `SLACK_SIGNING_SECRET`

### 4. Run Locally

```bash
npm run dev
```

For local development with Slack webhooks, use a tunnel like [ngrok](https://ngrok.com):

```bash
ngrok http 3000
```

Then update your Slack app's webhook URLs to the ngrok URL.

### 5. Deploy to Vercel

```bash
npx vercel
```

Set your environment variables in the Vercel dashboard under **Settings → Environment Variables**.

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
- [ ] Update Slack app manifest with production webhook URLs
- [ ] Test the bot by @mentioning it in Slack

## License

MIT
