// App de desktop: sobe o servidor (API + interface compilada) e abre numa janela própria,
// com o navegador embutido do Electron — não depende do Edge nem de outro navegador.
//
// Atualização automática: ao abrir, recompila a interface se o código mudou desde o último build;
// com o app aberto, observa o projeto — mudança na interface recompila e recarrega a janela,
// mudança no servidor (ou no .env) reinicia o app.
import { app, BrowserWindow, dialog, shell } from "electron";
import { existsSync, readdirSync, statSync, watch } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { register } from "tsx/esm/api";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(root); // o servidor lê .env e dist/ a partir da pasta do projeto

const distIndex = path.join(root, "dist", "index.html");
// O que entra no build da interface (shared/ é usado pelo navegador e pelo servidor).
const WEB_SOURCES = ["src", "shared", "index.html", "vite.config.ts", "package.json"];
// O que roda dentro do processo do app e só é relido reiniciando.
const SERVER_SOURCES = ["server", "shared", ".env", "electron"];

let win = null;
let server = null; // servidor HTTP da API, fechado antes de reiniciar para liberar a porta

if (!app.requestSingleInstanceLock()) {
  app.quit(); // já está aberto: a outra cópia traz a janela para frente
} else {
  app.on("second-instance", () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.whenReady().then(start);
  app.on("window-all-closed", () => app.quit());
}

async function start() {
  if (isStale() && !(await buildWeb()) && !existsSync(distIndex)) {
    dialog.showErrorBox("Nexora", "Não foi possível compilar a interface. Rode \"npm run build\" na pasta do projeto para ver o erro.");
    return app.quit();
  }

  register(); // permite importar o servidor em TypeScript direto, sem etapa de build própria
  ({ server } = await import("../server/index.ts"));

  // A porta é fixa de propósito: os cursos ficam no IndexedDB, que é separado por endereço (incluindo a porta).
  const url = `http://127.0.0.1:${Number(process.env.API_PORT) || 8790}`;
  if (!(await waitForServer(url))) {
    dialog.showErrorBox("Nexora", `O servidor não respondeu em ${url}.`);
    return app.quit();
  }

  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 800,
    minHeight: 600,
    autoHideMenuBar: true,
    icon: path.join(root, "electron", "icon.png"),
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  // Abre maximizada (maximize() também mostra a janela); width/height valem ao restaurar o tamanho.
  win.once("ready-to-show", () => win.maximize());

  // Links externos (ex.: "abrir no YouTube") vão para o navegador padrão, não para dentro do app.
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:\/\//.test(target)) shell.openExternal(target);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, target) => {
    if (!target.startsWith(url)) {
      e.preventDefault();
      if (/^https?:\/\//.test(target)) shell.openExternal(target);
    }
  });

  // Descarta páginas guardadas por versões antigas, que não mandavam revalidar o index.html.
  await win.webContents.session.clearCache();
  await win.loadURL(url);
  watchSources();
}

// --- Atualização automática ---

function newestMtime(p) {
  if (!existsSync(p)) return 0;
  const s = statSync(p);
  if (!s.isDirectory()) return s.mtimeMs;
  return readdirSync(p).reduce((max, name) => Math.max(max, newestMtime(path.join(p, name))), s.mtimeMs);
}

function isStale() {
  if (!existsSync(distIndex)) return true;
  const built = statSync(distIndex).mtimeMs;
  return WEB_SOURCES.some((p) => newestMtime(path.join(root, p)) > built);
}

let building = null;
let buildAgain = false;

// Compila a interface com o Vite (sem a checagem de tipos do "npm run build", para ser rápido).
// Se o código estiver no meio de uma edição e não compilar, o dist/ anterior continua valendo.
async function buildWeb() {
  if (building) {
    buildAgain = true;
    return building;
  }
  building = (async () => {
    let ok = false;
    do {
      buildAgain = false;
      try {
        const { build } = await import("vite");
        await build({ root, logLevel: "warn" });
        ok = true;
      } catch (err) {
        console.error("[nexora] build da interface falhou:", err?.message ?? err);
        ok = false;
      }
    } while (buildAgain);
    return ok;
  })();
  try {
    return await building;
  } finally {
    building = null;
  }
}

function watchSources() {
  let timer = null;
  let restart = false;
  let rebuild = false;

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (restart) {
        // Libera a porta antes de abrir a cópia nova, senão ela não consegue subir o servidor.
        server?.closeAllConnections?.();
        await new Promise((r) => (server ? server.close(() => r()) : r()));
        app.relaunch();
        return app.exit(0);
      }
      if (!rebuild) return;
      rebuild = false;
      if (await buildWeb()) win?.webContents.reloadIgnoringCache();
    }, 400); // editores salvam em várias escritas; espera assentar
  };

  const observe = (rel, onChange) => {
    const p = path.join(root, rel);
    if (!existsSync(p)) return;
    try {
      watch(p, { recursive: statSync(p).isDirectory() }, () => {
        onChange();
        schedule();
      });
    } catch (err) {
      console.error(`[nexora] não deu para observar ${rel}:`, err?.message ?? err);
    }
  };

  for (const rel of SERVER_SOURCES) observe(rel, () => (restart = true));
  for (const rel of WEB_SOURCES) if (!SERVER_SOURCES.includes(rel)) observe(rel, () => (rebuild = true));
}

async function waitForServer(url) {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${url}/api/health`)).ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}
