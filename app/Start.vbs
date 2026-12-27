Option Explicit
Dim fso, shell, baseDir, serverPath, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
serverPath = fso.BuildPath(baseDir, "server.js")

If Not fso.FileExists(serverPath) Then
  MsgBox "Cannot find app server file: " & serverPath, vbCritical, "Language Installer"
  WScript.Quit 1
End If

cmd = "node """ & serverPath & """"
On Error Resume Next
shell.Run cmd, 0, False
If Err.Number <> 0 Then
  MsgBox "Failed to start Node.js. Please ensure Node.js is installed and available in PATH." & vbCrLf & Err.Description, vbCritical, "Language Installer"
  WScript.Quit 1
End If
On Error GoTo 0
