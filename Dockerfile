# One image runs the whole app: the API serves the built web app on the same port.
FROM node:22-bookworm-slim

# Prisma needs OpenSSL at runtime.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install with the lock file first, so this layer is cached until dependencies change.
COPY package.json package-lock.json ./
COPY src/backend/package.json src/backend/
COPY src/frontend/package.json src/frontend/
COPY src/shared/package.json src/shared/
RUN npm ci

COPY . .
RUN npm run db:generate && npm run build -w @vht/frontend

ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_URL=file:/app/data/vht.db
RUN mkdir -p /app/data

EXPOSE 3000
# Create or update the tables, add demo data when SEED_DEMO=true, then start.
CMD ["sh", "-c", "npm run db:push -- --skip-generate && if [ \"$SEED_DEMO\" = \"true\" ]; then npm run db:seed; fi && npm run start -w @vht/backend"]
