import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getDeploymentHealthPayload,
  getIntegrationChecks,
} from "./deployment-health";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getDeploymentHealthPayload", () => {
  it("reports healthy when core env vars are set", () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "vg_test");
    vi.stubEnv("GITHUB_TOKEN", "ghp_x");
    vi.stubEnv("GITHUB_DEFAULT_OWNER", "acme");
    vi.stubEnv("GITHUB_DEFAULT_REPO", "app");
    vi.stubEnv("SLACK_BOT_TOKEN", "xoxb-1");
    vi.stubEnv("SLACK_SIGNING_SECRET", "sec");

    const payload = getDeploymentHealthPayload();
    expect(payload.status).toBe("healthy");
    expect(
      payload.integrations.filter((i) => i.status === "missing"),
    ).toHaveLength(0);
  });

  it("reports degraded when AI gateway is missing", () => {
    vi.stubEnv("GITHUB_TOKEN", "ghp_x");
    vi.stubEnv("GITHUB_DEFAULT_OWNER", "acme");
    vi.stubEnv("GITHUB_DEFAULT_REPO", "app");
    vi.stubEnv("SLACK_BOT_TOKEN", "xoxb-1");
    vi.stubEnv("SLACK_SIGNING_SECRET", "sec");
    vi.stubEnv("AI_GATEWAY_API_KEY", "");

    expect(getDeploymentHealthPayload().status).toBe("degraded");
  });
});

describe("getIntegrationChecks", () => {
  it("marks Redis as not_applicable when unset", () => {
    vi.stubEnv("REDIS_URL", "");
    const row = getIntegrationChecks().find((i) => i.id === "redis");
    expect(row?.status).toBe("not_applicable");
  });

  it("marks Redis ok when set", () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    const row = getIntegrationChecks().find((i) => i.id === "redis");
    expect(row?.status).toBe("ok");
  });
});
