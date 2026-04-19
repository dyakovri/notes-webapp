FROM node:22-alpine AS builder
WORKDIR /app
COPY frontend/web/package*.json ./
RUN npm ci --legacy-peer-deps
COPY frontend/web .
RUN npm run build

FROM nginx:alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
