import { execFile } from 'child_process'
import { ActiveWindowInfo } from '@shared/types'

/**
 * Permitted, opt-in Windows foreground window & fullscreen detector.
 * - Uses only Win32 GetForegroundWindow, GetWindowThreadProcessId, GetWindowRect
 *   and Get-Process for the active process name & window title.
 * - NO keystroke logging. NO screenshots. NO background browsing history capture.
 */
const PS_SCRIPT = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WinProbe {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
}
"@
$hwnd = [WinProbe]::GetForegroundWindow()
if ($hwnd -eq [IntPtr]::Zero) { exit 0 }
[uint32]$procId = 0
[WinProbe]::GetWindowThreadProcessId($hwnd, [ref]$procId) | Out-Null
$proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
$sb = New-Object System.Text.StringBuilder 512
[WinProbe]::GetWindowText($hwnd, $sb, 512) | Out-Null
$rect = New-Object WinProbe+RECT
[WinProbe]::GetWindowRect($hwnd, [ref]$rect) | Out-Null
$sw = [WinProbe]::GetSystemMetrics(0)
$sh = [WinProbe]::GetSystemMetrics(1)
$w = $rect.Right - $rect.Left
$h = $rect.Bottom - $rect.Top
$pName = if ($proc) { $proc.ProcessName } else { "" }
$ignoreShell = @("explorer", "ShellExperienceHost", "SearchHost", "StartMenuExperienceHost", "Progman")
$isFs = ($w -ge $sw -and $h -ge $sh -and $sw -gt 0 -and $sh -gt 0 -and ($ignoreShell -notcontains $pName))
@{ processName = $pName; title = $sb.ToString(); isFullscreen = [bool]$isFs } | ConvertTo-Json -Compress
`

export class WindowsMonitor {
  private timer: NodeJS.Timeout | null = null
  private lastWindow: ActiveWindowInfo | null = null
  private inFlight = false
  private onUpdate: (info: ActiveWindowInfo) => void

  constructor(onUpdate: (info: ActiveWindowInfo) => void) {
    this.onUpdate = onUpdate
  }

  public isSupported(): boolean {
    return process.platform === 'win32'
  }

  public getLastWindow(): ActiveWindowInfo | null {
    return this.lastWindow
  }

  public start(intervalMs = 3500): void {
    if (!this.isSupported() || this.timer) return
    void this.poll()
    this.timer = setInterval(() => {
      void this.poll()
    }, intervalMs)
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  public pollOnce(): Promise<ActiveWindowInfo | null> {
    if (!this.isSupported()) return Promise.resolve(null)
    return new Promise((resolve) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', PS_SCRIPT],
        { timeout: 3000, windowsHide: true },
        (err, stdout) => {
          if (err || !stdout.trim()) {
            resolve(null)
            return
          }
          try {
            const parsed = JSON.parse(stdout.trim()) as {
              processName?: string
              title?: string
              isFullscreen?: boolean
            }
            const info: ActiveWindowInfo = {
              processName: (parsed.processName || '').toLowerCase(),
              title: parsed.title || '',
              isFullscreen: Boolean(parsed.isFullscreen),
              timestamp: Date.now()
            }
            resolve(info)
          } catch {
            resolve(null)
          }
        }
      )
    })
  }

  private async poll(): Promise<void> {
    if (this.inFlight) return
    this.inFlight = true
    try {
      const info = await this.pollOnce()
      if (info) {
        this.lastWindow = info
        this.onUpdate(info)
      }
    } finally {
      this.inFlight = false
    }
  }
}
