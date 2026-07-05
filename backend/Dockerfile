# # ---- Stage 1: Build ----
# FROM node:24-alpine AS builder

# WORKDIR /app

# COPY package*.json ./
# RUN npm ci

# COPY prisma ./prisma
# RUN npx prisma generate

# COPY . .
# RUN npm run build

# # ---- Stage 2: Runtime ----
# FROM node:24-alpine AS runner

# WORKDIR /app
# ENV NODE_ENV=production

# COPY package*.json ./
# RUN npm ci --omit=dev

# COPY --from=builder /app/prisma ./prisma
# COPY --from=builder /app/src/generated/prisma ./src/generated/prisma
# COPY --from=builder /app/dist ./dist

# EXPOSE 3000

# CMD ["npm", "run", "start"]

FROM node:24-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
