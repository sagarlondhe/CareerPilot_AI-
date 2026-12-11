FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY worker/package.json worker/package.json
RUN npm ci --omit=dev
COPY worker worker
USER node
CMD ["node", "worker/src/index.js"]
