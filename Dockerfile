# 前端镜像：Node 构建静态资源 -> Nginx 托管，并把 /api 反向代理到后端
# 构建：docker build -t matrix-work-num-sys-web .
# 运行：docker run -d -p 8080:80 -e API_UPSTREAM=http://host.docker.internal:9528 matrix-work-num-sys-web

# ---------- 构建阶段 ----------
FROM node:22-alpine AS builder
WORKDIR /app

# 先复制依赖清单，依赖不变时可复用层缓存
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ---------- 运行阶段 ----------
FROM nginx:1.27-alpine

# 后端地址，可在运行时通过 -e / docker-compose environment 覆盖
ENV API_UPSTREAM=http://host.docker.internal:9528

# envsubst 用于把 API_UPSTREAM 注入 Nginx 配置
RUN apk add --no-cache gettext

COPY docker/nginx.conf.template /etc/nginx/nginx.conf.template
COPY docker/20-api-upstream.sh /docker-entrypoint.d/20-api-upstream.sh
RUN chmod +x /docker-entrypoint.d/20-api-upstream.sh

# 占位自签名证书：保证未挂载真实证书时镜像也能启动（本地开发场景）。
# 服务器部署时用 volume 挂载真实证书覆盖 /etc/nginx/certs/ 即可。
RUN apk add --no-cache openssl \
    && mkdir -p /etc/nginx/certs \
    && openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
       -keyout /etc/nginx/certs/privkey.pem \
       -out /etc/nginx/certs/fullchain.pem \
       -subj "/CN=localhost"

COPY --from=builder /app/dist /usr/share/nginx/html

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q -O - http://127.0.0.1/ >/dev/null || exit 1

EXPOSE 80 443
