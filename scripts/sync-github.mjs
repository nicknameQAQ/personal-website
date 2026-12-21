// Syncs public GitHub profile & repositories into Supabase table `public.github_snapshot`.
// Intended to be executed by `.github/workflows/sync-github.yml` (Node 20+).

const username = (process.env.GITHUB_USERNAME || 'nicknameQAQ').trim()
const githubToken = (process.env.GITHUB_TOKEN || '').trim()
const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '')
const supabaseSecretKey = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim()

if (!supabaseUrl || !supabaseSecretKey) {
  console.error('Missing required env vars: SUPABASE_URL and SUPABASE_SECRET_KEY')
  process.exit(1)
}

const ghHeaders = {
  Accept: 'application/vnd.github+json',
  'User-Agent': `${username}-personal-site-sync`,
  'X-GitHub-Api-Version': '2022-11-28',
}
if (githubToken) {
  ghHeaders.Authorization = `Bearer ${githubToken}`
}

async function fetchJson(url, headers) {
  const res = await fetch(url, { headers })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Request failed (${res.status}) for ${url}: ${body.slice(0, 300)}`)
  }
  return res.json()
}

async function main() {
  console.log(`Fetching GitHub data for @${username}...`)

  const [rawProfile, rawRepos] = await Promise.all([
    fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}`, ghHeaders),
    fetchJson(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&per_page=50`,
      ghHeaders,
    ),
  ])

  const profile = {
    login: rawProfile.login,
    name: rawProfile.name ?? null,
    bio: rawProfile.bio ?? null,
    public_repos: Number(rawProfile.public_repos ?? 0),
    followers: Number(rawProfile.followers ?? 0),
    following: Number(rawProfile.following ?? 0),
    html_url: rawProfile.html_url,
  }

  const repos = (Array.isArray(rawRepos) ? rawRepos : []).map(repo => ({
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    description: repo.description ?? null,
    html_url: repo.html_url,
    homepage: repo.homepage || null,
    language: repo.language ?? null,
    stargazers_count: Number(repo.stargazers_count ?? 0),
    forks_count: Number(repo.forks_count ?? 0),
    fork: Boolean(repo.fork),
    archived: Boolean(repo.archived),
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    pushed_at: repo.pushed_at ?? repo.updated_at,
    updated_at: repo.updated_at,
  }))

  const payload = {
    username,
    profile,
    repos,
    synced_at: new Date().toISOString(),
  }

  const supaHeaders = {
    apikey: supabaseSecretKey,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=minimal',
  }
  // Legacy JWT service_role keys start with "eyJ" and require Bearer auth;
  // new Supabase opaque secret keys ("sb_secret_...") must NOT be sent as Bearer tokens.
  if (supabaseSecretKey.startsWith('eyJ')) {
    supaHeaders.Authorization = `Bearer ${supabaseSecretKey}`
  }

  const endpoint = `${supabaseUrl}/rest/v1/github_snapshot?on_conflict=username`
  const upsertRes = await fetch(endpoint, {
    method: 'POST',
    headers: supaHeaders,
    body: JSON.stringify(payload),
  })

  if (!upsertRes.ok) {
    const body = await upsertRes.text().catch(() => '')
    throw new Error(`Supabase upsert failed (${upsertRes.status}): ${body.slice(0, 300)}`)
  }

  console.log(`Synced @${username}: ${repos.length} public repos saved to Supabase github_snapshot.`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
