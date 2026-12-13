import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createGameServer } from "./server.js";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const PORT = Number(process.env.PORT || 4173);

const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean);

const browser = chromeCandidates.find((candidate) => existsSync(candidate));

createGameServer(PORT)
  .then((server) => {
    const url = `http://127.0.0.1:${PORT}`;
    console.log("");
    console.log("  GILDED GRAVE · 鎏金墓穴");
    console.log(`  ${url}`);
    console.log("  Close this window to end the game.");
    console.log("");
    if (browser) {
      const profileDir = join(ROOT, ".tmp", "browser-profile");
      mkdirSync(profileDir, { recursive: true });
      const child = spawn(
        browser,
        [
          `--app=${url}`,
          "--window-size=1440,900",
          "--allow-file-access-from-files",
          "--autoplay-policy=no-user-gesture-required",
          `--user-data-dir=${profileDir}`,
          "--no-first-run",
          "--disable-features=TranslateUI",
        ],
        { detached: false, stdio: "ignore" }
      );
      child.on("exit", () => {
        server.close();
        process.exit(0);
      });
    } else {
      console.log("Chrome/Edge was not found. Open the address above in a browser.");
    }
    process.on("SIGINT", () => {
      server.close();
      process.exit(0);
    });
  })
  .catch((error) => {
    console.error("Failed to start GILDED GRAVE:", error);
    process.exitCode = 1;
  });
