' Uruchamia BiegaMy Centrum bez okna konsoli. Nic nie instaluje i niczego nie zmienia w systemie.
Option Explicit
Dim powloka, pliki, folder, znak, i, polecenie
Set powloka = CreateObject("WScript.Shell")
Set pliki = CreateObject("Scripting.FileSystemObject")
folder = pliki.GetParentFolderName(WScript.ScriptFullName)
znak = pliki.BuildPath(pliki.GetSpecialFolder(2), "biegamy-blad.txt")
If Not pliki.FileExists(pliki.BuildPath(folder, "runtime\node.exe")) Or Not pliki.FileExists(pliki.BuildPath(folder, "uruchom.mjs")) Then
  MsgBox "Najpierw rozpakuj cały folder: kliknij plik ZIP prawym przyciskiem i wybierz „Wyodrębnij wszystkie”. Potem otwórz BiegaMy z rozpakowanego folderu.", vbExclamation, "BiegaMy"
  WScript.Quit 1
End If
On Error Resume Next
If pliki.FileExists(znak) Then pliki.DeleteFile znak, True
powloka.CurrentDirectory = folder
polecenie = """" & folder & "\runtime\node.exe"" --no-warnings """ & folder & "\uruchom.mjs"""
powloka.Run polecenie, 0, False
If Err.Number <> 0 Then
  MsgBox "Windows nie pozwolił uruchomić BiegaMy. Sprawdź program antywirusowy albo użyj pliku „BiegaMy zapasowy start”.", vbExclamation, "BiegaMy"
  WScript.Quit 1
End If
For i = 1 To 20
  WScript.Sleep 500
  If pliki.FileExists(znak) Then
    MsgBox "BiegaMy nie uruchomiło się. Rozpakuj paczkę jeszcze raz do nowego folderu. Twoje dane są bezpieczne.", vbExclamation, "BiegaMy"
    WScript.Quit 1
  End If
Next
