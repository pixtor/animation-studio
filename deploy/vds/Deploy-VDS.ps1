# Windows PowerShell 5.1+ or PowerShell 7. The unlock key only travels on SSH stdin.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true, Position=0)]
    [ValidatePattern('^[a-zA-Z0-9_][a-zA-Z0-9._-]*(?:@[a-zA-Z0-9][a-zA-Z0-9.-]*)?$')]
    [string] $Server,
    [ValidateRange(1,65535)] [int] $Port = 22,
    [switch] $Update,
    [switch] $Tunnel,
    [ValidateRange(1,65535)] [int] $LocalPort = 18080
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$ssh = (Get-Command ssh -CommandType Application | Select-Object -First 1).Source
$base = @('-p',[string]$Port,'-o','ServerAliveInterval=30','-o','ServerAliveCountMax=4')
if ($Tunnel) {
    Write-Host "Keep this window open. Visit http://127.0.0.1:$LocalPort/ after connecting."
    & $ssh @base -N -o ExitOnForwardFailure=yes -L "127.0.0.1:${LocalPort}:127.0.0.1:8080" $Server
    exit $LASTEXITCODE
}
$scp = (Get-Command scp -CommandType Application | Select-Object -First 1).Source
$name = 'Slonyata-VDS-linux-amd64.tar'
$tar = Join-Path $PSScriptRoot $name
$expected = (Get-Content -LiteralPath "$tar.sha256" -Encoding ASCII -TotalCount 1).Split(' ')[0]
$sha = (Get-FileHash -LiteralPath $tar -Algorithm SHA256).Hash.ToLowerInvariant()
if ($sha -cne $expected) { throw 'Checksum mismatch. Copy the full kit again.' }
$keyName = $sha.Substring(0,16) + '.unlock'
$keyFile = Join-Path (Split-Path -Parent $PSScriptRoot) "vds-private/$keyName"
if (-not $Update -and -not (Test-Path -LiteralPath $keyFile -PathType Leaf)) {
    throw "Missing the separate unlock file in vds-private/$keyName"
}
$preflight = @'
set -eu
umask 077
docker compose version
docker version --format '{{.Server.Os}}/{{.Server.Arch}}' | grep -Fx linux/amd64
command -v sha256sum >/dev/null
command -v bash >/dev/null
command -v tar >/dev/null
if test -L slonyata-vds; then exit 31; fi
if test -e slonyata-vds && ! test -f slonyata-vds/.deployment && ! test -f slonyata-vds/studio.sh; then
  echo 'Existing directory ~/slonyata-vds is not a studio installation.' >&2
  exit 32
fi
mkdir -p slonyata-vds
chmod 700 slonyata-vds
touch slonyata-vds/.deployment
'@
& $ssh @base -T $Server ($preflight.Replace("`r",''))
if ($LASTEXITCODE -ne 0) { throw 'Preflight failed. Check SSH, Docker and Compose on your VDS.' }
$remote = 'incoming-' + $sha.Substring(0,16) + '.tar'
& $scp -P $Port $tar "${Server}:slonyata-vds/$remote"
if ($LASTEXITCODE -ne 0) { throw 'Upload failed.' }
$prepare = "set -eu; umask 077; cd slonyata-vds; echo '$sha  $remote' | sha256sum -c -; tar --no-same-owner -xf '$remote'; mv -f '$remote' package.tar; "
if ($Update) {
    & $ssh @base -T $Server ($prepare + 'bash studio.sh update')
} else {
    $OutputEncoding = [System.Text.ASCIIEncoding]::new()
    Get-Content -LiteralPath $keyFile -Encoding ASCII -TotalCount 1 | & $ssh @base -T $Server ($prepare + 'bash studio.sh install')
}
if ($LASTEXITCODE -ne 0) { throw 'Installation did not finish. Check bash studio.sh status and logs on the VDS.' }
Write-Host "Ready. To connect, run .\Deploy-VDS.ps1 $Server -Port $Port -Tunnel"
