import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const outDir = path.join(__dirname, "data");
const outPath = path.join(outDir, "github.json");

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

async function graphql(query, variables, token, userAgent) {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": userAgent,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 400)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data;
}

const OVERVIEW_QUERY = `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      followers {
        totalCount
      }
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
        totalCount
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestContributions
        totalIssueContributions
        totalRepositoryContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
    }
  }
`;

const REPOS_QUERY = `
  query ($login: String!, $cursor: String) {
    user(login: $login) {
      repositories(
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        first: 100
        after: $cursor
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          forkCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("No GITHUB_TOKEN found; skipping GitHub data fetch. Cards will render with sample data.");
    return;
  }

  const config = JSON.parse(await readFile(configPath, "utf8"));
  const username = config.username;
  const userAgent = `${username}-profile-cards`;

  const now = new Date();
  const oneYearAgo = new Date(now);
  oneYearAgo.setUTCDate(now.getUTCDate() - 364);
  oneYearAgo.setUTCHours(0, 0, 0, 0);

  const overview = await graphql(
    OVERVIEW_QUERY,
    {
      login: username,
      from: oneYearAgo.toISOString(),
      to: now.toISOString(),
    },
    token,
    userAgent
  );

  const user = overview.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  let cursor = null;
  let hasNextPage = true;
  let stars = 0;
  const langMap = new Map();

  while (hasNextPage) {
    const repoData = await graphql(REPOS_QUERY, { login: username, cursor }, token, userAgent);
    const repos = repoData.user?.repositories;
    if (!repos) break;

    for (const repo of repos.nodes || []) {
      stars += repo.stargazerCount || 0;
      for (const edge of repo.languages?.edges || []) {
        const name = edge.node?.name;
        if (!name) continue;
        const current = langMap.get(name) || { name, size: 0, color: edge.node.color || "#888888" };
        current.size += edge.size || 0;
        if (edge.node.color) current.color = edge.node.color;
        langMap.set(name, current);
      }
    }

    hasNextPage = Boolean(repos.pageInfo?.hasNextPage);
    cursor = repos.pageInfo?.endCursor || null;
  }

  const totalLangBytes = [...langMap.values()].reduce((sum, l) => sum + l.size, 0);
  const languages = [...langMap.values()]
    .filter((l) => l.size > 0)
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: totalLangBytes > 0 ? Number(((l.size / totalLangBytes) * 100).toFixed(2)) : 0,
    }));

  const cc = user.contributionsCollection;
  const calendar = cc.contributionCalendar;
  const weeks = (calendar.weeks || []).map((w) =>
    (w.contributionDays || []).map((d) => ({
      date: d.date,
      count: d.contributionCount,
      weekday: d.weekday,
    }))
  );

  const payload = {
    source: "github-graphql",
    username: user.login,
    fetchedAt: now.toISOString(),
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      prs: user.pullRequests?.totalCount || 0,
      issues: user.issues?.totalCount || 0,
      stars,
      repos: user.repositories?.totalCount || 0,
      followers: user.followers?.totalCount || 0,
    },
    contributions: {
      total: calendar.totalContributions || 0,
      weeks,
    },
    languages,
  };

  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Saved GitHub data for ${user.login} to ${path.relative(rootDir, outPath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
