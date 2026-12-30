# Windows PowerShell, existing DPAPI CurrentUser SecureString file only.
param([Parameter(Mandatory=$true)][string]$DpapiFile,
 [ValidateSet('claude-haiku-5-5','claude-haiku-4-5-20251001')][string]$Model='claude-haiku-5-5',
 [switch]$Czytnik)
$ErrorActionPreference='Stop'
if ((Read-Host "Paid API, synthetic data only. Type HAIKU to continue") -cne 'HAIKU') {return}
$secret = ConvertTo-SecureString (Get-Content -LiteralPath $DpapiFile -Raw).Trim()
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $env:ANTHROPIC_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:WIESLAW_LAB_PLATNE = 'tak-place'
  $env:WIESLAW_MODEL = $Model
  $flags = @('--live','--open')
  if ($Czytnik) { $flags += '--czytnik' }
  & node (Join-Path $PSScriptRoot 'serwer.mjs') @flags
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secret.Dispose()
  Remove-Item Env:ANTHROPIC_API_KEY,Env:WIESLAW_LAB_PLATNE,Env:WIESLAW_MODEL -ErrorAction SilentlyContinue
}
