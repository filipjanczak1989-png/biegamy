# Windows PowerShell. Żywy Claude Haiku: wyłącznie po świadomym wpisaniu HAIKU, z kluczem z istniejącego pliku DPAPI (CurrentUser),
# z limitem kosztu (0,15 USD na konto, 0,25 USD łącznie) i 100 wywołań na uruchomienie. Tylko dane syntetyczne. Klucz nie trafia do plików ani na ekran.
param([Parameter(Mandatory=$true)][string]$DpapiFile,
 [ValidateSet('dluga','krotka','oszczedna','zwiezla')][string]$Wariant='dluga',
 [switch]$Cache,
 [switch]$Glos,
 [ValidateSet('','pisze','pisze-glos','rozmowa')][string]$Tryb='',
 [switch]$Czytnik)
$ErrorActionPreference='Stop'
if ((Read-Host "Platne API, tylko dane syntetyczne. Wpisz HAIKU, aby kontynuowac") -cne 'HAIKU') {return}
$secret = ConvertTo-SecureString (Get-Content -LiteralPath $DpapiFile -Raw).Trim()
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $env:ANTHROPIC_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:WIESLAW_LAB_PLATNE = 'tak-place'
  $env:WIESLAW_MODEL = 'claude-haiku-5-5'
  $flags = @('--live','--open','--wariant',$Wariant)
  if ($Cache) { $flags += '--cache' }
  if ($Glos) { $flags += @('--widok','technika') }
  if ($Tryb) { $flags += @('--tryb',$Tryb) }
  if ($Czytnik) { $flags += '--czytnik' }
  & node (Join-Path $PSScriptRoot 'serwer.mjs') @flags
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secret.Dispose()
  Remove-Item Env:ANTHROPIC_API_KEY,Env:WIESLAW_LAB_PLATNE,Env:WIESLAW_MODEL -ErrorAction SilentlyContinue
}
