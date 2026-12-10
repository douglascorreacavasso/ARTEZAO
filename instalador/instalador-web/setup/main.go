//go:build windows

package main

import (
	"archive/zip"
	"artezao.local/distribuicao/common"
	"bytes"
	_ "embed"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

//go:embed payload.zip
var payload []byte

//go:embed termos.txt
var terms []byte
var u = common.U
var k = syscall.NewLazyDLL("kernel32.dll")
var cc = syscall.NewLazyDLL("comctl32.dll")
var g = syscall.NewLazyDLL("gdi32.dll")

func call(n string, a ...uintptr) uintptr { r, _, _ := u.NewProc(n).Call(a...); return r }
func msg(h, m, w, l uintptr) uintptr      { return call("SendMessageW", h, m, w, l) }
func txt(h uintptr, s string)             { call("SetWindowTextW", h, common.P(s)) }

var wnd, agree, install, cancel, progress, percent, status, list, instance, font uintptr
var busy, done bool

const WM_COMMAND = 0x111
const WM_APP = 0x8000

// Native UI message pump keeps installation responsive and marshals worker updates.
type wc struct {
	Size, Style                                            uint32
	Proc                                                   uintptr
	ClassExtra, WndExtra                                   int32
	Instance, Icon, Cursor, Background, Menu, Name, IconSm uintptr
}
type point struct{ X, Y int32 }
type message struct {
	Hwnd           uintptr
	Msg            uint32
	Wparam, Lparam uintptr
	Time           uint32
	Pt             point
	Private        uint32
}
type progressEvent struct {
	N    int
	Text string
	Err  error
	Done bool
}

var events = make(chan progressEvent, 256)

func update(n int, s string) {
	events <- progressEvent{N: n, Text: s}
	call("PostMessageW", wnd, WM_APP+1, 0, 0)
}
func ctrl(cl, s string, style uintptr, x, y, w, h int, id uintptr) uintptr {
	p := call("CreateWindowExW", 0, common.P(cl), common.P(s), style|0x50000000, uintptr(x), uintptr(y), uintptr(w), uintptr(h), wnd, id, instance, 0)
	msg(p, 0x30, font, 1)
	return p
}
func proc(h, m, w, l uintptr) uintptr {
	switch m {
	case 2:
		call("PostQuitMessage", 0)
		return 0
	case 0x10:
		if busy {
			return 0
		}
		call("DestroyWindow", h)
		return 0
	case WM_COMMAND:
		switch w & 0xffff {
		case 101:
			if !busy && !done {
				call("EnableWindow", install, msg(agree, 0xf0, 0, 0))
			}
		case 102:
			if busy {
				return 0
			}
			if done {
				p := filepath.Join(common.Program(), "Artezao.exe")
				if _, e := os.Stat(p); e != nil {
					common.Msg(e.Error(), "Artezão", 0x10)
					return 0
				}
				r, _, _ := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW").Call(h, common.P("open"), common.P(p), 0, common.P(common.Program()), 1)
				if r <= 32 {
					common.Msg(fmt.Sprintf("Falha ao abrir: %d", r), "Artezão", 0x10)
					return 0
				}
				call("DestroyWindow", h)
				return 0
			}
			if msg(agree, 0xf0, 0, 0) != 1 {
				return 0
			}
			busy = true
			call("EnableWindow", agree, 0)
			call("EnableWindow", install, 0)
			call("EnableWindow", cancel, 0)
			go func() {
				e := unpack()
				events <- progressEvent{Err: e, Done: true}
				call("PostMessageW", wnd, WM_APP+1, 0, 0)
			}()
		case 103:
			if !busy {
				call("DestroyWindow", h)
			}
		}
		return 0
	case WM_APP + 1:
		for {
			select {
			case e := <-events:
				if e.Done {
					busy = false
					call("EnableWindow", cancel, 1)
					if e.Err != nil {
						txt(status, "Erro — consulte instalacao.log")
						common.Msg(e.Err.Error(), "Artezão — instalação", 0x10)
						call("EnableWindow", agree, 1)
						call("EnableWindow", install, 1)
					} else {
						done = true
						msg(progress, 0x402, 100, 0)
						txt(percent, "100%")
						txt(status, "Instalação concluída.")
						txt(install, "Abrir Artezão")
						txt(cancel, "Concluir")
						call("EnableWindow", install, 1)
					}
				} else {
					msg(progress, 0x402, uintptr(e.N), 0)
					txt(percent, fmt.Sprintf("%d%%", e.N))
					msg(list, 0x180, 0, common.P(e.Text))
					count := msg(list, 0x18b, 0, 0)
					if count > 0 {
						msg(list, 0x197, count-1, 0)
					}
					txt(status, e.Text)
				}
			default:
				return 0
			}
		}
	}
	return call("DefWindowProcW", h, m, w, l)
}
func unpack() (err error) {
	data := common.Data()
	if err = os.MkdirAll(data, 0700); err != nil {
		return
	}
	log, e := os.OpenFile(filepath.Join(data, "instalacao.log"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0600)
	if e != nil {
		return e
	}
	defer log.Close()
	defer func() {
		if err != nil {
			fmt.Fprintln(log, "ERRO:", err)
		}
	}()
	report := func(n int, s string) { fmt.Fprintln(log, s); update(n, s) }
	if common.Edge() == "" {
		return fmt.Errorf("Microsoft Edge não encontrado; esta edição ainda utiliza o motor web")
	}
	dest := common.Program()
	if e = os.MkdirAll(filepath.Dir(dest), 0700); e != nil {
		return e
	}
	stage, e := os.MkdirTemp(filepath.Dir(dest), "Artezao-stage-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(stage)
	z, e := zip.NewReader(bytes.NewReader(payload), int64(len(payload)))
	if e != nil {
		return e
	}
	for i, f := range z.File {
		n := filepath.FromSlash(f.Name)
		if filepath.IsAbs(n) || strings.Contains(n, ":") || n == ".." || strings.HasPrefix(filepath.Clean(n), ".."+string(filepath.Separator)) || f.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("Entrada inválida no pacote")
		}
		if f.FileInfo().IsDir() {
			continue
		}
		p := filepath.Join(stage, n)
		if e = os.MkdirAll(filepath.Dir(p), 0700); e != nil {
			return e
		}
		r, e := f.Open()
		if e != nil {
			return e
		}
		o, e := os.OpenFile(p, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
		if e != nil {
			r.Close()
			return e
		}
		_, e = io.Copy(o, r)
		ce := o.Close()
		r.Close()
		if e != nil {
			return e
		}
		if ce != nil {
			return ce
		}
		report(5+int(82*(i+1)/len(z.File)), "Instalando: "+f.Name)
	}
	for _, n := range []string{"Artezao.exe", "web/index.html"} {
		if _, e = os.Stat(filepath.Join(stage, n)); e != nil {
			return e
		}
	}
	backup := ""
	if _, e = os.Stat(dest); e == nil {
		if _, e = os.Stat(filepath.Join(dest, "Artezao.exe")); e != nil {
			return fmt.Errorf("Destino já existe e não é reconhecido como Artezão")
		}
		backup = stage + "-anterior"
		if e = os.Rename(dest, backup); e != nil {
			return fmt.Errorf("Feche o Artezão antes de atualizar: %w", e)
		}
	}
	if e = os.Rename(stage, dest); e != nil {
		if backup != "" {
			_ = os.Rename(backup, dest)
		}
		return e
	}
	report(90, "Criando atalho e registro de desinstalação")
	// Optional shortcut uses standard Windows COM via PowerShell only after extraction. No hidden bootstrap.
	if e = common.Shortcut(filepath.Join(dest, "Artezao.exe"), common.MenuLink(), filepath.Join(dest, "Artezao.ico")); e != nil {
		report(94, "Atalho não criado: "+e.Error())
	}
	for _, a := range [][]string{{"DisplayName", "Artezão"}, {"Publisher", "Douglas"}, {"DisplayVersion", "38.0.0"}, {"InstallLocation", dest}, {"DisplayIcon", filepath.Join(dest, "Artezao.ico")}, {"UninstallString", `powershell.exe -NoProfile -File "` + filepath.Join(dest, "Desinstalar.ps1") + `"`}} {
		if e = common.Hidden("reg.exe", "add", common.Reg, "/v", a[0], "/t", "REG_SZ", "/d", a[1], "/f").Run(); e != nil {
			report(95, "Registro não criado: "+a[0])
		}
	}
	if backup != "" {
		report(98, "Cópia anterior preservada em "+backup)
	}
	report(100, "Arquivos instalados. Projetos preservados.")
	return nil
}
func main() {
	runtime.LockOSThread()
	if common.Local() == "" {
		common.Msg("Perfil do usuário indisponível", "Artezão", 0x10)
		return
	}
	instance, _, _ = k.NewProc("GetModuleHandleW").Call(0)
	cc.NewProc("InitCommonControls").Call()
	font, _, _ = g.NewProc("GetStockObject").Call(17)
	cursor := call("LoadCursorW", 0, 32512)
	icon := call("LoadIconW", instance, 1)
	if icon == 0 {
		icon = call("LoadIconW", 0, 32512)
	}
	namePtr := common.W("ArtezaoSetupV46")
	name := uintptr(unsafe.Pointer(namePtr))
	c := wc{Size: uint32(unsafe.Sizeof(wc{})), Proc: syscall.NewCallback(proc), Instance: instance, Icon: icon, IconSm: icon, Cursor: cursor, Background: 6, Name: name}
	if call("RegisterClassExW", uintptr(unsafe.Pointer(&c))) == 0 {
		common.Msg("Falha ao registrar a janela de instalação", "Artezão", 0x10)
		return
	}
	wnd = call("CreateWindowExW", 0, name, common.P("Artezão — Assistente de instalação"), 0x00ca0000, 0x80000000, 0x80000000, 700, 580, 0, 0, instance, 0)
	runtime.KeepAlive(namePtr)
	if wnd == 0 {
		common.Msg("Não foi possível abrir o assistente", "Artezão", 0x10)
		return
	}
	ctrl("STATIC", "ARTEZÃO  |  Instalação e atualização", 0, 20, 15, 650, 26, 0)
	ctrl("STATIC", "Desenvolvido por Douglas · Windows · edição web V46", 0, 20, 42, 650, 22, 0)
	ctrl("STATIC", "Destino: "+common.Program(), 0, 20, 68, 650, 32, 0)
	ctrl("EDIT", strings.ReplaceAll(strings.ReplaceAll(string(terms), "\r\n", "\n"), "\n", "\r\n"), 0x00a00844, 20, 105, 640, 185, 0)
	agree = ctrl("BUTTON", "Li e aceito os termos e informações da instalação", 3, 20, 300, 640, 27, 101)
	list = ctrl("LISTBOX", "", 0x00a00001, 20, 334, 640, 100, 0)
	progress = ctrl("msctls_progress32", "", 0, 20, 443, 575, 21, 0)
	percent = ctrl("STATIC", "0%", 0, 605, 441, 55, 24, 0)
	status = ctrl("STATIC", "Aguardando aceitação dos termos", 0, 20, 470, 640, 24, 0)
	install = ctrl("BUTTON", "Instalar", 1, 440, 500, 110, 30, 102)
	cancel = ctrl("BUTTON", "Cancelar", 0, 560, 500, 100, 30, 103)
	call("EnableWindow", install, 0)
	call("ShowWindow", wnd, 1)
	call("UpdateWindow", wnd)
	var m message
	for {
		r := call("GetMessageW", uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		if call("IsDialogMessageW", wnd, uintptr(unsafe.Pointer(&m))) == 0 {
			call("TranslateMessage", uintptr(unsafe.Pointer(&m)))
			call("DispatchMessageW", uintptr(unsafe.Pointer(&m)))
		}
	}
}
