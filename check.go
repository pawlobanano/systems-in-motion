package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"io"
	"io/fs"
	"log"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode"
)

const (
	askLimit      = 64 << 10
	quoteLimit    = 50
	pageLimit     = 8 << 20
	redirectLimit = 5
	loadLimit     = 20 * time.Second
	keep          = 10 * time.Minute
	zeroWidth     = 0x200B
	byteOrderMark = 0xFEFF
)

var markup = regexp.MustCompile(`(?is)<!--.*?(?:-->|\z)` +
	`|<script(?:[\s/>]|\z).*?(?:</script\s*>|\z)` +
	`|<style(?:[\s/>]|\z).*?(?:</style\s*>|\z)` +
	`|<noscript(?:[\s/>]|\z).*?(?:</noscript\s*>|\z)` +
	`|</?[a-z](?:=\s*"[^"]*"|=\s*'[^']*'|[^>])*>` +
	`|<[!?][^>]*>`)

type query struct {
	URL    string   `json:"url"`
	Quotes []string `json:"quotes"`
}

type result struct {
	Found []bool `json:"found"`
}

type entry struct {
	text  string
	until time.Time
}

type checker struct {
	web   fs.FS
	load  func(address string) (string, error)
	now   func() time.Time
	mu    sync.Mutex
	pages map[string]entry
}

func newChecker(web fs.FS, load func(address string) (string, error)) *checker {
	return &checker{web: web, load: load, now: time.Now, pages: map[string]entry{}}
}

func (c *checker) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		http.Error(w, "use POST", http.StatusMethodNotAllowed)
		return
	}
	var in query
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, askLimit))
	if err != nil || json.Unmarshal(body, &in) != nil || len(in.Quotes) == 0 || len(in.Quotes) > quoteLimit {
		http.Error(w, "send JSON with a url and 1 to 50 quotes, 64 KB at most", http.StatusBadRequest)
		return
	}
	if !allowed(c.web, in.URL) {
		http.Error(w, "no lesson lists this url", http.StatusForbidden)
		return
	}
	text, err := c.text(in.URL)
	if err != nil {
		log.Printf("check: %s: %v", in.URL, err)
		http.Error(w, "page not loaded", http.StatusBadGateway)
		return
	}
	out := result{Found: make([]bool, len(in.Quotes))}
	for i, quote := range in.Quotes {
		out.Found[i] = match(text, quote)
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(out)
}

func (c *checker) text(address string) (string, error) {
	c.mu.Lock()
	hit, ok := c.pages[address]
	c.mu.Unlock()
	if ok && c.now().Before(hit.until) {
		return hit.text, nil
	}
	page, err := c.load(address)
	if err != nil {
		return "", err
	}
	text := prepare(page)
	c.mu.Lock()
	c.pages[address] = entry{text: text, until: c.now().Add(keep)}
	c.mu.Unlock()
	return text, nil
}

func allowed(web fs.FS, address string) bool {
	if !strings.HasPrefix(address, "https://") || strings.ContainsAny(address, `"\`) {
		return false
	}
	names, err := fs.Glob(web, "lessons/*.js")
	if err != nil {
		return false
	}
	literal := []byte(`"` + address + `"`)
	for _, name := range names {
		if data, err := fs.ReadFile(web, name); err == nil && bytes.Contains(data, literal) {
			return true
		}
	}
	return false
}

func prepare(page string) string {
	return squeeze(html.UnescapeString(markup.ReplaceAllString(page, "")))
}

func squeeze(text string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsSpace(r) || r == zeroWidth || r == byteOrderMark {
			return -1
		}
		return r
	}, text)
}

func match(text, quote string) bool {
	quote = squeeze(quote)
	return quote != "" && strings.Contains(text, quote)
}

func fetcher(transport http.RoundTripper) func(address string) (string, error) {
	client := &http.Client{
		Transport: transport,
		Timeout:   loadLimit,
		CheckRedirect: func(next *http.Request, via []*http.Request) error {
			if next.URL.Scheme != "https" {
				return errors.New("redirect to an address that is not https")
			}
			if len(via) > redirectLimit {
				return fmt.Errorf("more than %d redirects", redirectLimit)
			}
			return nil
		},
	}
	return func(address string) (string, error) {
		request, err := http.NewRequest(http.MethodGet, address, nil)
		if err != nil {
			return "", err
		}
		request.Header.Set("User-Agent", "Mozilla/5.0")
		response, err := client.Do(request)
		if err != nil {
			return "", err
		}
		defer response.Body.Close()
		if response.StatusCode != http.StatusOK {
			return "", fmt.Errorf("status %d", response.StatusCode)
		}
		body, err := io.ReadAll(io.LimitReader(response.Body, pageLimit+1))
		if err != nil {
			return "", err
		}
		if len(body) > pageLimit {
			return "", fmt.Errorf("page over %d bytes", pageLimit)
		}
		return string(body), nil
	}
}
