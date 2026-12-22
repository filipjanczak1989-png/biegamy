Option Explicit
Dim shell, fs, node, folder, status
Set shell = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
folder = fs.GetParentFolderName(WScript.ScriptFullName)
node = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not fs.FileExists(node) Then
  MsgBox "Brak lokalnego Node w Program Files.", 48, "BiegaMy One"
  WScript.Quit 1
End If
shell.CurrentDirectory = folder
status = shell.Run(Chr(34) & node & Chr(34) & " " & Chr(34) & folder & "\centrum.mjs" & Chr(34), 0, True)
If status <> 0 Then MsgBox "Nie udalo sie otworzyc Centrum. Sprawdz kopie i przegladarke.", 48, "BiegaMy One"
