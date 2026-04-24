import { tool } from "ai";
import { z } from "zod";
import {
  getRepoTree,
  getRecentCommits,
  getContributors,
  searchCode,
  getRepoInfo,
} from "@/lib/github/client";

export const onboardingTools = {
  getRepoOverview: tool({
    description:
      "Get high-level information about the repository including name, description, primary language, stars, and default branch.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner. Uses default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses default if omitted."),
    }),
    execute: async ({ owner, repo }) => {
      const info = await getRepoInfo(owner, repo);
      return info;
    },
  }),

  getRepoStructure: tool({
    description:
      "Fetch the full directory tree of the repository. Returns file and folder paths so the new team member can understand the project layout.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner. Uses default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses default if omitted."),
    }),
    execute: async ({ owner, repo }) => {
      const tree = await getRepoTree(owner, repo);

      const directories = tree
        .filter((e) => e.type === "tree")
        .map((e) => e.path);
      const files = tree
        .filter((e) => e.type === "blob")
        .map((e) => e.path);

      return {
        totalFiles: files.length,
        totalDirectories: directories.length,
        topLevelEntries: tree
          .filter((e) => !e.path.includes("/"))
          .map((e) => `${e.type === "tree" ? "📁" : "📄"} ${e.path}`),
        directories: directories.slice(0, 50),
        sampleFiles: files.slice(0, 30),
      };
    },
  }),

  getRecentCommits: tool({
    description:
      "Fetch recent commits to the repository, sorted by recency. Includes commit message, author, date, and change stats (files changed, additions, deletions). Use this to brief new team members on recent big changes.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner."),
      repo: z.string().optional().describe("GitHub repo name."),
      days: z
        .number()
        .optional()
        .default(30)
        .describe("How many days back to look. Defaults to 30."),
      maxCount: z
        .number()
        .optional()
        .default(15)
        .describe("Max number of commits to return. Defaults to 15."),
    }),
    execute: async ({ owner, repo, days, maxCount }) => {
      const commits = await getRecentCommits(owner, repo, days, maxCount);
      return {
        count: commits.length,
        commits: commits.map((c) => ({
          sha: c.sha,
          message: c.message,
          author: c.author,
          date: c.date,
          impact: `${c.filesChanged} files, +${c.additions}/-${c.deletions}`,
        })),
      };
    },
  }),

  getKeyContributors: tool({
    description:
      "Fetch the top contributors to the repository with their contribution counts and the files they recently worked on. Helps new team members know who to talk to about specific areas of the codebase.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner."),
      repo: z.string().optional().describe("GitHub repo name."),
      topN: z
        .number()
        .optional()
        .default(10)
        .describe("Number of top contributors to return."),
    }),
    execute: async ({ owner, repo, topN }) => {
      const contributors = await getContributors(owner, repo, topN);
      return {
        count: contributors.length,
        contributors: contributors.map((c) => ({
          login: c.login,
          contributions: c.contributions,
          recentAreas: c.recentFiles
            .map((f) => f.split("/").slice(0, 2).join("/"))
            .filter((v, i, a) => a.indexOf(v) === i)
            .slice(0, 5),
        })),
      };
    },
  }),

  searchCode: tool({
    description:
      "Search the repository codebase for a specific term, pattern, or filename. Returns matching file paths and code snippets.",
    inputSchema: z.object({
      query: z.string().describe("The search query (code, filename, or pattern)."),
      owner: z.string().optional().describe("GitHub repo owner."),
      repo: z.string().optional().describe("GitHub repo name."),
    }),
    execute: async ({ query, owner, repo }) => {
      const results = await searchCode(query, owner, repo);
      return {
        matchCount: results.length,
        results: results.map((r) => ({
          path: r.path,
          snippet: r.matchSnippet.slice(0, 300),
        })),
      };
    },
  }),
};
