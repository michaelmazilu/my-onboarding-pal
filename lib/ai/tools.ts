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
      "Call this FIRST on any new conversation. Returns repo name, description, primary language, star count, open issue count, and default branch. Provides essential context before exploring structure or history.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner. Uses env default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses env default if omitted."),
    }),
    execute: async ({ owner, repo }) => {
      const info = await getRepoInfo(owner, repo);
      return info;
    },
  }),

  getRepoStructure: tool({
    description:
      "Returns the full directory tree: top-level entries, up to 50 directories, and up to 30 sample file paths. Call after getRepoOverview to orient the user to the project layout. Use searchCode instead when the user asks about a specific file or pattern.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner. Uses env default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses env default if omitted."),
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
      "Returns recent commits with author, date, message, and impact (files changed, lines added/deleted). Each commit requires a separate API call, so keep maxCount low (5–15) unless the user needs more history. Use for 'what changed recently' questions. Call after getRepoOverview.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner. Uses env default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses env default if omitted."),
      days: z
        .number()
        .min(1)
        .max(365)
        .optional()
        .default(30)
        .describe("Days of history to search (1–365). Larger values are slower. Default 30 covers typical sprint activity."),
      maxCount: z
        .number()
        .min(1)
        .max(100)
        .optional()
        .default(15)
        .describe("Max commits to return (1–100). Each commit makes an extra API call; prefer 5–15 for speed."),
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
      "Returns top contributors by commit count, plus recentAreas (up to 5 top-level directory paths like 'lib/ai' derived from their last 3 commits). Each contributor requires multiple API calls; keep topN at 5–10 unless the user asks for more. Use for 'who owns X' or 'who should I ask about Y' questions.",
    inputSchema: z.object({
      owner: z.string().optional().describe("GitHub repo owner. Uses env default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses env default if omitted."),
      topN: z
        .number()
        .min(1)
        .max(100)
        .optional()
        .default(10)
        .describe("Number of top contributors to fetch (1–100). Each contributor makes ~3 extra API calls; prefer 5–10."),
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
      "Searches code, filenames, and symbols using GitHub code search. Supports qualifiers: filename:foo, extension:ts, language:python. Returns up to maxResults file paths and 300-char snippets. Prefer this over getRepoStructure for targeted lookups.",
    inputSchema: z.object({
      query: z
        .string()
        .min(1)
        .describe("GitHub code search query. Supports qualifiers: filename:foo, extension:ts, language:python. Example: 'authenticate extension:ts'."),
      owner: z.string().optional().describe("GitHub repo owner. Uses env default if omitted."),
      repo: z.string().optional().describe("GitHub repo name. Uses env default if omitted."),
      maxResults: z
        .number()
        .min(1)
        .max(100)
        .optional()
        .default(10)
        .describe("Max results to return (1–100). Default 10 is sufficient for most lookups."),
    }),
    execute: async ({ query, owner, repo, maxResults }) => {
      const results = await searchCode(query, owner, repo, maxResults);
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
