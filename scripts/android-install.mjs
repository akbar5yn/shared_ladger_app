import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'

// Installs one Android flavor without needing to `cd android` or export JAVA_HOME.
//
//   bun run android:staging        build web (staging) + cap sync + gradle install
//   bun run android:prod           build web (production) + cap sync + gradle install
//   bun run android:staging --fast skip the web build/sync, only gradle install
//
// Steps run from the project root; the script resolves the JDK itself.

const FLAVORS = {
  staging: { flavor: 'Staging', env: 'staging', script: 'build:staging' },
  prod: { flavor: 'Production', env: 'production', script: 'build:prod' },
}

const args = process.argv.slice(2)
const requested = (args.find((a) => !a.startsWith('-')) ?? '').toLowerCase()
const skipBuild = args.includes('--fast')

const target = FLAVORS[requested]
if (!target) {
  console.error(
    `Unknown flavor "${requested || '(none)'}". Use: bun run android:<${Object.keys(FLAVORS).join('|')}> [--fast]`,
  )
  process.exit(1)
}

const isWin = process.platform === 'win32'
const javaBin = isWin ? 'java.exe' : 'java'

function isValidJdk(dir) {
  return Boolean(dir) && existsSync(path.join(dir, 'bin', javaBin))
}

function matchingDirs(parent, prefix) {
  if (!existsSync(parent)) return []
  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
    .map((entry) => path.join(parent, entry.name))
    .sort()
    .reverse()
}

function findJdk() {
  if (isValidJdk(process.env.JAVA_HOME)) return process.env.JAVA_HOME
  if (!isWin) return undefined

  return [
    'C:\\Program Files\\Android\\Android Studio\\jbr',
    ...matchingDirs('C:\\Program Files\\Eclipse Adoptium', 'jdk-'),
    ...matchingDirs('C:\\Program Files\\Java', 'jdk'),
    ...matchingDirs('C:\\Program Files\\Microsoft', 'jdk-'),
  ].find(isValidJdk)
}

function run(label, command, commandArgs, options = {}) {
  console.log(`\n> ${label}`)
  const result = spawnSync(command, commandArgs, {
    stdio: 'inherit',
    shell: isWin,
    ...options,
  })

  if (result.error) {
    console.error(result.error.message)
    process.exit(1)
  }
  if (result.status !== 0) {
    console.error(`\n${label} failed (exit ${result.status}).`)
    if (options.cwd?.endsWith('android')) {
      console.error(
        'If no device was found, enable USB debugging and check `adb devices`.\n' +
          'If the install was rejected by the phone (INSTALL_FAILED_USER_RESTRICTED),\n' +
          'allow "Install via USB" in Developer options and confirm the prompt on the device.',
      )
    }
    process.exit(result.status ?? 1)
  }
}

if (!skipBuild) {
  run(`build web (${target.env})`, 'bun', ['run', target.script])
  run('sync web assets into android', 'bunx', ['cap', 'sync', 'android'])
}

const javaHome = findJdk()
if (!javaHome) {
  console.error(
    'No JDK found. Install JDK 21 or set JAVA_HOME to a directory containing bin/java(.exe).',
  )
  process.exit(1)
}

console.log(`\nJAVA_HOME: ${javaHome}`)

const androidDir = path.resolve('android')
run(`install ${target.flavor}`, path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew'), [
  `install${target.flavor}Debug`,
  '--console=plain',
], { cwd: androidDir, env: { ...process.env, JAVA_HOME: javaHome } })

console.log(`\nDone — ${target.flavor} installed.`)
