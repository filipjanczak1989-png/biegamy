param([Parameter(Mandatory=$true)][string]$Pakiet)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $Pakiet).Path
$start=Join-Path $root 'BiegaMy One.vbs'
$icon=Join-Path $root 'one.ico'
foreach($plik in @($start,$icon,(Join-Path $root 'www/sw.js'),(Join-Path $root 'start.mjs'))){
  if(!(Test-Path -LiteralPath $plik -PathType Leaf)){throw "Brak $plik"}
}
$cel=Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'BiegaMy One Demo.lnk'
if(Test-Path -LiteralPath $cel){ throw 'Na pulpicie jest juz taki skrot.' }
$w=New-Object -ComObject WScript.Shell
$s=$w.CreateShortcut($cel)
$s.TargetPath=Join-Path $env:SystemRoot 'System32/wscript.exe'
$s.Arguments='"'+$start+'"'
$s.WorkingDirectory=$root
$s.IconLocation=$icon+',0'
$s.Save()
$cel
