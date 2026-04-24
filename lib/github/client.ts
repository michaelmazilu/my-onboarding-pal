import { Octokit } from "@octokit/rest";

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

const defaultOwner = () => process.env.GITHUB_DEFAULT_OWNER ?? "";
const defaultRepo = () => process.env.GITHUB_DEFAULT_REPO ?? "";

export interface RepoTreeEntry {
  path: string;
  type: "blob" | "tree";
}

export async function getRepoTree(
  owner = defaultOwner(),
  repo = defaultRepo(),
  sha = "HEAD",
): Promise<RepoTreeEntry[]> {
  const { data } = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: sha,
    recursive: "1",
  });

  return (data.tree ?? [])
    .filter((entry) => entry.path && entry.type)
    .map((entry) => ({
      path: entry.path!,
      type: entry.type as "blob" | "tree",
    }));
}

export interface CommitSummary {
  sha: string;
  message: string;
  author: string;
  date: string;
  filesChanged: number;
  additions: number;
  deletions: number;
}

export async function getRecentCommits(
  owner = defaultOwner(),
  repo = defaultRepo(),
  days = 30,
  maxCount = 20,
): Promise<CommitSummary[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: commits } = await octokit.repos.listCommits({
    owner,
    repo,
    since: since.toISOString(),
    per_page: maxCount,
  });

  const summaries: CommitSummary[] = [];

  for (const commit of commits) {
    const { data: detail } = await octokit.repos.getCommit({
      owner,
      repo,
      ref: commit.sha,
    });

    summaries.push({
      sha: commit.sha.slice(0, 7),
      message: commit.commit.message.split("\n")[0],
      author: commit.commit.author?.name ?? "unknown",
      date: commit.commit.author?.date ?? "",
      filesChanged: detail.files?.length ?? 0,
      additions: detail.stats?.additions ?? 0,
      deletions: detail.stats?.deletions ?? 0,
    });
  }

  return summaries;
}

export interface ContributorInfo {
  login: string;
  contributions: number;
  avatarUrl: string;
  recentFiles: string[];
}

export async function getContributors(
  owner = defaultOwner(),
  repo = defaultRepo(),
  topN = 10,
): Promise<ContributorInfo[]> {
  const { data: contributors } = await octokit.repos.listContributors({
    owner,
    repo,
    per_page: topN,
  });

  const results: ContributorInfo[] = [];

  for (const contributor of contributors) {
    if (!contributor.login) continue;

    let recentFiles: string[] = [];
    try {
      const { data: commits } = await octokit.repos.listCommits({
        owner,
        repo,
        author: contributor.login,
        per_page: 5,
      });

      const filePaths = new Set<string>();
      for (const commit of commits.slice(0, 3)) {
        const { data: detail } = await octokit.repos.getCommit({
          owner,
          repo,
          ref: commit.sha,
        });
        for (const file of detail.files ?? []) {
          if (file.filename) filePaths.add(file.filename);
        }
      }
      recentFiles = [...filePaths].slice(0, 10);
    } catch {
      // non-critical — skip file attribution
    }

    results.push({
      login: contributor.login,
      contributions: contributor.contributions ?? 0,
      avatarUrl: contributor.avatar_url ?? "",
      recentFiles,
    });
  }

  return results;
}

export async function searchCode(
  query: string,
  owner = defaultOwner(),
  repo = defaultRepo(),
  maxResults = 10,
): Promise<{ path: string; matchSnippet: string }[]> {
  const { data } = await octokit.search.code({
    q: `${query} repo:${owner}/${repo}`,
    per_page: maxResults,
  });

  return data.items.map((item) => ({
    path: item.path,
    matchSnippet: item.text_matches
      ?.map((m) => m.fragment)
      .join("\n")
      ?? "",
  }));
}

export async function getRepoInfo(
  owner = defaultOwner(),
  repo = defaultRepo(),
) {
  const { data } = await octokit.repos.get({ owner, repo });
  return {
    name: data.name,
    fullName: data.full_name,
    description: data.description,
    defaultBranch: data.default_branch,
    language: data.language,
    stars: data.stargazers_count,
    openIssues: data.open_issues_count,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
