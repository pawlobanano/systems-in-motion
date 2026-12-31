package main

import (
	"bytes"
	"compress/gzip"
	"io"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func visit(h http.Handler, method, target string, headers ...string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, target, nil)
	for i := 0; i < len(headers); i += 2 {
		r.Header.Set(headers[i], headers[i+1])
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func unzip(t *testing.T, data []byte) []byte {
	t.Helper()
	zip, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		t.Fatal(err)
	}
	out, err := io.ReadAll(zip)
	if err != nil {
		t.Fatal(err)
	}
	return out
}

func embedded(t *testing.T) fs.FS {
	t.Helper()
	web, err := fs.Sub(files, "web")
	if err != nil {
		t.Fatal(err)
	}
	return web
}

func TestAssetIsPlainOrGzip(t *testing.T) {
	web := embedded(t)
	h := routes(web)
	want, _ := fs.ReadFile(web, "app.js")

	plain := visit(h, "GET", "/app.js")
	if plain.Code != 200 || plain.Header().Get("Content-Encoding") != "" || !bytes.Equal(plain.Body.Bytes(), want) {
		t.Errorf("plain: status %d, encoding %q, %d bytes", plain.Code, plain.Header().Get("Content-Encoding"), plain.Body.Len())
	}
	small := visit(h, "GET", "/app.js", "Accept-Encoding", "gzip, deflate, br")
	if small.Header().Get("Content-Encoding") != "gzip" || small.Body.Len() >= len(want)/2 || !bytes.Equal(unzip(t, small.Body.Bytes()), want) {
		t.Errorf("gzip: encoding %q, %d bytes", small.Header().Get("Content-Encoding"), small.Body.Len())
	}
	for _, w := range []*httptest.ResponseRecorder{plain, small} {
		if got := w.Header().Get("Vary"); got != "Accept-Encoding" {
			t.Errorf("Vary = %q", got)
		}
	}
	if plain.Header().Get("ETag") == small.Header().Get("ETag") {
		t.Error("the plain and the gzip answer have the same ETag")
	}
}

func TestAssetFollowsAcceptEncoding(t *testing.T) {
	h := routes(embedded(t))
	for accept, want := range map[string]string{
		"gzip":                  "gzip",
		"br, gzip;q=0.8, *;q=0": "gzip",
		"gzip; q=1.0":           "gzip",
		"gzip;q=0":              "",
		"gzip;q=0.0, br":        "",
		"identity":              "",
	} {
		if got := visit(h, "GET", "/app.js", "Accept-Encoding", accept).Header().Get("Content-Encoding"); got != want {
			t.Errorf("%q: encoding %q, want %q", accept, got, want)
		}
	}
}

func TestAssetHeadAndRange(t *testing.T) {
	web := embedded(t)
	h := routes(web)
	want, _ := fs.ReadFile(web, "app.js")

	head := visit(h, "HEAD", "/app.js", "Accept-Encoding", "gzip")
	if head.Code != 200 || head.Body.Len() != 0 || head.Header().Get("Content-Encoding") != "gzip" {
		t.Errorf("HEAD: status %d, %d bytes, encoding %q", head.Code, head.Body.Len(), head.Header().Get("Content-Encoding"))
	}
	part := visit(h, "GET", "/app.js", "Accept-Encoding", "gzip", "Range", "bytes=10-19")
	if part.Code != 206 || part.Header().Get("Content-Encoding") != "" || !bytes.Equal(part.Body.Bytes(), want[10:20]) {
		t.Errorf("Range: status %d, body %q", part.Code, part.Body)
	}
}

func TestAssetValidator(t *testing.T) {
	web := fstest.MapFS{"a.js": {Data: []byte("one")}}
	h := routes(web)
	tag := visit(h, "GET", "/a.js", "Accept-Encoding", "gzip").Header().Get("ETag")

	same := visit(h, "GET", "/a.js", "Accept-Encoding", "gzip", "If-None-Match", tag)
	if same.Code != 304 || same.Body.Len() != 0 {
		t.Errorf("same content: status %d, %d bytes", same.Code, same.Body.Len())
	}
	web["a.js"] = &fstest.MapFile{Data: []byte("two")}
	edited := visit(h, "GET", "/a.js", "Accept-Encoding", "gzip", "If-None-Match", tag)
	if edited.Code != 200 || string(unzip(t, edited.Body.Bytes())) != "two" {
		t.Errorf("edited content: status %d", edited.Code)
	}
}

func TestAssetContentTypes(t *testing.T) {
	h := routes(embedded(t))
	for target, want := range map[string]string{
		"/":                                    "text/html; charset=utf-8",
		"/style.css":                           "text/css; charset=utf-8",
		"/app.js":                              "text/javascript; charset=utf-8",
		"/favicon.svg":                         "image/svg+xml",
		"/libs/three/LICENSE":                  "text/plain; charset=utf-8",
		"/manifest.webmanifest":                "application/manifest+json",
		"/icon-192.png":                        "image/png",
		"/fonts/geist-latin-wght-normal.woff2": "font/woff2",
	} {
		w := visit(h, "GET", target, "Accept-Encoding", "gzip")
		if got := w.Header().Get("Content-Type"); w.Code != 200 || got != want {
			t.Errorf("%s: status %d, type %q, want %q", target, w.Code, got, want)
		}
		if target == "/fonts/geist-latin-wght-normal.woff2" && w.Header().Get("Content-Encoding") != "" {
			t.Error("a font is compressed two times")
		}
	}
}

func TestEachVendoredWorkHasItsLicence(t *testing.T) {
	h := routes(embedded(t))
	for target, want := range map[string]string{
		"/libs/three/LICENSE":        "three.js authors",
		"/libs/three/LICENSE-earcut": "Mapbox",
		"/libs/lucide/LICENSE":       "Cole Bemis",
		"/fonts/OFL-geist.txt":       "SIL OPEN FONT LICENSE Version 1.1",
		"/fonts/OFL-geist-mono.txt":  "SIL OPEN FONT LICENSE Version 1.1",
	} {
		if w := visit(h, "GET", target); w.Code != 200 || !strings.Contains(w.Body.String(), want) {
			t.Errorf("%s: status %d, no %q", target, w.Code, want)
		}
	}
}

func TestGoKeepsEachFolderInTheModule(t *testing.T) {
	fs.WalkDir(embedded(t), ".", func(name string, entry fs.DirEntry, _ error) error {
		if entry.IsDir() && entry.Name() == "vendor" {
			t.Errorf("go install leaves out web/%s", name)
		}
		return nil
	})
}

func TestFolderGivesItsPage(t *testing.T) {
	h := routes(fstest.MapFS{"copy/index.html": {Data: []byte("<title>copy</title>")}})
	if w := visit(h, "GET", "/copy/"); w.Code != 200 || w.Header().Get("Content-Type") != "text/html; charset=utf-8" {
		t.Errorf("status %d, type %q", w.Code, w.Header().Get("Content-Type"))
	}
}

func TestRoutes(t *testing.T) {
	h := routes(embedded(t))
	for _, target := range []string{"/none.js", "/lessons/", "/lessons", "/../main.go"} {
		if w := visit(h, "GET", target); w.Code == 200 {
			t.Errorf("%s: status %d", target, w.Code)
		}
	}
	if w := visit(h, "GET", "/check"); w.Code != http.StatusMethodNotAllowed {
		t.Errorf("GET /check: status %d", w.Code)
	}
}
