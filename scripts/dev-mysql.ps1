# 每日记录：本地 MySQL 实例管理（端口 3307，不影响系统 3306 实例）
# 用法：
#   ./scripts/dev-mysql.ps1 -Action init    首次初始化数据目录（root 无密码）
#   ./scripts/dev-mysql.ps1 -Action start   启动实例
#   ./scripts/dev-mysql.ps1 -Action stop    停止实例
#   ./scripts/dev-mysql.ps1 -Action load    导入 sql/01_schema.sql、02_seed.sql
#   ./scripts/dev-mysql.ps1 -Action status  查看状态与记录数
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('init', 'start', 'stop', 'load', 'status')]
  [string]$Action,
  [int]$Port = 3307
)

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $scriptDir
$base = Join-Path $root '.local\mysql'
$data = Join-Path $base 'data'
$ini = Join-Path $base 'my.ini'
$mysqlHome = 'C:\Program Files\MySQL\MySQL Server 8.0'
$mysqld = Join-Path $mysqlHome 'bin\mysqld.exe'
$mysql = Join-Path $mysqlHome 'bin\mysql.exe'

if (-not (Test-Path $mysqld)) {
  throw "未找到 mysqld.exe（$mysqld），请修改脚本中的 mysqlHome。"
}

function Test-Port([int]$p) {
  return (Test-NetConnection -ComputerName 127.0.0.1 -Port $p -WarningAction SilentlyContinue).TcpTestSucceeded
}

function Ensure-Config {
  if (-not (Test-Path $base)) { New-Item -ItemType Directory -Force -Path $base | Out-Null }
  $wanted = $data -replace '\\', '/'
  $stale = $false
  if (Test-Path $ini) {
    $raw = Get-Content $ini -Raw -ErrorAction SilentlyContinue
    if ($raw -notmatch [regex]::Escape("datadir=$wanted")) { $stale = $true }
  }
  if (-not (Test-Path $ini) -or $stale) {
    if ($stale) { Write-Host "[dev-mysql] 数据目录已移动，更正 $ini 的 datadir" }
    @"
[mysqld]
port=$Port
basedir=$($mysqlHome -replace '\\','/')
datadir=$($data -replace '\\','/')
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
skip-log-bin
default-storage-engine=INNODB
"@ | Set-Content -Path $ini -Encoding ASCII
    Write-Host "[dev-mysql] 已生成配置 $ini"
  }
}

switch ($Action) {
  'init' {
    Ensure-Config
    if (Test-Path (Join-Path $data 'mysql')) {
      Write-Host "[dev-mysql] 数据目录已存在，跳过初始化：$data"
      break
    }
    New-Item -ItemType Directory -Force -Path $data | Out-Null
    Write-Host "[dev-mysql] 初始化数据目录（root 无密码）..."
    Start-Process -FilePath $mysqld `
      -ArgumentList "--defaults-file=$ini", '--initialize-insecure' `
      -RedirectStandardError (Join-Path $base 'init-err.log') `
      -RedirectStandardOutput (Join-Path $base 'init-out.log') -Wait -WindowStyle Hidden
    if (-not (Test-Path (Join-Path $data 'mysql'))) {
      throw "初始化失败，请查看 $base\init-err.log"
    }
    Write-Host "[dev-mysql] 完成，执行 -Action start 启动"
  }

  'start' {
    Ensure-Config
    if (Test-Port $Port) {
      Write-Host "[dev-mysql] 端口 $Port 已在监听，无需重复启动"
      break
    }
    if (-not (Test-Path (Join-Path $data 'mysql'))) { throw "数据目录未初始化，请先执行 -Action init" }
    Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=$ini" `
      -RedirectStandardError (Join-Path $base 'err.log') `
      -RedirectStandardOutput (Join-Path $base 'out.log') -WindowStyle Hidden
    for ($i = 0; $i -lt 30; $i++) {
      Start-Sleep -Milliseconds 1000
      if (Test-Port $Port) { Write-Host "[dev-mysql] 已启动，端口 $Port"; break }
    }
    if (-not (Test-Port $Port)) { throw "启动失败，请查看 $base\err.log" }
  }

  'stop' {
    $procs = Get-CimInstance Win32_Process -Filter "Name='mysqld.exe'" |
      Where-Object { $_.CommandLine -like "*$ini*" }
    if (-not $procs) {
      Write-Host "[dev-mysql] 未找到本项目 mysqld 进程"
      break
    }
    foreach ($p in $procs) {
      Stop-Process -Id $p.ProcessId -Force
      Write-Host "[dev-mysql] 已停止 PID $($p.ProcessId)"
    }
  }

  'load' {
    if (-not (Test-Port $Port)) { throw "端口 $Port 未监听，请先执行 -Action start" }
    $common = @("--host=127.0.0.1", "--port=$Port", "--user=root", "--default-character-set=utf8mb4")
    foreach ($f in @('01_schema.sql', '02_seed.sql')) {
      $file = Join-Path $root "sql\$f"
      Write-Host "[dev-mysql] 导入 $f ..."
      Get-Content $file -Raw -Encoding UTF8 | & $mysql @common
      if ($LASTEXITCODE -ne 0) { throw "导入 $f 失败" }
    }
    Write-Host "[dev-mysql] 导入完成（数据库 daily_journal）"
  }

  'status' {
    $up = Test-Port $Port
    Write-Host "[dev-mysql] 端口 $Port 监听：$up"
    if ($up) {
      & $mysql --host=127.0.0.1 --port=$Port --user=root --default-character-set=utf8mb4 `
        -e "SELECT VERSION() AS version, (SELECT COUNT(*) FROM daily_journal.journal_record) AS records;"
    }
  }
}
