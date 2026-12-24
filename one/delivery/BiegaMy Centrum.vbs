Option Explicit
Dim shell, fs, node, folder, status, msg
Set shell = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
folder = fs.GetParentFolderName(WScript.ScriptFullName)
node = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
status = 11
If Not fs.FileExists(node) Then
  msg = "Brak Node.js w Program Files. Sprawdz instalacje Node 24.12.0."
ElseIf Not fs.FileExists(folder & "\centrum.mjs") Then
  msg = "Brak pliku centrum.mjs. Sprawdz katalog Centrum II."
Else
  On Error Resume Next
  shell.CurrentDirectory = folder
  If Err.Number = 0 Then status = shell.Run(Chr(34) & node & Chr(34) & " " & Chr(34) & folder & "\centrum.mjs" & Chr(34), 0, True)
  If Err.Number <> 0 Then status = 11
  On Error GoTo 0
  Select Case status
    Case 0
      WScript.Quit 0
    Case 12
      msg = "Nie mozna otworzyc okna. Sprawdz dostepnosc Chrome lub Edge."
    Case 13
      msg = "Centrum II jest zajete lub nie odpowiada. Sprawdz otwarte okno."
    Case Else
      msg = "Nie udalo sie uruchomic Centrum II. Sprawdz pliki i dostep do katalogu danych."
  End Select
End If
shell.Popup msg & vbCrLf & "Start zatrzymany. Bez automatycznych ponowien.", 30, "BiegaMy Centrum II", 48
WScript.Quit status