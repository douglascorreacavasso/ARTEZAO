//go:build windows

package main

import (
	"artezao.local/distribuicao/common"
	"encoding/json"
	"fmt"
	"io"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
)

func main() {
	if common.Local() == "" {
		common.Msg("Não foi possível identificar a pasta local deste usuário.", "Artezão", 0x10)
		return
	}
	edge := common.Edge()
	if edge == "" {
		common.Msg("Microsoft Edge não encontrado. Esta edição web precisa do Edge já instalado. Não será instalado nada automaticamente.", "Artezão Web", 0x10)
		return
	}
	exe, _ := os.Executable()
	web := filepath.Join(filepath.Dir(exe), "web")
	if _, e := os.Stat(filepath.Join(web, "index.html")); e != nil {
		common.Msg("Arquivos da instalação ausentes. Execute novamente o instalador.", "Artezão", 0x10)
		return
	}
	data := common.Data()
	if e := os.MkdirAll(data, 0700); e != nil {
		common.Msg(e.Error(), "Artezão — dados", 0x10)
		return
	}
	// Preserve projects from the portable V36 if the installed profile is empty. Never overwrite.
	for _, name := range []string{"projetos.json", "grafo.json"} {
		dst := filepath.Join(data, name)
		if _, e := os.Stat(dst); os.IsNotExist(e) {
			old := filepath.Join(common.Local(), "Artezao-V36-Teste", name)
			if b, e := os.ReadFile(old); e == nil && json.Valid(b) {
				_ = os.WriteFile(dst, b, 0600)
			}
		}
	}
	logFile := filepath.Join(data, "execucao.log")
	log := func(msg string) {
		f, e := os.OpenFile(logFile, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0600)
		if e == nil {
			fmt.Fprintln(f, time.Now().Format(time.RFC3339), msg)
			f.Close()
		}
	}
	log("V46 iniciando")
	var last atomic.Int64
	last.Store(time.Now().Unix())
	origin := "http://127.0.0.1:8877"
	health := func(url string) bool {
		client := http.Client{Timeout: 2 * time.Second}
		r, e := client.Get(url + "/api/saude")
		if e != nil {
			return false
		}
		defer r.Body.Close()
		var x struct {
			Edition string `json:"edition"`
		}
		return r.StatusCode == 200 && json.NewDecoder(r.Body).Decode(&x) == nil && x.Edition == "v46-web"
	}
	launch := func() error {
		cmd := exec.Command(edge, "--app="+origin+"/index.html", "--user-data-dir="+filepath.Join(data, "PerfilEdge-v46"), "--no-first-run")
		cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
		if e := cmd.Start(); e != nil {
			return e
		}
		go func() {
			e := cmd.Wait()
			log(fmt.Sprintf("Processo inicial Edge encerrou (%v); serviço não depende dele", e))
		}()
		return nil
	}
	mime.AddExtensionType(".mjs", "text/javascript; charset=utf-8")
	mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
	var mu sync.Mutex
	fs := http.FileServer(http.Dir(web))
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != "127.0.0.1:8877" {
			http.Error(w, "Host inválido", 403)
			return
		}
		last.Store(time.Now().Unix())
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "no-store")
		if !strings.HasPrefix(r.URL.Path, "/api/") {
			// Sem redirecionar /index.html -> / (redirecionamento quebrava a navegação pelo service worker: ERR_FAILED).
			if strings.HasSuffix(r.URL.Path, "/index.html") {
				r.URL.Path = strings.TrimSuffix(r.URL.Path, "index.html")
			}
			fs.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		p := strings.TrimPrefix(r.URL.Path, "/api/")
		switch p {
		case "saude":
			fmt.Fprint(w, `{"ok":true,"gep":false,"edition":"v46-web"}`)
			return
		case "presenca":
			fmt.Fprint(w, `{"ok":true}`)
			return
		case "gep", "ocr":
			http.Error(w, `{"ok":false,"motivo":"Integração opcional não instalada nesta edição"}`, 503)
			return
		case "projetos", "grafo":
		default:
			http.NotFound(w, r)
			return
		}
		mu.Lock()
		defer mu.Unlock()
		f := filepath.Join(data, p+".json")
		if r.Method == "GET" {
			b, e := os.ReadFile(f)
			if os.IsNotExist(e) {
				if p == "projetos" {
					b = []byte("[]")
				} else {
					b = []byte(`{"nos":{},"arestas":{},"episodios":[],"calibracao":{}}`)
				}
			} else if e != nil {
				http.Error(w, "Não foi possível ler", 500)
				return
			}
			if !json.Valid(b) {
				http.Error(w, "Dados inválidos: preserve o arquivo", 500)
				return
			}
			w.Write(b)
			return
		}
		if r.Method != "POST" || r.Header.Get("Origin") != "http://127.0.0.1:8877" {
			http.Error(w, "Origem ou método inválido", 403)
			return
		}
		if _, e := os.Stat(f); e == nil {
			old, e := os.ReadFile(f)
			if e != nil || !json.Valid(old) {
				http.Error(w, "Dados anteriores indisponíveis", 409)
				return
			}
		}
		b, e := io.ReadAll(http.MaxBytesReader(w, r.Body, 32<<20))
		var v any
		if e != nil || json.Unmarshal(b, &v) != nil {
			http.Error(w, "JSON inválido", 400)
			return
		}
		if p == "projetos" {
			if _, ok := v.([]any); !ok {
				http.Error(w, "Lista esperada", 400)
				return
			}
		} else {
			if _, ok := v.(map[string]any); !ok {
				http.Error(w, "Objeto esperado", 400)
				return
			}
		}
		tmp := f + ".tmp"
		if e = os.WriteFile(tmp, b, 0600); e == nil {
			e = os.Rename(tmp, f)
		}
		if e != nil {
			http.Error(w, "Falha ao salvar", 500)
			return
		}
		fmt.Fprint(w, `{"ok":true}`)
	})
	ln, e := net.Listen("tcp4", "127.0.0.1:8877")
	if e != nil {
		if health(origin) {
			log("Instância V46 existente, reabrindo janela")
			if e = launch(); e != nil {
				common.Msg(e.Error(), "Artezão", 0x10)
			}
			return
		}
		log("Porta 8877 ocupada: " + e.Error())
		common.Msg("A porta 8877 está ocupada por outro programa ou uma versão anterior. Feche a edição anterior antes de abrir esta versão.", "Artezão", 0x30)
		return
	}
	defer ln.Close()
	srv := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 60 * time.Second, WriteTimeout: 60 * time.Second}
	failed := make(chan error, 1)
	go func() { failed <- srv.Serve(ln) }()
	for i := 0; i < 40 && !health(origin); i++ {
		time.Sleep(100 * time.Millisecond)
	}
	if !health(origin) {
		log("Falha na verificação HTTP")
		common.Msg("O servidor local não respondeu. Consulte "+logFile, "Artezão", 0x10)
		return
	}
	log("Servidor HTTP confirmado pronto")
	if e = launch(); e != nil {
		log(e.Error())
		common.Msg(e.Error(), "Artezão — erro de abertura", 0x10)
		return
	}
	// Edge pode encaminhar a abertura a um processo existente e sair imediatamente.
	// A sessão HTTP só termina após inatividade real, não quando o processo inicial termina.
	tick := time.NewTicker(15 * time.Second)
	defer tick.Stop()
	defer srv.Close()
	for {
		select {
		case e := <-failed:
			log(fmt.Sprintf("Servidor terminou: %v", e))
			return
		case <-tick.C:
			if time.Now().Unix()-last.Load() > 900 {
				log("Servidor encerrado após 15 minutos sem atividade")
				return
			}
		}
	}
}
