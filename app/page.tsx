import { DeploymentStatus } from "./components/DeploymentStatus";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <div className={styles.hero}>
        <p className={styles.envPill} aria-hidden>
          <span className={styles.envDot} />
          Live status
        </p>
        <h1 className={styles.title}>Onboarding Buddy</h1>
        <p className={styles.subtitle}>
          AI-powered onboarding assistant for your team
        </p>
        <div className={styles.description}>
          <p>
            Onboarding Buddy helps new team members get up to speed by walking
            them through your repository structure, recent changes, and key
            contacts — all through a friendly DM conversation.
          </p>
        </div>

        <DeploymentStatus />

        <div className={styles.platforms}>
          <div className={styles.platform}>Slack</div>
          <div className={styles.platform}>Discord</div>
          <div className={styles.platform}>Teams</div>
          <div className={styles.platform}>GitHub</div>
        </div>
        <div className={styles.features}>
          <div className={styles.feature}>
            <h3>Repo Explorer</h3>
            <p>Understand the project structure at a glance</p>
          </div>
          <div className={styles.feature}>
            <h3>Change Digest</h3>
            <p>Catch up on recent significant commits</p>
          </div>
          <div className={styles.feature}>
            <h3>People Finder</h3>
            <p>Know who to ask about what</p>
          </div>
        </div>
      </div>
    </main>
  );
}
