# Slepe porownanie na zywym Haiku. PLATNE (limit 0,10 USD). Uruchamia wylacznie czlowiek. Klucz z pliku DPAPI, nie trafia do plikow ani na ekran.
param([Parameter(Mandatory=$true)][string]$DpapiFile,[Parameter(Mandatory=$true)][string]$Wyniki)
$ErrorActionPreference='Stop'
if ((Read-Host "Platne API, tylko dane syntetyczne. Wpisz HAIKU, aby kontynuowac") -cne 'HAIKU') {return}
$secret = ConvertTo-SecureString (Get-Content -LiteralPath $DpapiFile -Raw).Trim()
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $env:ANTHROPIC_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:WIESLAW_LAB_PLATNE = 'tak-place'
  $env:WIESLAW_MODEL = 'claude-haiku-5-5'
  & node (Join-Path $PSScriptRoot 'uruchom.mjs') $Wyniki '--live'
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secret.Dispose()
  Remove-Item Env:ANTHROPIC_API_KEY,Env:WIESLAW_LAB_PLATNE,Env:WIESLAW_MODEL -ErrorAction SilentlyContinue
}
