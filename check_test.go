package main

import (
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"testing/fstest"
	"time"
)

func TestMatch(t *testing.T) {
	cases := []struct {
		name  string
		page  string
		quote string
		want  bool
	}{
		{"plain text", "<p>The load balancer sends a health check.</p>", "The load balancer sends a health check.", true},
		{"part of a sentence", "<p>The load balancer sends a health check.</p>", "sends a health check", true},
		{"crosses inline tags", `<p>routes requests <em>evenly</em> across <a href="/targets">healthy <code>targets</code></a>, in order.</p>`, "routes requests evenly across healthy targets, in order.", true},
		{"crosses block tags", "<li>first item</li>\n<li>second item</li>", "first item second item", true},
		{"tag with a line break inside", "<p>one <a\n  href=\"/two\"\n  class=\"link\">two</a> three</p>", "one two three", true},
		{"line wraps in the source", "<p>If there is insufficient\n      capacity to handle\r\n\tall the requests</p>", "If there is insufficient capacity to handle all the requests", true},
		{"line wraps in the quote", "<p>one two three</p>", "one\ntwo\tthree", true},
		{"rsquo entity", "<p>we still wouldn&rsquo;t employ a strategy</p>", "we still wouldn’t employ a strategy", true},
		{"numeric entity", "<p>from the user&#8217;s perspective</p>", "from the user’s perspective", true},
		{"nbsp entity", "<p>waits up to 300&nbsp;seconds by default</p>", "waits up to 300 seconds by default", true},
		{"no-break space in the quote", "<p>waits up to 300 seconds</p>", "waits up to\u00a0300 seconds", true},
		{"zero width characters", "<p>health\u200bcheck\ufeff path</p>", "healthcheck path", true},
		{"zero width characters in the quote", "<p>health check path</p>", "health\u200b check\ufeff path", true},
		{"escaped tag is page text", "<p>use &lt;b&gt; for bold</p>", "use <b> for bold", true},
		{"escaped script tag is page text", "<p>&lt;script&gt; loads code &lt;/script&gt;</p>", "<script> loads code </script>", true},
		{"less-than sign in text", "<p>when a < b the check fails</p><p>next</p>", "when a < b the check fails", true},
		{"text inside script", `<p>before</p><script>var note = "words in a script";</script><p>after</p>`, "words in a script", false},
		{"text inside script with attributes", "<script type=\"application/ld+json\">\n{\"name\": \"words in a script\"}\n</script>", "words in a script", false},
		{"text inside upper case script", "<SCRIPT>words in a script</SCRIPT >", "words in a script", false},
		{"text inside script with no end", "<p>before</p><script>words in a script", "words in a script", false},
		{"tag inside script", `<script>document.write("<p>words in a script</p>");</script>`, "words in a script", false},
		{"text around script", "<p>before <script>var x = 1;</script>after</p>", "before after", true},
		{"text inside style", "<style>.quote::after { content: \"words in a style\"; }</style>", "words in a style", false},
		{"text inside noscript", "<noscript><p>words in a noscript</p></noscript>", "words in a noscript", false},
		{"text inside a comment", "<p>one</p><!-- words in a comment --><p>two</p>", "words in a comment", false},
		{"comment with a tag inside", "<p>one <!-- <b>hidden</b> --> two</p>", "one two", true},
		{"script inside a comment", "<p>one</p><!-- <script> --><p>two</p><!-- </script> -->", "two", true},
		{"attribute text", `<a href="https://example.com/target" title="words in a title">link</a>`, "words in a title", false},
		{"crosses a tag with a greater-than sign in a value", `<p>one <a title="x > y">word</a></p>`, "one word", true},
		{"attribute text after a greater-than sign", `<a title="see > words in a title">link</a>`, "words in a title", false},
		{"script tag in a value, text of the element", `<a data-x="<script>">visible text</a><p>more</p><script>1</script>`, "visible text", true},
		{"script tag in a value, text after the element", `<a data-x="<script>">visible text</a><p>more</p><script>1</script>`, "more", true},
		{"arrow in a value", `<p>Go to the <a href="/next" title="Next ->">next page</a> now.</p>`, "Go to the next page now.", true},
		{"comment start in a value", `<p>one <a data-x="<!--">two</a> three</p><p>four</p>`, "one two three", true},
		{"greater-than sign in a value with single quotation marks", `<p>one <a title='a > b'>two</a> three</p>`, "one two three", true},
		{"quotation mark that starts no value", `<img alt="5" tall"><p>text text</p><a href="x" title="a > b">`, "text text", true},
		{"not on the page", "<p>The load balancer sends a health check.</p>", "The load balancer drops every request.", false},
		{"other letter case", "<p>The load balancer sends a health check.</p>", "the load balancer sends a health check.", false},
		{"empty quote", "<p>text</p>", "", false},
		{"white space quote", "<p>text</p>", " \u00a0\n\t\u200b\ufeff", false},
		{"empty page", "", "text", false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := match(prepare(c.page), c.quote); got != c.want {
				t.Errorf("match(prepare(%q), %q) = %v, want %v", c.page, c.quote, got, c.want)
			}
		})
	}
}

func TestPrepare(t *testing.T) {
	cases := []struct {
		name string
		page string
		want string
	}{
		{"tags and white space", "<!doctype html>\n<html>\n <body>\n  <h1>Health checks</h1>\n  <p>One&nbsp;two</p>\n </body>\n</html>\n", "HealthchecksOnetwo"},
		{"hidden elements", "a<script>b</script>c<style>d</style>e<noscript>f</noscript>g<!--h-->i", "acegi"},
		{"entities", "&amp;&lt;&gt;&quot;&rsquo;&mdash;", "&<>\"’—"},
		{"processing instruction", "<?xml version=\"1.0\"?><p>x</p>", "x"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := prepare(c.page); got != c.want {
				t.Errorf("prepare(%q) = %q, want %q", c.page, got, c.want)
			}
		})
	}
}

func TestAllowed(t *testing.T) {
	web := fstest.MapFS{
		"app.js":            {Data: []byte(`const DOCS = "https://app.example/docs";`)},
		"lessons/index.js":  {Data: []byte(`import one from "./one.js";`)},
		"lessons/one.js":    {Data: []byte(`export default { sources: [{ title: "One", url: "https://one.example/docs/page.html" }, { title: "Plain", url: "http://plain.example/page" }] };`)},
		"lessons/two.js":    {Data: []byte(`export default { sources: ["https://two.example/a", "https://two.example/b"] };`)},
		"lessons/notes.txt": {Data: []byte(`"https://notes.example/page"`)},
		"lessons/old/x.js":  {Data: []byte(`"https://old.example/page"`)},
	}
	cases := []struct {
		name    string
		address string
		want    bool
	}{
		{"listed", "https://one.example/docs/page.html", true},
		{"listed in another lesson", "https://two.example/b", true},
		{"not listed", "https://other.example/docs/page.html", false},
		{"http", "http://plain.example/page", false},
		{"listed with another scheme", "http://one.example/docs/page.html", false},
		{"prefix of a listed URL", "https://one.example/docs/", false},
		{"host of a listed URL", "https://one.example", false},
		{"listed URL with more text", "https://one.example/docs/page.html?x=1", false},
		{"end of a listed URL", "one.example/docs/page.html", false},
		{"quotation mark inside", `https://two.example/a", "https://two.example/b`, false},
		{"quotation mark at the end", `https://two.example/a"`, false},
		{"backslash inside", `https://two.example/a\`, false},
		{"scheme only", "https://", false},
		{"empty", "", false},
		{"listed outside the lessons", "https://app.example/docs", false},
		{"listed in a file that is not a lesson", "https://notes.example/page", false},
		{"listed below the lessons folder", "https://old.example/page", false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := allowed(web, c.address); got != c.want {
				t.Errorf("allowed(%q) = %v, want %v", c.address, got, c.want)
			}
		})
	}
}

func TestAllowedReadsLessonsAtEachCall(t *testing.T) {
	web := fstest.MapFS{"lessons/one.js": {Data: []byte(`"https://one.example/page"`)}}
	if allowed(web, "https://new.example/page") {
		t.Fatal("a URL that no lesson lists is allowed")
	}
	web["lessons/new.js"] = &fstest.MapFile{Data: []byte(`"https://new.example/page"`)}
	if !allowed(web, "https://new.example/page") {
		t.Fatal("a URL in a new lesson is not allowed")
	}
}

func TestEmbeddedLessons(t *testing.T) {
	web, err := fs.Sub(files, "web")
	if err != nil {
		t.Fatal(err)
	}
	names, err := fs.Glob(web, "lessons/*.js")
	if err != nil {
		t.Fatal(err)
	}
	literal := regexp.MustCompile(`"(https://[^"\\]+)"`)
	count := 0
	for _, name := range names {
		data, err := fs.ReadFile(web, name)
		if err != nil {
			t.Fatal(err)
		}
		for _, hit := range literal.FindAllSubmatch(data, -1) {
			count++
			if address := string(hit[1]); !allowed(web, address) {
				t.Errorf("allowed(%q) = false for a URL in %s", address, name)
			}
		}
	}
	if count == 0 {
		t.Fatal("the embedded lessons list no https URL")
	}
}

const testPage = `<!doctype html>
<html>
<head>
<title>Routing</title>
<script>var hidden = "words in a script";</script>
</head>
<body>
<p>The <b>round robin</b> routing algorithm routes requests&nbsp;evenly
   across healthy targets.</p>
</body>
</html>`

var testLessons = fstest.MapFS{
	"lessons/one.js": {Data: []byte(`export default { sources: [{ url: "https://one.example/page" }, { url: "https://down.example/page" }, { url: "http://plain.example/page" }] };`)},
}

type loads struct {
	count atomic.Int64
	fail  atomic.Bool
}

func (l *loads) load(address string) (string, error) {
	l.count.Add(1)
	if l.fail.Load() || address == "https://down.example/page" {
		return "", errors.New("no connection")
	}
	return testPage, nil
}

func post(c *checker, body string) *httptest.ResponseRecorder {
	recorder := httptest.NewRecorder()
	c.ServeHTTP(recorder, httptest.NewRequest(http.MethodPost, "/check", strings.NewReader(body)))
	return recorder
}

func ask(address string, quotes ...string) string {
	list := make([]string, len(quotes))
	for i, quote := range quotes {
		list[i] = fmt.Sprintf("%q", quote)
	}
	return fmt.Sprintf(`{"url":%q,"quotes":[%s]}`, address, strings.Join(list, ","))
}

func TestHandler(t *testing.T) {
	const listed = "https://one.example/page"
	many := func(n int) []string {
		quotes := make([]string, n)
		for i := range quotes {
			quotes[i] = "round robin"
		}
		return quotes
	}
	cases := []struct {
		name   string
		method string
		body   string
		status int
		reply  string
		loads  int64
	}{
		{"get", http.MethodGet, "", http.StatusMethodNotAllowed, "", 0},
		{"head", http.MethodHead, "", http.StatusMethodNotAllowed, "", 0},
		{"put", http.MethodPut, ask(listed, "round robin"), http.StatusMethodNotAllowed, "", 0},
		{"delete", http.MethodDelete, "", http.StatusMethodNotAllowed, "", 0},
		{"empty body", http.MethodPost, "", http.StatusBadRequest, "", 0},
		{"not JSON", http.MethodPost, `{"url":`, http.StatusBadRequest, "", 0},
		{"text after the JSON value", http.MethodPost, ask(listed, "round robin") + " x", http.StatusBadRequest, "", 0},
		{"JSON of another shape", http.MethodPost, `["round robin"]`, http.StatusBadRequest, "", 0},
		{"URL that is not a string", http.MethodPost, `{"url":1,"quotes":["round robin"]}`, http.StatusBadRequest, "", 0},
		{"quote that is not a string", http.MethodPost, `{"url":"` + listed + `","quotes":[1]}`, http.StatusBadRequest, "", 0},
		{"over 64 KB", http.MethodPost, ask(listed, strings.Repeat("a", 64<<10)), http.StatusBadRequest, "", 0},
		{"60 KB", http.MethodPost, ask(listed, strings.Repeat("a", 60<<10)), http.StatusOK, `{"found":[false]}`, 1},
		{"no quotes field", http.MethodPost, `{"url":"` + listed + `"}`, http.StatusBadRequest, "", 0},
		{"null", http.MethodPost, "null", http.StatusBadRequest, "", 0},
		{"empty quotes", http.MethodPost, ask(listed), http.StatusBadRequest, "", 0},
		{"51 quotes", http.MethodPost, ask(listed, many(51)...), http.StatusBadRequest, "", 0},
		{"URL not listed", http.MethodPost, ask("https://other.example/page", "round robin"), http.StatusForbidden, "", 0},
		{"http URL", http.MethodPost, ask("http://plain.example/page", "round robin"), http.StatusForbidden, "", 0},
		{"prefix of a listed URL", http.MethodPost, ask("https://one.example/", "round robin"), http.StatusForbidden, "", 0},
		{"no URL", http.MethodPost, `{"quotes":["round robin"]}`, http.StatusForbidden, "", 0},
		{"page that does not load", http.MethodPost, ask("https://down.example/page", "round robin"), http.StatusBadGateway, "", 1},
		{"found values", http.MethodPost, ask(listed, "The round robin routing algorithm routes requests evenly across healthy targets.", "The least outstanding requests algorithm", "words in a script", "", "Routing"), http.StatusOK, `{"found":[true,false,false,false,true]}`, 1},
		{"one quote", http.MethodPost, ask(listed, "not on the page"), http.StatusOK, `{"found":[false]}`, 1},
		{"50 quotes", http.MethodPost, ask(listed, many(50)...), http.StatusOK, `{"found":[` + strings.TrimSuffix(strings.Repeat("true,", 50), ",") + `]}`, 1},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			pages := &loads{}
			recorder := httptest.NewRecorder()
			newChecker(testLessons, pages.load).ServeHTTP(recorder, httptest.NewRequest(c.method, "/check", strings.NewReader(c.body)))
			if recorder.Code != c.status {
				t.Fatalf("status = %d, want %d (body %q)", recorder.Code, c.status, recorder.Body.String())
			}
			if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
				t.Errorf("Cache-Control = %q, want %q", got, "no-store")
			}
			if got := pages.count.Load(); got != c.loads {
				t.Errorf("page loads = %d, want %d", got, c.loads)
			}
			if c.status != http.StatusOK {
				return
			}
			if got := recorder.Header().Get("Content-Type"); got != "application/json" {
				t.Errorf("Content-Type = %q, want %q", got, "application/json")
			}
			if got := strings.TrimSpace(recorder.Body.String()); got != c.reply {
				t.Errorf("body = %s, want %s", got, c.reply)
			}
		})
	}
}

func TestHandlerHidesLoadError(t *testing.T) {
	load := func(string) (string, error) {
		return "", errors.New(`Get "https://down.example/page": proxyconnect tcp: dial tcp 127.0.0.1:9: connect: connection refused`)
	}
	recorder := post(newChecker(testLessons, load), ask("https://down.example/page", "round robin"))
	if recorder.Code != http.StatusBadGateway {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusBadGateway)
	}
	if got := strings.TrimSpace(recorder.Body.String()); got != "page not loaded" {
		t.Errorf("body = %q, want %q", got, "page not loaded")
	}
}

func TestHandlerCache(t *testing.T) {
	const listed = "https://one.example/page"
	clock := time.Date(2026, 11, 27, 12, 0, 0, 0, time.UTC)
	pages := &loads{}
	c := newChecker(testLessons, pages.load)
	c.now = func() time.Time { return clock }
	steps := []struct {
		name   string
		wait   time.Duration
		fail   bool
		body   string
		status int
		loads  int64
	}{
		{"failed load", 0, true, ask(listed, "round robin"), http.StatusBadGateway, 1},
		{"load after a failed load", 0, false, ask(listed, "round robin"), http.StatusOK, 2},
		{"second request", 0, false, ask(listed, "healthy targets"), http.StatusOK, 2},
		{"request after 9 minutes", 9 * time.Minute, false, ask(listed, "round robin"), http.StatusOK, 2},
		{"cached page with a loader that fails", 0, true, ask(listed, "round robin"), http.StatusOK, 2},
		{"request after 10 minutes", time.Minute, false, ask(listed, "round robin"), http.StatusOK, 3},
		{"request after the second load", 9 * time.Minute, false, ask(listed, "round robin"), http.StatusOK, 3},
		{"URL that is not allowed", 0, false, ask("https://other.example/page", "round robin"), http.StatusForbidden, 3},
	}
	for _, step := range steps {
		clock = clock.Add(step.wait)
		pages.fail.Store(step.fail)
		if got := post(c, step.body).Code; got != step.status {
			t.Fatalf("%s: status = %d, want %d", step.name, got, step.status)
		}
		if got := pages.count.Load(); got != step.loads {
			t.Fatalf("%s: page loads = %d, want %d", step.name, got, step.loads)
		}
	}
}

func TestHandlerFromManyRequests(t *testing.T) {
	pages := &loads{}
	c := newChecker(testLessons, pages.load)
	var group sync.WaitGroup
	for range 32 {
		group.Go(func() {
			if got := strings.TrimSpace(post(c, ask("https://one.example/page", "round robin", "not on the page")).Body.String()); got != `{"found":[true,false]}` {
				t.Errorf("body = %s", got)
			}
			if got := post(c, ask("https://down.example/page", "round robin")).Code; got != http.StatusBadGateway {
				t.Errorf("status = %d, want %d", got, http.StatusBadGateway)
			}
		})
	}
	group.Wait()
	if got := pages.count.Load(); got < 33 || got > 64 {
		t.Errorf("page loads = %d, want 33 to 64", got)
	}
}

type trip func(*http.Request) (*http.Response, error)

func (f trip) RoundTrip(request *http.Request) (*http.Response, error) {
	return f(request)
}

func answer(request *http.Request, status int, location string, body string) *http.Response {
	header := http.Header{}
	if location != "" {
		header.Set("Location", location)
	}
	return &http.Response{StatusCode: status, Header: header, Body: io.NopCloser(strings.NewReader(body)), Request: request}
}

func TestFetcher(t *testing.T) {
	chain := func(n int) trip {
		return func(request *http.Request) (*http.Response, error) {
			var at int
			fmt.Sscanf(request.URL.Path, "/%d", &at)
			if at < n {
				return answer(request, http.StatusFound, fmt.Sprintf("https://one.example/%d", at+1), ""), nil
			}
			return answer(request, http.StatusOK, "", "end of the chain"), nil
		}
	}
	fixed := func(status int, location string, body string) trip {
		return func(request *http.Request) (*http.Response, error) {
			if request.URL.Path == "/moved" {
				return answer(request, http.StatusOK, "", "moved page"), nil
			}
			return answer(request, status, location, body), nil
		}
	}
	cases := []struct {
		name string
		trip trip
		want string
		fail bool
	}{
		{"status 200", fixed(http.StatusOK, "", "<p>page</p>"), "<p>page</p>", false},
		{"status 404", fixed(http.StatusNotFound, "", "<p>not found</p>"), "", true},
		{"status 500", fixed(http.StatusInternalServerError, "", "<p>error</p>"), "", true},
		{"status 204", fixed(http.StatusNoContent, "", ""), "", true},
		{"redirect to https", fixed(http.StatusMovedPermanently, "https://two.example/moved", ""), "moved page", false},
		{"redirect to a relative address", fixed(http.StatusFound, "/moved", ""), "moved page", false},
		{"redirect to http", fixed(http.StatusMovedPermanently, "http://two.example/moved", ""), "", true},
		{"5 redirects", chain(5), "end of the chain", false},
		{"6 redirects", chain(6), "", true},
		{"body of 8 MB", fixed(http.StatusOK, "", strings.Repeat("a", 8<<20)), strings.Repeat("a", 8<<20), false},
		{"body over 8 MB", fixed(http.StatusOK, "", strings.Repeat("a", 8<<20+1)), "", true},
		{"no connection", func(*http.Request) (*http.Response, error) { return nil, errors.New("no connection") }, "", true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got, err := fetcher(c.trip)("https://one.example/0")
			if (err != nil) != c.fail {
				t.Fatalf("error = %v, want an error: %v", err, c.fail)
			}
			if got != c.want {
				t.Errorf("page has %d bytes, want %d", len(got), len(c.want))
			}
		})
	}
}

func TestFetcherRequest(t *testing.T) {
	var seen []*http.Request
	load := fetcher(trip(func(request *http.Request) (*http.Response, error) {
		seen = append(seen, request)
		if request.URL.Path == "/first" {
			return answer(request, http.StatusFound, "https://two.example/second", ""), nil
		}
		return answer(request, http.StatusOK, "", "page"), nil
	}))
	start := time.Now()
	if _, err := load("https://one.example/first"); err != nil {
		t.Fatal(err)
	}
	if len(seen) != 2 {
		t.Fatalf("requests = %d, want 2", len(seen))
	}
	for _, request := range seen {
		if request.Method != http.MethodGet {
			t.Errorf("method = %s, want GET", request.Method)
		}
		if got := request.Header.Get("User-Agent"); got != "Mozilla/5.0" {
			t.Errorf("User-Agent = %q, want %q", got, "Mozilla/5.0")
		}
		for name := range request.Header {
			if name != "User-Agent" && name != "Referer" {
				t.Errorf("request to %s has the header %s", request.URL, name)
			}
		}
		deadline, ok := request.Context().Deadline()
		if left := deadline.Sub(start); !ok || left < 19*time.Second || left > 21*time.Second {
			t.Errorf("request to %s has the deadline %v after the start (set: %v), want 20 s for the whole load", request.URL, left, ok)
		}
	}
}
