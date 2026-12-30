# Windows PowerShell. Platny egzamin osobowosci na zywym Haiku. Tylko dane syntetyczne. Klucz wylacznie z pliku DPAPI CurrentUser.
param([Parameter(Mandatory=$true)][string]$DpapiFile,
 [Parameter(Mandatory=$true)][string]$Wyniki,
 [ValidateRange(0.05,2)][double]$LimitUSD=0.5)
$ErrorActionPreference='Stop'
if (Test-Path -LiteralPath $Wyniki) { throw "Katalog wynikow juz istnieje: $Wyniki" }
Write-Host "Egzamin wysle do Haiku okolo 150 krotkich wypowiedzi syntetycznych. Limit kosztu: $LimitUSD USD."
if ((Read-Host "Paid API, synthetic data only. Type EGZAMIN to continue") -cne 'EGZAMIN') {return}
$secret = ConvertTo-SecureString (Get-Content -LiteralPath $DpapiFile -Raw).Trim()
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $env:ANTHROPIC_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:WIESLAW_LAB_PLATNE = 'tak-place'
  $env:WIESLAW_MODEL = 'claude-haiku-5-5'
  $env:WIESLAW_EGZAMIN_USD = $LimitUSD.ToString([Globalization.CultureInfo]::InvariantCulture)
  & node (Join-Path $PSScriptRoot 'egzamin-osobowosci.mjs') $Wyniki
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secret.Dispose()
  Remove-Item Env:ANTHROPIC_API_KEY,Env:WIESLAW_LAB_PLATNE,Env:WIESLAW_MODEL,Env:WIESLAW_EGZAMIN_USD -ErrorAction SilentlyContinue
}
