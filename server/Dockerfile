FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
RUN npm ci --omit=dev
COPY server server
USER node
EXPOSE 5000
CMD ["node", "server/src/server.js"]
