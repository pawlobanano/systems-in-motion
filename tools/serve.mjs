import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

export const TIPS = "push line turn look menu panel pause pull glimpse onward install";

export const closers = [];

export async function close() {
  while (closers.length) await closers.pop()();
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, () => close().finally(() => process.exit(1)));

const freePort = () =>
  new Promise((done) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });

export async function serve() {
  const folder = mkdtempSync(join(tmpdir(), "look-"));
  const program = join(folder, process.platform === "win32" ? "site.exe" : "site");
  try {
    execFileSync("go", ["build", "-o", program, "."], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
  } catch (error) {
    rmSync(folder, { recursive: true, force: true });
    throw error.code === "ENOENT" ? new Error("Go is not here. Install it from https://go.dev/dl/.") : error;
  }
  const address = `127.0.0.1:${await freePort()}`;
  const child = spawn(program, ["-dev", "-addr", address], { cwd: ROOT, stdio: "ignore" });
  const gone = new Promise((done) => child.once("exit", done));
  const close = async () => {
    child.kill();
    await gone;
    rmSync(folder, { recursive: true, force: true });
  };
  const site = `http://${address}/`;
  while (!(await fetch(site).catch(() => sleep(50)))) if (child.exitCode !== null) throw new Error("The server did not start.");
  return { site, close };
}
