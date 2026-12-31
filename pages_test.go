package main

import (
	"encoding/json"
	"io/fs"
	"net/http"
	"path"
	"regexp"
	"strings"
	"testing"
	"testing/fstest"
)

const startedByTheBrowser = "worker.js"

var imported = regexp.MustCompile(`(?m)^(?:import|export)\b[^;"'=(]*["']([^"']+)["'];|\bimport\("([^"]+)"\)`)

func addresses(t *testing.T, h http.Handler) (string, map[string]string) {
	t.Helper()
	page := visit(h, "GET", "/").Body.String()
	part := importMap.FindStringSubmatch(page)
	if part == nil {
		t.Fatal("the page has no import map")
	}
	var table struct{ Imports map[string]string }
	if err := json.Unmarshal([]byte(part[1]), &table); err != nil {
		t.Fatal(err)
	}
	return page, table.Imports
}

func TestEachModuleHasOneAddress(t *testing.T) {
	web := embedded(t)
	h := routes(web)
	page, table := addresses(t, h)
	entries := regexp.MustCompile(`<(?:script type="module" src|link rel="modulepreload" href)="([^"]+)"`).FindAllStringSubmatch(page, -1)
	if entries == nil {
		t.Fatal("the page starts no module")
	}
	seen := map[string]string{}
	var walk func(address string)
	walk = func(address string) {
		name, _, _ := strings.Cut(strings.TrimPrefix(address, "./"), "?")
		if old, ok := seen[name]; ok {
			if old != strings.TrimPrefix(address, "./") {
				t.Errorf("%s has two addresses: %s and %s", name, old, address)
			}
			return
		}
		seen[name] = strings.TrimPrefix(address, "./")
		w := visit(h, "GET", "/"+seen[name])
		if w.Code != 200 || !strings.Contains(w.Header().Get("Cache-Control"), "immutable") {
			t.Fatalf("%s: status %d, Cache-Control %q", address, w.Code, w.Header().Get("Cache-Control"))
		}
		for _, found := range imported.FindAllStringSubmatch(w.Body.String(), -1) {
			key := found[1] + found[2]
			if strings.HasPrefix(key, ".") {
				key = "./" + path.Join(path.Dir(name), key)
			}
			next, ok := table[key]
			if !ok {
				t.Fatalf("%s imports %s, and the import map does not hold it", name, key)
			}
			walk(next)
		}
	}
	for _, entry := range entries {
		walk(entry[1])
	}
	fs.WalkDir(web, ".", func(name string, _ fs.DirEntry, _ error) error {
		if path.Ext(name) == ".js" && seen[name] == "" && name != startedByTheBrowser {
			t.Errorf("no module imports %s", name)
		}
		return nil
	})
}

func TestOnlyTheBinarySaysThatItCanCheck(t *testing.T) {
	web := embedded(t)
	file, err := fs.ReadFile(web, "index.html")
	if err != nil {
		t.Fatal(err)
	}
	mark := `<meta name="check" `
	if strings.Contains(string(file), mark) {
		t.Error("the file has the mark, so a static host shows a check that it cannot do")
	}
	if page := visit(routes(web), "GET", "/").Body.String(); strings.Count(page, mark) != 1 {
		t.Error("the page of the binary has no mark")
	}
}

func TestEachLinkHasAnAddress(t *testing.T) {
	h := routes(embedded(t))
	page := visit(h, "GET", "/").Body.String()
	text := page + visit(h, "GET", "/style.css").Body.String()
	links := regexp.MustCompile(`(?:(?:href|src)="|url\()([^#")][^")]*)`).FindAllStringSubmatch(text, -1)
	if len(links) < 10 {
		t.Fatalf("%d links", len(links))
	}
	for _, found := range links {
		if strings.HasPrefix(found[1], "https://") {
			continue
		}
		w := visit(h, "GET", "/"+found[1])
		if w.Code != 200 || !strings.Contains(w.Header().Get("Cache-Control"), "immutable") {
			t.Errorf("%s: status %d, Cache-Control %q", found[1], w.Code, w.Header().Get("Cache-Control"))
		}
	}
}

func TestPageKeepsItsOwnImports(t *testing.T) {
	h := routes(fstest.MapFS{
		"index.html": {Data: []byte(`<script type="importmap">{"imports": {"a": "./a.js", "up/": "../"}}</script>`)},
		"a.js":       {Data: []byte("one")},
	})
	_, table := addresses(t, h)
	if table["up/"] != "../" || table["a"] != table["./a.js"] || !strings.HasPrefix(table["a"], "./a.js?v=") {
		t.Errorf("imports: %v", table)
	}
}

func TestLinkToAPageHasNoHash(t *testing.T) {
	want := `<a href="index.html">me</a><a href="b.html">b</a>`
	h := routes(fstest.MapFS{"index.html": {Data: []byte(want)}, "b.html": {Data: []byte(want)}})
	if got := visit(h, "GET", "/").Body.String(); got != want {
		t.Errorf("page: %s", got)
	}
}

func TestEditGivesNewAddress(t *testing.T) {
	web := fstest.MapFS{
		"index.html": {Data: []byte(`<link href="a.css"><script type="importmap">{"imports": {}}</script>`)},
		"a.css":      {Data: []byte("@font-face { src: url(a.woff2) }")},
		"a.woff2":    {Data: []byte("one")},
		"a.js":       {Data: []byte("one")},
	}
	h := routes(web)
	before, old := addresses(t, h)
	tag := visit(h, "GET", "/").Header().Get("ETag")
	if w := visit(h, "GET", "/", "If-None-Match", tag); w.Code != 304 {
		t.Errorf("same content: status %d", w.Code)
	}

	web["a.js"] = &fstest.MapFile{Data: []byte("two")}
	if _, fresh := addresses(t, h); fresh["./a.js"] == old["./a.js"] {
		t.Error("an edited module keeps its address")
	}
	if w := visit(h, "GET", "/", "If-None-Match", tag); w.Code != 200 || w.Header().Get("Cache-Control") != "no-cache" {
		t.Errorf("page after an edit: status %d, Cache-Control %q", w.Code, w.Header().Get("Cache-Control"))
	}
	if w := visit(h, "GET", strings.TrimPrefix(old["./a.js"], ".")); w.Header().Get("Cache-Control") != "no-cache" {
		t.Errorf("old address: Cache-Control %q", w.Header().Get("Cache-Control"))
	}

	web["a.woff2"] = &fstest.MapFile{Data: []byte("two")}
	style := regexp.MustCompile(`a\.css\?v=\w+`)
	if after, _ := addresses(t, h); style.FindString(after) == style.FindString(before) {
		t.Error("an edited font keeps the address of its style sheet")
	}
}
