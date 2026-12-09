#!/bin/sh
set -eu

# 由 nginx 官方 entrypoint 在启动前执行，只替换 ${API_UPSTREAM}，
# 保留 $host / $uri 等 nginx 自身变量不被 envsubst 清空。
: "${API_UPSTREAM:=http://host.docker.internal:9528}"
export API_UPSTREAM

envsubst '${API_UPSTREAM}' \
  < /etc/nginx/nginx.conf.template \
  > /etc/nginx/conf.d/default.conf
