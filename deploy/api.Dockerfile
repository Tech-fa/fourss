FROM node:22-bookworm

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium fonts-noto-core \
  && rm -rf /var/lib/apt/lists/*

ENV CHROMIUM_PATH=/usr/bin/chromium

COPY web_backend/package.json web_backend/package-lock.json ./
RUN npm ci

COPY web_backend/ ./
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3012

CMD ["sh", "-c", "node ./node_modules/typeorm/cli.js migration:run -d ./dist/db/database.js && node dist/main.js"]
