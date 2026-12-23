param([int]$Port = 8765, [switch]$NoBrowser, [switch]$Lan)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.webmanifest' = 'application/manifest+json'
}

$bindIp = if ($Lan) { [System.Net.IPAddress]::Any } else { [System.Net.IPAddress]::Loopback }
$listener = New-Object System.Net.Sockets.TcpListener($bindIp, $Port)
$listener.Start()
Write-Host "MathPass is running at http://localhost:$Port/"
Write-Host "Press Ctrl+C to stop."
if ($Lan) {
  try {
    $addrs = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) | Where-Object { $_.AddressFamily -eq 'InterNetwork' }
    foreach ($a in $addrs) { Write-Host "LAN (phone on same Wi-Fi): http://$($a.IPAddressToString):$Port/" }
  } catch { }
}
if (-not $NoBrowser) {
  try { Start-Process "http://localhost:$Port/" } catch { }
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.NoDelay = $true
      $stream = $client.GetStream()
      $stream.ReadTimeout = 2500
      $stream.WriteTimeout = 5000
      # 浏览器会预先建立不立即发请求的连接；短暂等待后关闭空闲连接，避免堵住整个单线程服务器。
      $waitUntil = [DateTime]::UtcNow.AddMilliseconds(350)
      while (-not $stream.DataAvailable -and [DateTime]::UtcNow -lt $waitUntil) {
        Start-Sleep -Milliseconds 5
      }
      if (-not $stream.DataAvailable) { continue }
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { $client.Close(); continue }
      while ($true) {
        $line = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($line)) { break }
      }
      $rawPath = ($requestLine -split ' ')[1]
      $path = [System.Uri]::UnescapeDataString(($rawPath -split '\?')[0])
      if ($path -eq '/') { $path = '/index.html' }
      $full = [System.IO.Path]::GetFullPath((Join-Path $Root $path.TrimStart('/')))
      $rootFull = [System.IO.Path]::GetFullPath($Root)
      if (-not $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        $status = '403 Forbidden'; $body = [System.Text.Encoding]::UTF8.GetBytes('Forbidden'); $type = 'text/plain'
      } elseif (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
        $status = '404 Not Found'; $body = [System.Text.Encoding]::UTF8.GetBytes('Not found'); $type = 'text/plain; charset=utf-8'
      } else {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $type = $Mime[$ext]; if (-not $type) { $type = 'application/octet-stream' }
        $body = [System.IO.File]::ReadAllBytes($full)
        $status = '200 OK'
      }
      $head = "HTTP/1.1 $status`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
      $headBytes = [System.Text.Encoding]::ASCII.GetBytes($head)
      $stream.Write($headBytes, 0, $headBytes.Length)
      $stream.Write($body, 0, $body.Length)
      $stream.Flush()
    } catch {
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
