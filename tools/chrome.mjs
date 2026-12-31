import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

const { env, platform } = process;
const MAC = ["Google Chrome", "Chromium", "Google Chrome Canary", "Microsoft Edge"].flatMap((name) => ["/Applications", join(env.HOME ?? "", "Applications")].map((folder) => `${folder}/${name}.app/Contents/MacOS/${name}`));
const WINDOWS = [env.ProgramFiles, env["ProgramFiles(x86)"], env.LocalAppData].filter(Boolean).flatMap((folder) => ["Google/Chrome", "Chromium", "Microsoft/Edge"].map((name) => join(folder, name, "Application", name.endsWith("Edge") ? "msedge.exe" : "chrome.exe")));
const LINUX = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"].flatMap((name) => [...(env.PATH ?? "").split(delimiter), "/snap/bin"].map((folder) => join(folder, name)));
const PLACES = { darwin: MAC, win32: WINDOWS }[platform] ?? LINUX;

export function findChrome() {
  const found = env.CHROME ? [env.CHROME].filter(existsSync)[0] : PLACES.find(existsSync);
  if (found) return found;
  throw new Error(`${env.CHROME ? `CHROME names no file: ${env.CHROME}` : "No Chrome or Chromium is here"}. Install one, or set CHROME to the path of its program.`);
}

const listening = (child) =>
  new Promise((done, fail) => {
    let said = "";
    child.once("error", fail);
    child.once("exit", () => fail(new Error(`The browser did not start.\n${said}`)));
    child.stderr.on("data", (part) => {
      said += part;
      const [, url] = said.match(/listening on (ws:\S+)/) ?? [];
      if (url) done(url);
    });
  });

export async function startChrome(...flags) {
  const profile = mkdtempSync(join(tmpdir(), "look-"));
  const root = process.getuid?.() === 0 ? ["--no-sandbox"] : [];
  const child = spawn(findChrome(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--enable-unsafe-swiftshader", ...flags, ...root, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const gone = new Promise((done) => child.once("exit", done));
  const socket = new WebSocket(await listening(child));
  await new Promise((done, fail) => Object.assign(socket, { onopen: done, onerror: fail }));
  const calls = new Map();
  const heard = new Map();
  let last = 0;

  socket.onmessage = ({ data }) => {
    const { id, sessionId, method, params, result, error } = JSON.parse(data);
    if (method) return heard.get(sessionId)?.(method, params);
    const { done, fail } = calls.get(id);
    calls.delete(id);
    if (error) fail(new Error(error.message));
    else done(result);
  };

  const send = (method, params = {}, sessionId) =>
    new Promise((done, fail) => {
      calls.set(++last, { done, fail });
      socket.send(JSON.stringify({ id: last, sessionId, method, params }));
    });

  return {
    async page(hear = () => {}) {
      const { targetId } = await send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      heard.set(sessionId, hear);
      const call = (method, params) => send(method, params, sessionId);
      await Promise.all(["Page", "Runtime", "Log"].map((name) => call(`${name}.enable`)));
      return {
        call,
        async run(expression) {
          const { result, exceptionDetails } = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
          if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
          return result.value;
        },
        close: () => send("Target.closeTarget", { targetId }),
      };
    },
    async close() {
      child.kill();
      await gone;
      child.stderr.destroy();
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}
