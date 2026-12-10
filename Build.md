# 第 1 步：前端镜像（VS Code 终端）
cd E:\MatrixProjects\MatrixWorkNumSys\MatrixWorkNumSysWeb
.\build-image.ps1
# 产出 MatrixWorkNumSysWeb\matrix-web.tar。脚本会构建 matrix-work-num-sys-web:latest 并导出。前端页面在 Dockerfile 里自动 npm run build，不要求你本地先生成 dist。

# 第 2 步：后端镜像（PyCharm Terminal）
cd E:\MatrixProjects\MatrixWorkNumSys\MatrixWorkNumSysServer
.\build-image.ps1
# 产出 MatrixWorkNumSysServer\matrix-api.tar。configs/fonts 字体已在镜像内，无需单独处理。

# 第 3 步：配置包（任一 IDE 终端）
cd E:\MatrixProjects\MatrixWorkNumSys\MatrixWorkNumSysServer\deploy
.\pack-config.ps1
# 产出 MatrixWorkNumSysServer\deploy\matrix-server-bundle.tar.gz，里面是：docker-compose.server.yml、.env.server（字段：9528 API / 9529 页面）、install.sh、archives（历史 PDF + 签名）。已不再含前端 dist，只依赖后端工程。
# 如果服务器是 ARM 架构，第 1、2 步改为 .\build-image.ps1 -Platform linux/arm64。

# 第 4 步：离线拷贝
#把三个文件用 U 盘拷到服务器同一目录（如 /opt/matrix）——注意它们原本分散在三个不同位置，别漏拿：
matrix-web.tar（前端目录）
matrix-api.tar（后端目录）
matrix-server-bundle.tar.gz（deploy 目录）
# 第 5 步：服务器安装
cd /opt/matrix
tar xzf matrix-server-bundle.tar.gz
sh install.sh
#install.sh 会加载两个镜像、准备归档目录、启动容器。

# 第 6 步：验证
curl http://127.0.0.1:9528/api/health    # 后端健康
#页面访问 http://<服务器IP>:9529，防火墙只需放行 9529；9528 走容器内网通信，不必对公网开放。要改数据库地址/密码或端口，在服务器编辑 .env（由 .env.server 复制而来）。

# 单独更新前端
cd /opt/matrix
docker load -i matrix-web.tar
docker compose -f docker-compose.server.yml up -d --force-recreate --no-deps web

# 单独更新后端
cd /opt/matrix
docker load -i matrix-api.tar
docker compose -f docker-compose.server.yml up -d --force-recreate --no-deps api

# 双更--->>>前后端更新本机打包（VS Code / PyCharm 终端）
# 前端
cd E:\MatrixProjects\MatrixWorkNumSys\MatrixWorkNumSysWeb
.\build-image.ps1

# 后端
cd E:\MatrixProjects\MatrixWorkNumSys\MatrixWorkNumSysServer
.\build-image.ps1
服务器是 ARM 架构就都加 -Platform linux/arm64。产出 matrix-web.tar 和 matrix-api.tar，拷到服务器同一目录（就是你之前 sh install.sh 的那个目录）。

# 服务器更新（openEuler）
cd /opt/matrix        # 换成你的实际部署目录
docker load -i matrix-api.tar
docker load -i matrix-web.tar
docker compose -f docker-compose.server.yml up -d --force-recreate
# --force-recreate 强制用新镜像重建两个容器。千万别用 docker compose restart——restart 只是重启旧容器，还是跑旧镜像，代码不会更新
# 什么时候才需要重跑 pack-config.ps1
# 添加到对话放大下载场景是否重跑
# 只改业务代码（本次）                                                  ❌ 不用
# 改了docker-compose.server.yml 或端口                                  ✅ 要
# 改了.env.example 里的 MySQL 配置                                      ✅ 要
# 改了install.sh                                                        ✅ 要
# 需要把本地新增的 archives 归档迁到服务器（或单独拷 archives 目录）     ✅ 要


# 证书设置（在服务器端）
cd /opt/matrix
mkdir -p certs
cd /opt/matrix/certs
# 将下载证书放进 certs
cd /opt/matrix/certs
# 确认 pem 里是完整证书链（正常应输出 2 或 3）
grep -c "BEGIN CERTIFICATE" xxxx.pem

# 复制成 Nginx 配置要求的固定文件名
cp xxxx.key privkey.pem
cp xxxx.pem fullchain.pem
chmod 600 privkey.pem

# ***如果 grep -c 输出是 1 ***
cat xxxx.pem ca-bundle.pem > fullchain.pem

cd /opt/matrix
docker compose -f docker-compose.server.yml up -d --force-recreate web

# 证书是否为你的域名（应显示 xcx.你的域名 和有效期）
echo | openssl s_client -connect 127.0.0.1:9529 -servername xcx.你的域名 2>/dev/null | openssl x509 -noout -subject -dates

# 容器内 HTTPS 是否正常
curl -k https://127.0.0.1:9529/ -I
# 第一行能显示你域名、第二行返回 200，就成了。最后浏览器开 https://域名:9527 确认