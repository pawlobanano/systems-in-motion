package main

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io/fs"
	"maps"
	"mime"
	"net/http"
	"path"
	"regexp"
	"strings"
	"sync"
	"time"
)

var (
	link      = regexp.MustCompile(`((?:href|src)="|url\()([\w./-]+)("|\))`)
	packs     = regexp.MustCompile(`\bgzip\s*(?:,|$|;\s*q=(?:1|0\.\d*[1-9]))`)
	importMap = regexp.MustCompile(`(?s)<script type="importmap">(.*?)</script>`)
)

const checks = `<head>
  <meta name="check" content="/check">`

type assets struct {
	web    fs.FS
	packed sync.Map
}

type pack struct {
	hash string
	data []byte
}

func (a *assets) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, "/")
	if name == "" || strings.HasSuffix(name, "/") {
		name += "index.html"
	}
	data, err := a.read(name)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	tag := hash(data)
	header := w.Header()
	header.Set("Cache-Control", "no-cache")
	if r.URL.Query().Get("v") == tag {
		header.Set("Cache-Control", "max-age=31536000, immutable")
	}
	header.Set("Content-Type", contentType(name, data))
	if path.Ext(name) != ".woff2" {
		header.Set("Vary", "Accept-Encoding")
		if r.Header.Get("Range") == "" && packs.MatchString(r.Header.Get("Accept-Encoding")) {
			header.Set("Content-Encoding", "gzip")
			data = a.gzip(name, tag, data)
			tag += "-gzip"
		}
	}
	header.Set("ETag", `"`+tag+`"`)
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

func (a *assets) read(name string) ([]byte, error) {
	data, err := fs.ReadFile(a.web, name)
	if err != nil {
		return nil, err
	}
	switch path.Ext(name) {
	case ".css":
		data = a.stamp(data)
	case ".html":
		data = bytes.Replace(a.modules(a.stamp(data)), []byte("<head>"), []byte(checks), 1)
	}
	return data, nil
}

func (a *assets) address(name string) string {
	if path.Ext(name) == ".html" {
		return name
	}
	data, err := a.read(name)
	if err != nil {
		return name
	}
	return name + "?v=" + hash(data)
}

func (a *assets) stamp(data []byte) []byte {
	return link.ReplaceAllFunc(data, func(match []byte) []byte {
		part := link.FindSubmatch(match)
		return []byte(string(part[1]) + a.address(string(part[2])) + string(part[3]))
	})
}

func (a *assets) modules(page []byte) []byte {
	part := importMap.FindSubmatch(page)
	if part == nil {
		return page
	}
	var table struct {
		Imports map[string]string `json:"imports"`
	}
	if json.Unmarshal(part[1], &table) != nil {
		return page
	}
	all := map[string]string{}
	maps.Copy(all, table.Imports)
	fs.WalkDir(a.web, ".", func(name string, _ fs.DirEntry, _ error) error {
		if path.Ext(name) != ".js" {
			return nil
		}
		address := "./" + a.address(name)
		all["./"+name] = address
		for key, target := range table.Imports {
			if rest, ok := strings.CutPrefix("./"+name, target); ok {
				all[key+rest] = address
			}
		}
		return nil
	})
	table.Imports = all
	out, _ := json.Marshal(table)
	script := `<script type="importmap">` + string(out) + "</script>"
	return bytes.Replace(page, part[0], []byte(script), 1)
}

func (a *assets) gzip(name, hash string, data []byte) []byte {
	if kept, ok := a.packed.Load(name); ok && kept.(pack).hash == hash {
		return kept.(pack).data
	}
	var out bytes.Buffer
	zip := gzip.NewWriter(&out)
	zip.Write(data)
	zip.Close()
	a.packed.Store(name, pack{hash, out.Bytes()})
	return out.Bytes()
}

func hash(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:6])
}

func contentType(name string, data []byte) string {
	if kind := mime.TypeByExtension(path.Ext(name)); kind != "" {
		return kind
	}
	return http.DetectContentType(data)
}
