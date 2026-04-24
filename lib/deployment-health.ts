export type IntegrationStatus = "ok" | "missing" | "not_applicable";

export type IntegrationId =
  | "ai_gateway"
  | "github_tools"
  | "slack"
  | "redis"
  | "discord"
  | "teams"
  | "github_adapter";

export interface IntegrationCheck {
  id: IntegrationId;
  label: string;
  status: IntegrationStatus;
  hint?: string;
}

export interface DeploymentMeta {
  environment: string | null;
  url: string | null;
  commitSha: string | null;
  commitMessage: string | null;
}

export interface DeploymentHealthPayload {
  status: "healthy" | "degraded";
  checkedAt: string;
  deployment: DeploymentMeta;
  integrations: IntegrationCheck[];
}

function envPresent(value: string | undefined): boolean {
  return Boolean(value?.trim());
}

export function getDeploymentMeta(): DeploymentMeta {
  return {
    environment: process.env.VERCEL_ENV ?? null,
    url: process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : null,
    commitSha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    commitMessage: process.env.VERCEL_GIT_COMMIT_MESSAGE ?? null,
  };
}

export function getIntegrationChecks(): IntegrationCheck[] {
  const slackOk =
    envPresent(process.env.SLACK_BOT_TOKEN) &&
    envPresent(process.env.SLACK_SIGNING_SECRET);

  const githubToolsOk =
    envPresent(process.env.GITHUB_TOKEN) &&
    envPresent(process.env.GITHUB_DEFAULT_OWNER) &&
    envPresent(process.env.GITHUB_DEFAULT_REPO);

  const discordConfigured = envPresent(process.env.DISCORD_BOT_TOKEN);
  const teamsConfigured = envPresent(process.env.TEAMS_BOT_ID);
  const githubAdapterConfigured = envPresent(process.env.GITHUB_APP_ID);

  const integrations: IntegrationCheck[] = [
    {
      id: "ai_gateway",
      label: "AI Gateway",
      status: envPresent(process.env.AI_GATEWAY_API_KEY) ? "ok" : "missing",
      hint: "Set AI_GATEWAY_API_KEY (Vercel AI Gateway).",
    },
    {
      id: "github_tools",
      label: "GitHub repo tools",
      status: githubToolsOk ? "ok" : "missing",
      hint: "Set GITHUB_TOKEN, GITHUB_DEFAULT_OWNER, and GITHUB_DEFAULT_REPO.",
    },
    {
      id: "slack",
      label: "Slack",
      status: slackOk ? "ok" : "missing",
      hint: "Set SLACK_BOT_TOKEN and SLACK_SIGNING_SECRET.",
    },
    {
      id: "redis",
      label: "Redis state",
      status: envPresent(process.env.REDIS_URL) ? "ok" : "not_applicable",
      hint: "Optional in dev; set REDIS_URL in production for durable sessions.",
    },
    {
      id: "discord",
      label: "Discord adapter",
      status: discordConfigured ? "ok" : "not_applicable",
      hint: "Set DISCORD_BOT_TOKEN when using Discord.",
    },
    {
      id: "teams",
      label: "Teams adapter",
      status: teamsConfigured ? "ok" : "not_applicable",
      hint: "Set TEAMS_BOT_ID (and password) when using Microsoft Teams.",
    },
    {
      id: "github_adapter",
      label: "GitHub Issues adapter",
      status: githubAdapterConfigured ? "ok" : "not_applicable",
      hint: "Set GITHUB_APP_ID for the GitHub chat adapter.",
    },
  ];

  return integrations;
}

/**
 * Core integrations required for the default Slack + GitHub-tools experience.
 */
export function getDeploymentHealthPayload(): DeploymentHealthPayload {
  const integrations = getIntegrationChecks();
  const requiredIds: IntegrationId[] = [
    "ai_gateway",
    "github_tools",
    "slack",
  ];
  const degraded = requiredIds.some((id) => {
    const row = integrations.find((i) => i.id === id);
    return row?.status === "missing";
  });

  return {
    status: degraded ? "degraded" : "healthy",
    checkedAt: new Date().toISOString(),
    deployment: getDeploymentMeta(),
    integrations,
  };
}
