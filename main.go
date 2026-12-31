package main

import (
	"embed"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"runtime/debug"
)

//go:embed all:web
var files embed.FS

func main() {
	addr := flag.String("addr", "127.0.0.1:8585", "address to listen on")
	dev := flag.Bool("dev", false, "serve web/ from disk, so a browser reload shows edits without a rebuild")
	number := flag.Bool("version", false, "print the version and exit")
	flag.Parse()

	if *number {
		fmt.Println(version())
		return
	}

	web, err := fs.Sub(files, "web")
	if err != nil {
		log.Fatal(err)
	}
	if *dev {
		web = os.DirFS("web")
	}
	listener, err := net.Listen("tcp", *addr)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("serving on http://%s", *addr)
	log.Fatal(http.Serve(listener, routes(web)))
}

func version() string {
	info, ok := debug.ReadBuildInfo()
	if !ok {
		return "unknown"
	}
	return info.Main.Version
}

func routes(web fs.FS) http.Handler {
	mime.AddExtensionType(".woff2", "font/woff2")
	mime.AddExtensionType(".svg", "image/svg+xml")
	mime.AddExtensionType(".webmanifest", "application/manifest+json")
	mux := http.NewServeMux()
	mux.Handle("/", &assets{web: web})
	mux.Handle("/check", newChecker(web, fetcher(nil)))
	return mux
}
