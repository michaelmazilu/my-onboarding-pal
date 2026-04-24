"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import type { DeploymentHealthPayload } from "@/lib/deployment-health";
import styles from "../page.module.css";

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: DeploymentHealthPayload };

function statusDotClass(
  status: DeploymentHealthPayload["status"],
): string {
  if (status === "healthy") return styles.statusDotHealthy;
  return styles.statusDotDegraded;
}

function rowBadgeClass(
  status: "ok" | "missing" | "not_applicable",
): string {
  const tone =
    status === "ok"
      ? styles.badgeOk
      : status === "missing"
        ? styles.badgeMissing
        : styles.badgeNa;
  return `${styles.checkBadge} ${tone}`;
}

function shortSha(sha: string | null): string | null {
  if (!sha) return null;
  return sha.length > 7 ? sha.slice(0, 7) : sha;
}

export function DeploymentStatus() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        startTransition(() => {
          setState({
            kind: "error",
            message: `Health check returned ${res.status}`,
          });
        });
        return;
      }
      const data = (await res.json()) as DeploymentHealthPayload;
      startTransition(() => {
        setState({ kind: "ready", data });
      });
    } catch {
      startTransition(() => {
        setState({ kind: "error", message: "Could not reach /api/health" });
      });
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => void load(), 45_000);
    queueMicrotask(() => {
      void load();
    });
    return () => window.clearInterval(id);
  }, [load]);

  return (
    <section className={styles.statusSection} aria-labelledby="status-heading">
      <div className={styles.statusHeader}>
        <h2 id="status-heading" className={styles.statusTitle}>
          Deployment &amp; config
        </h2>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={() => {
            startTransition(() => {
              setState({ kind: "loading" });
            });
            void load();
          }}
          disabled={state.kind === "loading"}
        >
          Refresh
        </button>
      </div>

      {state.kind === "loading" && (
        <p className={styles.statusMuted}>Checking configuration…</p>
      )}

      {state.kind === "error" && (
        <p className={styles.statusError} role="alert">
          {state.message}
        </p>
      )}

      {state.kind === "ready" && (
        <>
          <div className={styles.statusSummary}>
            <span
              className={`${styles.statusDot} ${statusDotClass(state.data.status)}`}
              aria-hidden
            />
            <span className={styles.statusSummaryText}>
              {state.data.status === "healthy"
                ? "Core integrations look configured"
                : "Some required settings are missing"}
            </span>
          </div>

          <dl className={styles.metaGrid}>
            <div>
              <dt className={styles.metaLabel}>Vercel environment</dt>
              <dd className={styles.metaValue}>
                {state.data.deployment.environment ?? "— (local or non-Vercel)"}
              </dd>
            </div>
            <div>
              <dt className={styles.metaLabel}>Deployment URL</dt>
              <dd className={styles.metaValue}>
                {state.data.deployment.url ? (
                  <a
                    href={state.data.deployment.url}
                    className={styles.inlineLink}
                  >
                    {state.data.deployment.url}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div>
              <dt className={styles.metaLabel}>Git commit</dt>
              <dd className={styles.metaValue}>
                {shortSha(state.data.deployment.commitSha) ?? "—"}
                {state.data.deployment.commitMessage ? (
                  <span className={styles.commitMsg}>
                    {" "}
                    — {state.data.deployment.commitMessage}
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className={styles.metaLabel}>Last checked</dt>
              <dd className={styles.metaValue}>
                <time dateTime={state.data.checkedAt}>
                  {new Date(state.data.checkedAt).toLocaleString()}
                </time>
              </dd>
            </div>
          </dl>

          <ul className={styles.checkList}>
            {state.data.integrations.map((row) => (
              <li key={row.id} className={styles.checkRow}>
                <span
                  className={rowBadgeClass(row.status)}
                  aria-label={
                    row.status === "ok"
                      ? "Configured"
                      : row.status === "missing"
                        ? "Missing"
                        : "Optional / not used"
                  }
                />
                <div className={styles.checkBody}>
                  <span className={styles.checkLabel}>{row.label}</span>
                  {row.hint && row.status === "missing" ? (
                    <span className={styles.checkHint}>{row.hint}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
