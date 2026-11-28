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

Build per-environment memakai `scripts/build.mjs`, yang membaca `.env.<env>` lalu
memaksakan nilainya ke `process.env`. Ini penting karena Bun meng-autoload `.env`,
dan tidak Nuxt (`--dotenv`) maupun `bun --env-file` menimpa variabel yang sudah ada —
tanpa ini, isi `.env` (mis. API staging) bocor ke build production.

`NUXT_PUBLIC_*` di-bake saat **build** (masuk ke `window.__NUXT__.config.public`),
jadi tidak bisa diganti setelah build.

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

Dua flavor: `staging` (`com.example.app.staging`, "Shared Ledger Staging") dan
`prod` (`com.example.app`, "Shared Ledger"). Keduanya bisa terinstall berdampingan.

Dari root project — tanpa `cd android`, tanpa set `JAVA_HOME` (skrip mencari JDK sendiri):

```bash
bun run android:staging         # build staging + cap sync + gradle install
bun run android:prod            # build production + cap sync + gradle install
bun run android:staging:fast    # lewati build/sync, hanya gradle install
```

Jangan pakai nama skrip `install` — Bun punya perintah bawaan `bun install`
(menambah dependency), dan `bun run install staging` akan memasang paket npm
bernama `staging` alih-alih menjalankan skrip.

Butuh HP terhubung via USB dengan USB debugging aktif (`adb devices` harus menampilkan device).

Build APK saja tanpa install:

```bash
bun run mobile:sync:staging
cd android
./gradlew assembleStagingDebug    # -> app/build/outputs/apk/staging/debug/
```

Butuh JDK 21 + Android SDK (`ANDROID_HOME` atau `android/local.properties`).

## Deployment

`Dockerfile` memakai `oven/bun:1-alpine` untuk build dan `node:22-alpine` untuk runtime
(`scripts/serve-static.mjs`, tanpa dependency tambahan).

`NUXT_PUBLIC_API_BASE` dioper ke build, bukan runtime:

```bash
docker build --build-arg NUXT_PUBLIC_API_BASE=https://stg-ledger-api.akbarsyn.my.id -t shared-ledger-app .
```

`yarn` / `npm` / `pnpm` tidak dipakai di repo ini — jangan menambah lockfile lain.
