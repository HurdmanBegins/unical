FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

RUN addgroup --system --gid 1001 nuxt && \
    adduser --system --uid 1001 nuxt

COPY --from=builder /app/.output .output

# Nitro resolves static assets relative to server/chunks/nitro/ using "../public/",
# which lands in server/chunks/public/ instead of the actual public/ dir.
# Create a symlink so the relative path resolves correctly.
RUN ln -s /app/.output/public /app/.output/server/chunks/public

RUN mkdir -p /app/data && chown -R nuxt:nuxt /app/data

USER nuxt

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

EXPOSE 3000

VOLUME ["/app/data"]

CMD ["node", ".output/server/index.mjs"]
