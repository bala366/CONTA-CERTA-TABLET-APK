param([switch]$SemDados)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$work=Join-Path $env:TEMP ('cc61-'+[guid]::NewGuid().ToString('N'))
$store=Join-Path $env:LOCALAPPDATA 'ContaCertaERP_Assinatura'
$file=Join-Path $store 'CHAVE_PRIVADA_NAO_PUBLICAR.txt'
$dest=Join-Path $PSScriptRoot 'Conta_Certa_V061.apk'
function Check([string]$name) { if ($LASTEXITCODE -ne 0) { throw "Falha em $name" } }
try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    Write-Host 'Preparando o assinador do Conta Certa V061...'
    [IO.Compression.ZipFile]::ExtractToDirectory((Join-Path $PSScriptRoot 'ferramentas.zip'),$work)
    $java=Join-Path $work 'java\bin\java.exe'
    $jar=Join-Path $work 'apksigner.jar'
    $ks=Join-Path $work 'assinatura.p12'
    New-Item -ItemType Directory -Force -Path $store | Out-Null
    $new=!(Test-Path -LiteralPath $file)
    if ($new) {
        Write-Host 'Criando chave de assinatura permanente neste usuario do Windows.'
        $env:CC_PASS=[guid]::NewGuid().ToString('N')
        & "$work\java\bin\keytool.exe" -genkeypair -alias contacerta -keyalg RSA -keysize 3072 -validity 12784 -dname 'CN=Conta Certa ERP Android' -storetype PKCS12 -keystore $ks -storepass:env CC_PASS -keypass:env CC_PASS
        Check 'criacao da chave'
    } else {
        Write-Host 'Usando a chave existente.'
        $data=[IO.File]::ReadAllText($file).Trim()
        if (!($data -match '^([a-fA-F0-9]{32}):([a-zA-Z0-9+/=]+)$')) { throw 'Chave anterior invalida. Recupere a copia original.' }
        $env:CC_PASS=$Matches[1]
        [IO.File]::WriteAllBytes($ks,[Convert]::FromBase64String($Matches[2]))
    }
    $source=Join-Path $PSScriptRoot 'ContaCerta.release'
    if (!$SemDados) {
        Write-Host 'Feche todas as janelas do Conta Certa do Windows antes de continuar.'
        Write-Host 'O APK gerado tera uma copia PRIVADA dos seus dados. Nao publique nem compartilhe o APK.'
        $confirm=Read-Host 'Digite S para copiar e gerar o APK com os dados do computador'
        if ($confirm -notmatch '^[sS]$') { throw 'Cancelado. Nenhum dado foi alterado.' }
        $python=@(
          (Join-Path $env:LOCALAPPDATA 'ContaCertaV051_Atualizacao\.venv\Scripts\python.exe'),
          (Join-Path $env:LOCALAPPDATA 'ContaCertaV052_Atualizacao\.venv\Scripts\python.exe'),
          (Join-Path $env:LOCALAPPDATA 'ContaCertaRuntime\Python312\python.exe')
        ) | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1
        if (!$python) { throw 'Python do Conta Certa nao localizado. Execute no mesmo computador e usuario da V052.' }
        $source=Join-Path $work 'com_dados.release'
        & $python -I -B (Join-Path $PSScriptRoot 'preparar_apk.py') (Join-Path $PSScriptRoot 'ContaCerta.release') $source
        Check 'copia privada do banco'
    }
    $out=Join-Path $work 'assinado.apk'
    & $java -jar $jar sign --ks $ks --ks-type PKCS12 --ks-pass env:CC_PASS --key-pass env:CC_PASS --out $out $source
    Check 'assinatura'
    & $java -jar $jar verify --verbose --print-certs $out
    Check 'verificacao do APK'
    if ($new) {
        $private=$env:CC_PASS+':'+[Convert]::ToBase64String([IO.File]::ReadAllBytes($ks))
        $pending=Join-Path $store ([guid]::NewGuid().ToString('N')+'.tmp')
        [IO.File]::WriteAllText($pending,$private,[Text.Encoding]::ASCII)
        [IO.File]::Move($pending,$file)
    }
    Copy-Item -LiteralPath $out -Destination $dest -Force
    Write-Host "APK gerado: $dest"
    if (!$SemDados) { Write-Host "ATENCAO: APK contem dados particulares. Transfira por USB, nao envie ao GitHub." }
    Write-Host "Guarde uma copia privada da chave para as atualizacoes: $file"
} catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
finally {
    Remove-Item Env:CC_PASS -ErrorAction SilentlyContinue
    if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue }
}
