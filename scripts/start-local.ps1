# 本地启动后端：把数据库配置作为环境变量注入，无需创建 .env
# 用法：
#   .\scripts\start-local.ps1                 # 默认端口 3000 + 项目自带 3307 免密实例
#   .\scripts\start-local.ps1 -Port 3100      # 换端口
#   .\scripts\start-local.ps1 -DbPort 3306 -DbPassword '你的密码'   # 用你自己的 MySQL
param(
  [int]$Port = 3000,
  [int]$DbPort = 3307,
  [string]$DbPassword = ''
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot

$env:PORT = "$Port"
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = "$DbPort"
$env:DB_USER = 'root'
$env:DB_PASSWORD = $DbPassword
$env:DB_NAME = 'daily_journal'

Write-Host "[start-local] 后端端口 $Port，MySQL 127.0.0.1:$DbPort"

Set-Location (Join-Path $root 'server')
node src/index.js
