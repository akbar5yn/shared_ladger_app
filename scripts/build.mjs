import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

// Deterministic per-environment build.
//
//   bun scripts/build.mjs staging
//   bun scripts/build.mjs production
//
// Why not `nuxt build --dotenv`: Bun auto-loads `.env` into process.env first,
// and neither Nuxt's dotenv nor `bun --env-file` overrides vars that already
// exist. So a local `.env` (e.g. pointing at the staging API) silently leaked
// into a production build. Here we parse the env file ourselves and force the
// values onto process.env, so the result cannot depend on `.env`.

const envName = (process.argv[2] ?? '').toLowerCase()
const envFile = path.resolve(`.env.${envName}`)

if (!envName || !existsSync(envFile)) {
  console.error(`Unknown build env "${envName || '(none)'}". Expected .env.staging or .env.production.`)
  process.exit(1)
}

function parseEnv(contents) {
  const out = {}
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[key] = value
  }
  return out
}

const vars = parseEnv(readFileSync(envFile, 'utf8'))

// Force the file's values to win over anything already in the environment.
Object.assign(process.env, vars)

// `nuxt build` also re-reads .env files; point it at the same file so the two
// layers cannot disagree.
const result = spawnSync('nuxt', ['build', '--dotenv', `.env.${envName}`], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: process.env,
})

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}

process.exit(result.status ?? 1)
