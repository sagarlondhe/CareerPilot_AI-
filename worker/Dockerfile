FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY worker/package.json worker/package.json
COPY server/package.json server/package.json
RUN npm ci --omit=dev --workspace=@careerpilot/worker --include-workspace-root
RUN mkdir -p /app/private/resumes && chown -R node:node /app/private
COPY worker worker
COPY server server
ENV LOCAL_STORAGE_ROOT=/app/private/resumes
USER node
CMD ["node", "worker/src/index.js"]
