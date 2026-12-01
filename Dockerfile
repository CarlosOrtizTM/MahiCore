# MahiCore — imagen de producción (Next.js + Prisma).
# Construir:  docker compose --env-file .env.production -f docker-compose.prod.yml build
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Valor ficticio solo para compilar: la compilación no se conecta a ninguna base de datos.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
RUN npx prisma generate && npm run build

FROM base AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app ./
USER node
EXPOSE 3000
# Aplica las migraciones pendientes (sin borrar datos) y arranca.
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
