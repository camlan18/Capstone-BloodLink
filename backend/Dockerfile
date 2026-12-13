# Stage 1: Install dependencies, generate Prisma Client, and build NestJS + Prisma seed dist
FROM node:22-bookworm-slim AS builder

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma

RUN npm ci

COPY tsconfig*.json nest-cli.json ./
COPY src ./src

RUN npx prisma generate \
  && npm run build \
  && ./node_modules/.bin/tsc -p prisma/tsconfig.seed.json \
  && cp prisma/provinces-data-v2.json dist/prisma/provinces-data-v2.json

# Stage 2: Runtime image (keeps Prisma CLI + compiled seed for schema push and seed)
FROM node:22-bookworm-slim AS runner

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN tr -d '\r' < docker-entrypoint.sh > docker-entrypoint.tmp \
  && mv docker-entrypoint.tmp docker-entrypoint.sh \
  && chmod +x docker-entrypoint.sh

EXPOSE 3000

CMD ["sh", "./docker-entrypoint.sh"]
