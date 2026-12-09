<#
前端镜像打包（在 VS Code 集成终端运行）。
构建 matrix-work-num-sys-web:latest 并导出为当前目录下的 matrix-web.tar。

用法：
    .\build-image.ps1
服务器是 ARM 架构时：
    .\build-image.ps1 -Platform linux/arm64

前提：已启动 Docker Desktop；dist 已通过 npm run build 生成。
#>
param(
    [string]$Platform = ""
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Invoke-Native {
    param([string]$File, [string[]]$Arguments)
    & $File @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "命令失败（退出码 $LASTEXITCODE）: $File $($Arguments -join ' ')"
    }
}

Write-Host "==> 构建前端镜像"
if ($Platform) {
    Invoke-Native "docker" @("buildx", "build", "--platform", $Platform, "-t", "matrix-work-num-sys-web:latest", ".", "--load")
} else {
    Invoke-Native "docker" @("build", "-t", "matrix-work-num-sys-web:latest", ".")
}

Write-Host "==> 导出为 matrix-web.tar"
Invoke-Native "docker" @("save", "matrix-work-num-sys-web:latest", "-o", "matrix-web.tar")

Write-Host "完成：$PSScriptRoot\matrix-web.tar"
