# One image for any container host (Railway, Render, Fly.io): NC-16 is still open (ADR 0041).
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
# The fonts and logo of the certificate PDF, read when one is drawn.
COPY --from=build --chown=node:node /app/assets ./assets
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
