Option Explicit
Dim shell, fs, node, folder, status
Set shell = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
folder = fs.GetParentFolderName(WScript.ScriptFullName)
node = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not fs.FileExists(node) Then
  MsgBox "Brak lokalnego srodowiska One. Uzyj adresu HTTPS udostepnionego przez organizatora.", 48, "BiegaMy One"
  WScript.Quit 1
End If
status = shell.Run(Chr(34) & node & Chr(34) & " " & Chr(34) & folder & "\start.mjs" & Chr(34), 0, True)
If status = 2 Then
  MsgBox "Adres dziennika jest zajety. Odczekaj 3 minuty i otworz ponownie. Nie usuwaj danych.", 48, "BiegaMy One"
ElseIf status <> 0 Then
  MsgBox "Nie udalo sie otworzyc One. Sprawdz komplet plikow i dostepnosc Chrome lub Edge.", 48, "BiegaMy One"
End If
