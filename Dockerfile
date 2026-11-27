# Stage 1: Builder (Membuat Build Output)
FROM oven/bun:1-alpine AS builder

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

# Nilai ini di-bake saat build (import.meta.env di app/utils/app-env.ts + useApiBase.ts).
# APP_ENV=production menonaktifkan debug tools dan men-strip console.log.
ARG NUXT_PUBLIC_APP_ENV=production
ARG NUXT_PUBLIC_APP_NAME="Shared Ledger"
ARG NUXT_PUBLIC_APP_NAME_SHORT="Shared Ledger"
ARG NUXT_PUBLIC_APP_NAME_DESCRIPTION="Personal finance command center"
ARG NUXT_PUBLIC_API_BASE
ENV NUXT_PUBLIC_APP_ENV=$NUXT_PUBLIC_APP_ENV
ENV NUXT_PUBLIC_APP_NAME=$NUXT_PUBLIC_APP_NAME
ENV NUXT_PUBLIC_APP_NAME_SHORT=$NUXT_PUBLIC_APP_NAME_SHORT
ENV NUXT_PUBLIC_APP_NAME_DESCRIPTION=$NUXT_PUBLIC_APP_NAME_DESCRIPTION
ENV NUXT_PUBLIC_API_BASE=$NUXT_PUBLIC_API_BASE

RUN bun run build


FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3002

COPY --from=builder /app/.output/public ./.output/public
COPY --from=builder /app/scripts/serve-static.mjs ./scripts/serve-static.mjs

EXPOSE 3002

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3002)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "scripts/serve-static.mjs"]
