$ErrorActionPreference = "Stop"
$zipUrl = "https://github.com/cli/cli/releases/download/v2.103.3/gh_2.103.3_windows_amd64.zip"
$destDir = "$env:LOCALAPPDATA\Programs\GitHub CLI"
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
$zipPath = Join-Path $env:TEMP "gh.zip"

Write-Host "Baixando GitHub CLI portable de $zipUrl ..."
Invoke-WebRequest -Uri $zipUrl -OutFile $zipPath

Write-Host "Extraindo..."
Expand-Archive -Path $zipPath -DestinationPath $destDir -Force

$extractedFolder = Get-ChildItem -Path $destDir -Directory | Where-Object { $_.Name -like "gh_*" } | Select-Object -First 1
if ($extractedFolder) {
    $binGh = Join-Path $extractedFolder.FullName "bin\gh.exe"
    if (Test-Path $binGh) {
        Copy-Item -Path $binGh -Destination (Join-Path $destDir "gh.exe") -Force
        Write-Host "gh.exe copiado com sucesso para $destDir\gh.exe"
    }
}

Remove-Item -Path $zipPath -Force -ErrorAction SilentlyContinue

# Adiciona ao User PATH se ainda não estiver
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$destDir*") {
    [Environment]::SetEnvironmentVariable("Path", "$userPath;$destDir", "User")
    Write-Host "Diretório adicionado ao PATH do usuário."
}

& "$destDir\gh.exe" --version
nbv 
