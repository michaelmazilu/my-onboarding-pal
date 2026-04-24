import { Chat } from "chat";
import { createSlackAdapter } from "@chat-adapter/slack";
import { createDiscordAdapter } from "@chat-adapter/discord";
import { createTeamsAdapter } from "@chat-adapter/teams";
import { createGitHubAdapter } from "@chat-adapter/github";
import { createMemoryState } from "@chat-adapter/state-memory";
import { createRedisState } from "@chat-adapter/state-redis";

function buildAdapters() {
  const adapters: Record<string, ReturnType<typeof createSlackAdapter> | ReturnType<typeof createDiscordAdapter> | ReturnType<typeof createTeamsAdapter> | ReturnType<typeof createGitHubAdapter>> = {};

  if (process.env.SLACK_BOT_TOKEN) {
    adapters.slack = createSlackAdapter();
  }
  if (process.env.DISCORD_BOT_TOKEN) {
    adapters.discord = createDiscordAdapter();
  }
  if (process.env.TEAMS_BOT_ID) {
    adapters.teams = createTeamsAdapter();
  }
  if (process.env.GITHUB_APP_ID) {
    adapters.github = createGitHubAdapter();
  }

  if (Object.keys(adapters).length === 0) {
    adapters.slack = createSlackAdapter();
  }

  return adapters;
}

function buildState() {
  if (process.env.REDIS_URL) {
    return createRedisState();
  }
  return createMemoryState();
}

export const bot = new Chat({
  userName: "onboarding-buddy",
  adapters: buildAdapters(),
  state: buildState(),
  logger: (process.env.LOG_LEVEL as "debug" | "info" | "warn" | "error") ?? "info",
});
