$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if (Test-Path '../Conta_Certa_V061.apk') { throw 'Use o pacote de codigo sem o APK.' }
function Check([string]$step) {
    if ($LASTEXITCODE -ne 0) { throw "Falha em $step, codigo $LASTEXITCODE" }
}
python -B teste.py
Check 'dados e documentos'
python -B teste_pacote.py
Check 'copia privada com dados e numeros do painel'
node --check app/src/main/assets/main.js
Check 'interface'
node teste_ui.js
Check 'menu e dashboard'
$build=Join-Path $env:ANDROID_HOME 'build-tools/35.0.0'
$jar=Join-Path $build 'lib/apksigner.jar'
if (!(Test-Path $jar) -or !(Test-Path "$env:ANDROID_HOME/platforms/android-35/android.jar")) {
    $sdk=Join-Path $env:ANDROID_HOME 'cmdline-tools/latest/bin/sdkmanager.bat'
    if (!(Test-Path $sdk)) { $sdk=(Get-Command sdkmanager.bat).Source }
    & $sdk 'platforms;android-35' 'build-tools;35.0.0'
    Check 'SDK Android'
}
gradle --no-daemon --stacktrace :app:assembleRelease
Check 'compilacao release'
$apk=Get-Item 'app/build/outputs/apk/release/app-release-unsigned.apk'
$meta=& "$build/aapt.exe" dump badging $apk.FullName
Check 'manifesto'
if (($meta -join ' ') -notmatch "package: name='br.com.contacerta.erp' versionCode='6101'") { throw 'Pacote Android inesperado.' }
$out=Join-Path $env:GITHUB_WORKSPACE 'entrega'
$tools=Join-Path $env:RUNNER_TEMP 'ferramentas55'
New-Item -ItemType Directory -Force -Path $out,$tools | Out-Null
& "$env:JAVA_HOME/bin/jlink.exe" --add-modules 'java.base,java.logging,java.xml,java.desktop,java.naming,java.management,jdk.crypto.ec,jdk.crypto.mscapi,jdk.unsupported,jdk.zipfs,jdk.localedata' --compress=2 --no-header-files --no-man-pages --output "$tools/java"
Check 'Java portatil'
Copy-Item $jar "$tools/apksigner.jar"
if (Test-Path "$build/NOTICE.txt") { Copy-Item "$build/NOTICE.txt" "$tools/NOTICE.txt" }
Copy-Item $apk.FullName "$out/ContaCerta.release"
Copy-Item 'windows/*' $out
[IO.Compression.ZipFile]::CreateFromDirectory($tools,"$out/ferramentas.zip")
# Verifica em uma pasta descartavel. Nenhuma chave ou APK de verificacao vai para o artefato.
$verify=Join-Path $env:RUNNER_TEMP 'validacao55'
New-Item -ItemType Directory -Force $verify | Out-Null
try {
    Copy-Item "$out/*" $verify
    $old=$env:LOCALAPPDATA
    try {
        $env:LOCALAPPDATA=$verify
        powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$verify/finalizar.ps1" -SemDados
        Check 'assinatura local simulada'
        $first=(Get-FileHash "$verify/ContaCertaERP_Assinatura/CHAVE_PRIVADA_NAO_PUBLICAR.txt").Hash
        powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$verify/finalizar.ps1" -SemDados
        Check 'reutilizacao da chave'
        if ((Get-FileHash "$verify/ContaCertaERP_Assinatura/CHAVE_PRIVADA_NAO_PUBLICAR.txt").Hash -ne $first) { throw 'A chave mudou.' }
        & "$build/apksigner.bat" verify --verbose "$verify/Conta_Certa_V061.apk"
        Check 'assinatura Android final'
    } finally { $env:LOCALAPPDATA=$old }
} finally { Remove-Item -LiteralPath $verify -Force -Recurse }
