//go:build windows

package common

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

var U = syscall.NewLazyDLL("user32.dll")

func W(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }
func P(s string) uintptr { return uintptr(unsafe.Pointer(W(s))) }
func Msg(s, t string, flags uintptr) uintptr {
	r, _, _ := U.NewProc("MessageBoxW").Call(0, P(s), P(t), flags)
	return r
}
func Local() string   { return os.Getenv("LOCALAPPDATA") }
func Program() string { return filepath.Join(Local(), "Programs", "Artezao-Web") }
func Data() string    { return filepath.Join(Local(), "Artezao-Web") }
func Edge() string {
	for _, root := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), Local()} {
		if root == "" {
			continue
		}
		p := filepath.Join(root, "Microsoft", "Edge", "Application", "msedge.exe")
		if st, e := os.Stat(p); e == nil && !st.IsDir() {
			return p
		}
	}
	return ""
}
func Hidden(name string, args ...string) *exec.Cmd {
	c := exec.Command(name, args...)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	return c
}
func Shortcut(target, link, icon string) error {
	q := func(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }
	code := "$w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut(" + q(link) + "); $s.TargetPath=" + q(target) + "; $s.WorkingDirectory=" + q(filepath.Dir(target)) + "; $s.IconLocation=" + q(icon+",0") + "; $s.Save()"
	return Hidden("powershell.exe", "-NoProfile", "-NonInteractive", "-Command", code).Run()
}
func MenuLink() string {
	return filepath.Join(os.Getenv("APPDATA"), "Microsoft", "Windows", "Start Menu", "Programs", "Artezão Web.lnk")
}

const Reg = `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\ArtezaoWeb`
