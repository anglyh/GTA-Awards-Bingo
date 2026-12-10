FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node . .

RUN mkdir -p /app/storage/uploads && chown -R node:node /app/storage /app/data

ENV NODE_ENV=production
ENV PORT=3000
ENV STORAGE_DIR=/app/storage
ENV UPLOADS_DIR=/app/storage/uploads

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "server.js"]
