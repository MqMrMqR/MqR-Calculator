param([int]$AppId, [string]$Check = 'Restore')
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class CalcWindow {
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, IntPtr cls, string name);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd, out int pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hwnd);
  [DllImport("user32.dll")] public static extern int GetWindowLongW(IntPtr hwnd, int index);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hwnd, int command);
  [DllImport("user32.dll")] public static extern int GetWindowRgn(IntPtr hwnd, IntPtr rgn);
  [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr hwnd);
  [DllImport("gdi32.dll")] public static extern IntPtr CreateRectRgn(int x, int y, int right, int bottom);
  [DllImport("gdi32.dll")] public static extern bool PtInRegion(IntPtr rgn, int x, int y);
  [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr obj);
}
"@
$handle = [IntPtr]::Zero
$ownerId = 0
do {
  $handle = [CalcWindow]::FindWindowEx([IntPtr]::Zero, $handle, [IntPtr]::Zero, 'MqR Calculator')
  [void][CalcWindow]::GetWindowThreadProcessId($handle, [ref]$ownerId)
} while ($handle.ToInt64() -and $ownerId -ne $AppId)
if (!$handle.ToInt64()) { throw 'Missing calculator window' }
if ($Check -in 'Pinned', 'Unpinned') {
  $topmost = ([CalcWindow]::GetWindowLongW($handle, -20) -band 8) -ne 0
  if ($topmost -ne ($Check -eq 'Pinned')) { throw "Unexpected WS_EX_TOPMOST for $Check" }
  Write-Output "Windows confirmed $Check"
  exit 0
}
if (![CalcWindow]::IsIconic($handle)) { throw 'Window did not minimize' }
[void][CalcWindow]::ShowWindow($handle, 9)
Start-Sleep -Milliseconds 400
if ([CalcWindow]::IsIconic($handle) -or ![CalcWindow]::IsWindowVisible($handle)) { throw 'Window did not restore' }
$scale = [CalcWindow]::GetDpiForWindow($handle) / 96
$rgn = [CalcWindow]::CreateRectRgn(0, 0, 0, 0)
try {
  if (![CalcWindow]::GetWindowRgn($handle, $rgn)) { throw 'Missing window shape' }
  if ([CalcWindow]::PtInRegion($rgn, 1, 1)) { throw 'Top corner blocks clicks' }
  if ([CalcWindow]::PtInRegion($rgn, 80 * $scale, 41 * $scale)) { throw 'Gap blocks clicks' }
  if (![CalcWindow]::PtInRegion($rgn, 80 * $scale, 18 * $scale)) { throw 'Missing toolbar' }
  if (![CalcWindow]::PtInRegion($rgn, 80 * $scale, 120 * $scale)) { throw 'Missing calculator body' }
} finally {
  [void][CalcWindow]::DeleteObject($rgn)
}
Write-Output 'Minimize, restore and click-through checks passed'
