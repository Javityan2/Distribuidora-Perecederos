param(
  [string]$JavaHome = $env:JAVA_HOME,
  [string]$AndroidHome = $env:ANDROID_HOME,
  [string]$Salida = ''
)

$ErrorActionPreference = 'Stop'
if (-not $JavaHome) {
  $JavaHome = Join-Path $env:ProgramFiles 'Android/Android Studio/jbr'
}
if (-not $AndroidHome) {
  $AndroidHome = Join-Path $env:LOCALAPPDATA 'Android/Sdk'
}
if (-not (Test-Path -LiteralPath (Join-Path $JavaHome 'bin/java.exe'))) {
  throw 'No se encontró Java. El parámetro -JavaHome debe indicar el JDK de Android Studio o un JDK compatible.'
}
if (-not (Test-Path -LiteralPath (Join-Path $AndroidHome 'platform-tools/adb.exe'))) {
  throw 'No se encontró Android SDK. El parámetro -AndroidHome debe indicar la carpeta del SDK.'
}
if (-not $Salida) {
  $carpeta = Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) 'Entregables-SALO'
  $version = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'app.json') -Raw | ConvertFrom-Json).expo.version
  $Salida = Join-Path $carpeta "SALO-Almacen-$version.apk"
}

$env:JAVA_HOME = $JavaHome
$env:ANDROID_HOME = $AndroidHome
$env:ANDROID_SDK_ROOT = $AndroidHome
$env:PATH = "$JavaHome\bin;$env:PATH"

Push-Location $PSScriptRoot
try {
  & npm.cmd run typecheck
  if ($LASTEXITCODE -ne 0) { throw 'Falló la revisión de TypeScript.' }
  & npm.cmd run prebuild:android -- --no-install
  if ($LASTEXITCODE -ne 0) { throw 'Falló la generación del proyecto Android.' }

  Push-Location (Join-Path $PSScriptRoot 'android')
  try {
    & .\gradlew.bat assembleRelease --max-workers=2 --console=plain
    if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación del APK.' }
  } finally {
    Pop-Location
  }

  $apk = Join-Path $PSScriptRoot 'android/app/build/outputs/apk/release/app-release.apk'
  if (-not (Test-Path -LiteralPath $apk)) { throw 'La compilación no produjo el APK esperado.' }
  $destino = [System.IO.Path]::GetFullPath($Salida)
  New-Item -ItemType Directory -Path (Split-Path $destino -Parent) -Force | Out-Null
  Copy-Item -LiteralPath $apk -Destination $destino -Force
  Write-Output "APK generado: $destino"
  Get-FileHash -LiteralPath $destino -Algorithm SHA256
} finally {
  Pop-Location
}
