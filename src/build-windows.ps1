param(
    [Parameter(Mandatory=$true)][string]$PayloadDirectory,
    [Parameter(Mandatory=$true)][string]$OutputExe
)
$ErrorActionPreference = 'Stop'
$framework = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319'
$compiler = Join-Path $framework 'csc.exe'
$payloadZip = Join-Path ([IO.Path]::GetTempPath()) ("GeminiYemao-" + [guid]::NewGuid() + '.zip')
try {
    tar.exe -a -cf $payloadZip -C $PayloadDirectory '32x32' '48x48' '64x64' 'preview'
    if ($LASTEXITCODE -ne 0) { throw '无法打包安装器资源。' }
    $source = Join-Path $PSScriptRoot 'GeminiYemaoSetup.cs'
    & $compiler /nologo /target:winexe /codepage:65001 "/out:$OutputExe" "/resource:$payloadZip,payload.zip" /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:System.IO.Compression.dll $source
    if ($LASTEXITCODE -ne 0) { throw '安装器编译失败。' }
} finally {
    Remove-Item -LiteralPath $payloadZip -ErrorAction SilentlyContinue
}
