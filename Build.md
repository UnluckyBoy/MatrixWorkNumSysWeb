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

# 只更新前端
cd /opt/matrix
docker load -i matrix-web.tar
docker compose -f docker-compose.server.yml up -d --force-recreate --no-deps web