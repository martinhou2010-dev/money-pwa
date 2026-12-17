# ===== 我的記帳本：本機伺服器（Windows 內建 PowerShell，不需安裝任何東西） =====
# 由 start.bat 啟動。也可以手動執行：powershell -ExecutionPolicy Bypass -File serve.ps1
param([int]$Port = 8000)

$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = '我的記帳本'
# 注意：不要切換成 UTF-8 字碼頁（chcp 65001），舊式主控台字型會讓中文變方塊
$Root = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))

# 檔案類型對照表（.js 一定要是 text/javascript，瀏覽器才肯載入模組）
$Mime = @{
  '.html'        = 'text/html; charset=utf-8'
  '.js'          = 'text/javascript; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json'
  '.png'         = 'image/png'
  '.jpg'         = 'image/jpeg'
  '.svg'         = 'image/svg+xml'
  '.ico'         = 'image/x-icon'
  '.md'          = 'text/plain; charset=utf-8'
}

# 找一個沒被佔用的連接埠（8000 被用了就試 8001、8002…）
$listener = $null
for ($p = $Port; $p -lt $Port + 20; $p++) {
  $l = New-Object System.Net.HttpListener
  $l.Prefixes.Add("http://localhost:$p/")
  try {
    $l.Start()
    $listener = $l
    $Port = $p
    break
  } catch {
    $l.Close()
  }
}

if (-not $listener) {
  Write-Host ''
  Write-Host "  [錯誤] 無法啟動伺服器：連接埠 $Port ~ $($Port + 19) 都被佔用，或沒有權限。" -ForegroundColor Red
  exit 1
}

$url = "http://localhost:$Port/"
Write-Host ''
Write-Host '  ========================================' -ForegroundColor Cyan
Write-Host "   我的記帳本已啟動：$url" -ForegroundColor Green
Write-Host '   瀏覽器沒有自動開啟的話，請手動複製上面的網址'
Write-Host '   要停止：直接關閉這個視窗，或按 Ctrl + C'
Write-Host '  ========================================' -ForegroundColor Cyan
Write-Host ''

Start-Process $url

try {
  while ($listener.IsListening) {
    # 每 0.5 秒檢查一次，這樣按 Ctrl + C 才能立即停止
    $task = $listener.GetContextAsync()
    while (-not $task.Wait(500)) { }
    $ctx = $task.Result
    $req = $ctx.Request
    $res = $ctx.Response

    try {
      $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath)
      if ($path.EndsWith('/')) { $path += 'index.html' }
      $file = [System.IO.Path]::GetFullPath((Join-Path $Root ($path.TrimStart('/'))))

      # 只允許讀取專案資料夾內的檔案
      $inside = $file.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase)
      if (-not $inside -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
        $res.StatusCode = 404
        $res.ContentType = 'text/plain; charset=utf-8'
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
      } else {
        $ext = [System.IO.Path]::GetExtension($file).ToLower()
        if ($Mime.ContainsKey($ext)) { $res.ContentType = $Mime[$ext] } else { $res.ContentType = 'application/octet-stream' }
        $res.Headers.Add('Cache-Control', 'no-cache')
        $bytes = [System.IO.File]::ReadAllBytes($file)
      }

      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      Write-Host ('  {0}  {1}  {2}' -f (Get-Date -Format 'HH:mm:ss'), $res.StatusCode, $path) -ForegroundColor DarkGray
    } catch {
      Write-Host "  [錯誤] $($_.Exception.Message)" -ForegroundColor Red
    } finally {
      try { $res.OutputStream.Close() } catch { }
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
  Write-Host ''
  Write-Host '  伺服器已停止，可以關閉這個視窗。' -ForegroundColor Yellow
}
