Option Explicit
Dim fso, shell, baseDir, serverPath, cmd, nodeBin, nodeCands, nc
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
serverPath = fso.BuildPath(baseDir, "server.js")
shell.CurrentDirectory = baseDir

If Not fso.FileExists(serverPath) Then
  MsgBox "Cannot find app server file: " & serverPath, vbCritical, "Language Installer"
  WScript.Quit 1
End If

nodeBin = ""
nodeCands = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\nodejs\node.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\nodejs\node.exe"), _
  shell.ExpandEnvironmentStrings("%LOCALAPPDATA%\nodejs\node.exe") _
)
For Each nc In nodeCands
  If fso.FileExists(nc) Then
    nodeBin = nc
    Exit For
  End If
Next

If nodeBin <> "" Then
  cmd = """" & nodeBin & """ """ & serverPath & """"
Else
  cmd = "node """ & serverPath & """"
End If

On Error Resume Next
shell.Run cmd, 0, False
If Err.Number <> 0 Then
  MsgBox "Failed to start Node.js. Please ensure Node.js is installed and available in PATH." & vbCrLf & Err.Description, vbCritical, "Language Installer"
  WScript.Quit 1
End If
On Error GoTo 0
