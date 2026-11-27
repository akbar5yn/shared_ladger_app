# Shared Ledger App

Nuxt 4 (SPA / static preset) + Capacitor. Runtime & package manager: **Bun**.

## Setup

```bash
cp .env.example .env   # lalu isi NUXT_PUBLIC_API_BASE
bun install
```

## Development

```bash
bun run dev        # http://localhost:3002
```

## Build

```bash
bun run build:prod      # production: .env.production, debug OFF
bun run build:staging   # staging:    .env.staging,    debug ON
bun run start           # serve .output/public (port 3002)
```

Build per-environment memakai `nuxt build --dotenv <file>`, yang menimpa `.env` yang
di-autoload Bun. `NUXT_PUBLIC_*` di-bake saat **build** (masuk ke
`window.__NUXT__.config.public`), jadi tidak bisa diganti setelah build.

`NUXT_PUBLIC_APP_ENV` menentukan debug tooling. `production` mematikan semuanya:
`/debug-log` jadi 404, API logger tidak merekam, toast log native mati, dan
`console.log`/`debugger` dibuang dari bundle (`app/utils/app-env.ts`).

Backend Nest tidak memakai global prefix — base URL **tanpa** `/api`:

```
NUXT_PUBLIC_API_BASE=https://stg-ledger-api.akbarsyn.my.id
```

## Test

```bash
bun run test        # vitest run (sekali jalan)
bun run test:watch  # mode watch
```

Test diletakkan di samping kode sebagai `*.test.ts` (lihat `vitest.config.ts`).

## Mobile (Capacitor / Android)

Sekali jalan: build web + copy asset & plugin ke project android.

```bash
bun run mobile:sync
```

Lalu pasang ke HP:

```bash
cd android
./gradlew installDebug     # HP via USB, USB debugging aktif
./gradlew assembleDebug    # APK -> app/build/outputs/apk/debug/app-debug.apk
```

Butuh JDK 21 (lihat `android/app/capacitor.build.gradle`) + Android SDK (`ANDROID_HOME`).

## Deployment

`Dockerfile` memakai `oven/bun:1-alpine` untuk build dan `node:22-alpine` untuk runtime
(`scripts/serve-static.mjs`, tanpa dependency tambahan).

`NUXT_PUBLIC_API_BASE` dioper ke build, bukan runtime:

```bash
docker build --build-arg NUXT_PUBLIC_API_BASE=https://stg-ledger-api.akbarsyn.my.id -t shared-ledger-app .
```

`yarn` / `npm` / `pnpm` tidak dipakai di repo ini — jangan menambah lockfile lain.
