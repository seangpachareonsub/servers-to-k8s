# Stage 1 ("deps"): install the packages. pnpm exists only in this stage.
FROM node:24-slim AS deps
WORKDIR /app
RUN npm install -g pnpm@10
# Copy only the package files first. Docker reuses this layer until they change,
# so a change to app.js does not run pnpm install again.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

# Stage 2: the image that runs. It starts clean, so pnpm and its cache are not in it.
FROM node:24-slim
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json app.js ./
# An empty named volume copies the owner of this folder, so the "node" user can write the DB.
RUN mkdir /data && chown node:node /data
ENV NODE_ENV=production DB_PATH=/data/todos.db
# The "node" user (uid 1000) comes with the base image. From here on, nothing runs as root.
USER node
# Exec form: node is PID 1 and gets SIGTERM directly. No shell sits in between.
CMD ["node", "app.js"]
