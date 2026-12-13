import { app, BrowserWindow, Menu, screen, shell } from "electron";
import { join } from "node:path";
import { createGameServer } from "../server.js";

const WINDOW_BACKGROUND = "#07100f";
let gameServer = null;
let mainWindow = null;

app.setName("GILDED GRAVE");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

const hasLock = app.requestSingleInstanceLock();
if (!hasLock) {
  app.quit();
}

function windowSize() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  return {
    width: Math.min(1440, Math.max(1180, Math.round(width * 0.94))),
    height: Math.min(900, Math.max(700, Math.round(height * 0.94))),
  };
}

function isLocalUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  } catch {
    return false;
  }
}

async function createWindow() {
  gameServer = await createGameServer(0);
  const port = gameServer.address().port;
  const size = windowSize();

  mainWindow = new BrowserWindow({
    ...size,
    minWidth: 1180,
    minHeight: 700,
    useContentSize: true,
    show: false,
    center: true,
    backgroundColor: WINDOW_BACKGROUND,
    title: "GILDED GRAVE · 鎏金墓穴",
    icon: join(app.getAppPath(), "build", "icon.png"),
    autoHideMenuBar: true,
    fullscreenable: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
      backgroundThrottling: false,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isLocalUrl(url)) event.preventDefault();
  });

  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11" || (input.alt && input.key === "Enter")) {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    if (process.argv.includes("--fullscreen")) mainWindow.setFullScreen(true);
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
}

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady()
  .then(createWindow)
  .catch((error) => {
    console.error("GILDED GRAVE failed to start:", error);
    app.quit();
  });

app.on("window-all-closed", () => {
  gameServer?.close();
  gameServer = null;
  app.quit();
});

app.on("before-quit", () => {
  gameServer?.close();
  gameServer = null;
});
