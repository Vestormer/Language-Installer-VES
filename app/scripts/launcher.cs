using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("Language Installer")]
[assembly: AssemblyDescription("Language Installer")]
[assembly: AssemblyProduct("Language Installer")]
[assembly: AssemblyCompany("Vestormer")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace LanguageInstallerLauncher
{
    internal static class Program
    {
        private const uint MB_OK = 0x00000000;
        private const uint MB_ICONERROR = 0x00000010;

        [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern int MessageBoxW(IntPtr hWnd, string lpText, string lpCaption, uint uType);

        private static void ShowError(string message)
        {
            MessageBoxW(IntPtr.Zero, message, "Language Installer", MB_OK | MB_ICONERROR);
        }

        private static string FindNodeExecutable()
        {
            string programW6432 = Environment.GetEnvironmentVariable("ProgramW6432");
            string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string programFilesX86 = Environment.ExpandEnvironmentVariables("%ProgramFiles(x86)%");
            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

            string[] candidates = new string[]
            {
                string.IsNullOrEmpty(programW6432) ? null : Path.Combine(programW6432, "nodejs", "node.exe"),
                string.IsNullOrEmpty(programFiles) ? null : Path.Combine(programFiles, "nodejs", "node.exe"),
                (string.IsNullOrEmpty(programFilesX86) || programFilesX86.IndexOf('%') >= 0) ? null : Path.Combine(programFilesX86, "nodejs", "node.exe"),
                string.IsNullOrEmpty(localAppData) ? null : Path.Combine(localAppData, "nodejs", "node.exe")
            };

            for (int i = 0; i < candidates.Length; i++)
            {
                string candidate = candidates[i];
                if (!string.IsNullOrEmpty(candidate) && File.Exists(candidate))
                {
                    return candidate;
                }
            }

            return "node.exe";
        }

        [STAThread]
        private static int Main()
        {
            string exeDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
            if (string.IsNullOrEmpty(exeDir))
            {
                exeDir = AppDomain.CurrentDomain.BaseDirectory;
            }

            string appDir = Path.Combine(exeDir, "app");
            string serverJs = Path.Combine(appDir, "server.js");

            if (!File.Exists(serverJs))
            {
                string fallbackServerJs = Path.Combine(exeDir, "server.js");
                if (File.Exists(fallbackServerJs))
                {
                    appDir = exeDir;
                    serverJs = fallbackServerJs;
                }
                else
                {
                    ShowError("Cannot locate app\\server.js next to Language Installer.exe.");
                    return 1;
                }
            }

            string nodeExe = FindNodeExecutable();
            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = nodeExe;
            psi.Arguments = "\"" + serverJs + "\"";
            psi.WorkingDirectory = appDir;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;

            try
            {
                Process.Start(psi);
                return 0;
            }
            catch (Exception ex)
            {
                ShowError("Failed to start Node.js. Please ensure Node.js is installed and available in PATH.\n\n" + ex.Message);
                return 1;
            }
        }
    }
}
