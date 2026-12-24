# PART 1: paste this as your first message

You are a senior Electron engineer. Build **aiotube**, a Windows 10/11 (x64) desktop web browser.

## How this project is built (read first)
- This is a **desktop Electron app**, not a web app. Your preview cannot run it, and that is expected. Do not replace it with a web app, an iframe browser, or an Android app.
- You only write source files. The `.exe` is produced by a **GitHub Actions** workflow that you also write, after I export the project to GitHub.
- If your platform needs a running preview, add a tiny separate `preview/` page that only says "Desktop app: build with GitHub Actions". `npm run dev` serves that page; `npm run dev:desktop` runs Electron.
- No Gemini API, no API keys, no backend server, no telemetry.
- Purpose: a personal open-source browser with encrypted DNS and censorship resistance, plus ad blocking. It reuses MIT-licensed open-source work with proper attribution.

## Working rules
- Deliver in 5 stages. Do **only Stage 1 now**, then stop and wait for me to say "continue".
- Write complete files. No placeholders, no TODOs, no "rest of code unchanged".
- Do not invent APIs. If you are unsure about a library API, say so in your reply.
- If a requirement cannot be met, say which one and why, and still build everything else.

## Stack
TypeScript 6.0.x, React 19, electron-vite 5.x, vite 7.x, a compatible @vitejs/plugin-react, Electron 45.x (latest patch), electron-builder 26.x, @ghostery/adblocker-electron 2.20.x, electron-updater 6.8.x.

## Structure
```
src/main/       app lifecycle, tabs, ipc, engine, blocker, youtube, vault, security, settings
src/preload/    chrome.ts (UI), web.ts (web pages)
src/renderer/   React browser UI and internal pages
resources/      icon
.github/workflows/build-windows.yml
THIRD_PARTY_NOTICES.md, README.md
```

## Browser (Stage 1)
- Home page is **https://www.youtube.com**: used on startup, for new tabs and for the Home button.
- Tabs (new, close, switch, restore closed), back, forward, reload, stop, address bar (URL or Google search), bookmarks, history, downloads with progress, zoom, find in page, fullscreen video, context menu, usual keyboard shortcuts.
- UI is React in the BrowserWindow. Each web page is a `WebContentsView` (not `<webview>`, not BrowserView).
- A WebContentsView draws **above** the React DOM. Never place menus or panels over it: resize or hide the view, or open settings/history/passwords as internal tabs.
- All web tabs use one persistent session, `persist:aiotube`, so logins survive restarts.
- `window.open` and `target=_blank`: open inside aiotube and keep `window.opener` working for sign-in popups (use the `createWindow` option of `setWindowOpenHandler`).
- User agent: keep Electron's own user agent and remove only the `aiotube/x.y.z` token. Do not fake Chrome or Firefox. If Google refuses a sign-in, do not try to bypass it; document it in the README.
- Single instance. Register as able to open http/https links.

## Security baseline (from Stage 1 on)
- Web pages: `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`.
- Internal pages load only from the app bundle with a strict Content-Security-Policy. Web pages can never navigate to them or reach their IPC.
- Every IPC handler validates `event.senderFrame` and its arguments. Never trust an origin sent by a renderer.
- Permissions (camera, microphone, location, notifications, clipboard read) are denied until the user allows them per site. Fullscreen is allowed.
- Never ignore certificate errors.
- Block `file:` and custom schemes coming from web content; ask before opening an external app.
- Electron fuses in the build: RunAsNode off, NodeOptions off, inspect arguments off, cookie encryption on, ASAR integrity on, only load app from ASAR.

## Network module "AIO Net" (Stage 2)
A local engine, shipped as `bin/aio-net.exe` through `extraResources`. The CI workflow compiles it; do not write or modify its C code.
- Start: `aio-net.exe --listen 127.0.0.1 --port <free port from 17890> --auto --doh`, using `spawn` with `windowsHide: true` and piped stdio.
- stdout is one JSON object per line. `{"type":"ready","port":N}` means it is listening. Other types: `stats`, `bypass`, `blocked`, `cut`, `error`, `stopped`. Ignore unknown types.
- stdin commands: `STATS`, `STOP`. The engine exits when stdin closes.
- After `ready`, call `session.setProxy({ proxyRules: 'socks5://127.0.0.1:N', proxyBypassRules: '<local>' })`, await it, then `closeAllConnections()`. Only then load the first page. Apply it to the browser session only; never change Windows proxy settings. Never require admin rights.
- Before app ready: `app.commandLine.appendSwitch('disable-quic')`.
- WebRTC IP policy: `default_public_interface_only`.
- On by default. A toggle in toolbar and settings turns it off (direct connection).
- If the engine fails or exits, show a clear banner with "Restart" and "Continue without AIO Net". Never fall back silently.
- Tell the user in Settings: "AIO Net does not hide your IP address. It is not a VPN."

## Ad blocking module "AIO Clean" (Stage 2)
On by default, with a global toggle and a per-site exception list, both applied without restarting.
**Engine (all sites, including YouTube):** @ghostery/adblocker-electron, created with `ElectronBlocker.fromPrebuiltAdsAndTracking(...)`. This preset includes the uBlock Origin filters and scriptlet resources. Do **not** build it from EasyList and EasyPrivacy alone: that produces no YouTube scriptlets.
- Pass `(url) => ses.fetch(url)` as the fetch function (`ses` = `persist:aiotube`) so list downloads go through AIO Net. Cache on disk, rebuild weekly, keep the old cache if a download fails.
- The library registers its own `onBeforeRequest` and `onHeadersReceived` listeners, and Electron allows only one per event, so never register a second one.
- Per-site exceptions: before `enableBlockingInSession`, wrap the instance properties `blocker.onBeforeRequest` and `blocker.onInjectCosmeticFilters` so that they pass through for excepted top-level sites.
- Timing: the library injects scriptlets with `executeJavaScript` after an IPC round trip, which can be later than YouTube's own scripts. On `youtube.com`, make the scriptlets run before any page script (for example with `webContents.debugger` and `Page.addScriptToEvaluateOnNewDocument`), then check that they are not applied twice.
- Show in Settings how many requests were blocked and how many scriptlets were injected on the current page, so it can be verified by hand.
- Acceptance test: a pre-roll must not play on a video opened directly by URL or on a video clicked from the home page.

**YouTube fallback** (your own code, in the web preload, only on `*.youtube.com`, for ads that get past the engine):
- Read the setting from the main process and react to changes live.
- Detect `.ad-showing` on the player with a MutationObserver.
- When an ad starts, remember `muted` and `playbackRate`, mute, click a visible skip button, otherwise seek to the end if the duration is finite.
- When the ad ends, restore both values.
- Hide promoted and ad slot elements with CSS.
- Never open Google Ad Center, never click "Block ad", never change the volume level, never load remote code.

## Accounts and passwords (Stage 3)
- Keep cookies and site storage between restarts.
- Detect login form submission and offer "Save password?" in the browser UI (never inside the page). Support "Never for this site".
- Encrypt passwords with Electron `safeStorage`. If encryption is unavailable, do not save. Never write plain text or log credentials.
- Autofill only in the top frame, only over HTTPS, only on the exact same origin.
- Password manager page: search, reveal, copy (clear clipboard after 30 s), edit, delete.
- "Clear browsing data" page: history, cookies, cache, passwords, each separately.

## Dangerous site warning (Stage 3)
Build a second blocker from uBlock's badware list (`https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/badware.txt`). Download it with `ses.fetch`. Check top-level navigations and redirects in `will-navigate`, `will-redirect` and before `loadURL`, and show a warning page. Say in Settings that this is basic protection, not Google Safe Browsing.

## Branding
The user interface shows only "aiotube", "AIO Net" and "AIO Clean". Upstream project names appear only in the licences page, `THIRD_PARTY_NOTICES.md` and the build workflow. Include the full MIT notices of Shroudly (github.com/umutxyp/Shroudly) and Youtube-AdBlocker (github.com/kananinirav/Youtube-AdBlocker), and the notices of the other dependencies.

## Build and release (workflow in Stage 1, polish in Stage 4)
`.github/workflows/build-windows.yml`, on `windows-latest`, triggered manually and by `v*` tags:
1. actions/checkout@v6, actions/setup-node@v6 (Node 24), actions/setup-python@v6.
2. Build the engine (PowerShell, expand the file list yourself):
```
git clone https://github.com/umutxyp/Shroudly engine-src
git -C engine-src checkout 668c67be14cd76baafbf055f8d9bdefb70ac081f
pip install ziglang==0.17.1
New-Item -ItemType Directory -Force bin
$src = (Get-ChildItem engine-src/core/src/*.c).FullName
python -m ziglang cc -target x86_64-windows-gnu -std=c11 -O2 -o bin/aio-net.exe $src -lws2_32 -liphlpapi
```
Fail the job if `bin/aio-net.exe` is missing. Copy the upstream LICENSE into the app's notices.
3. `npm install`, type check, tests, build, `electron-builder --win nsis --x64 --publish never`.
4. Upload `aiotube-Setup-<version>.exe` and its SHA-256 with actions/upload-artifact@v6.

## Windows trust requirements
- Per-user NSIS installer, no elevation, no drivers, no services, no autostart.
- No packers, no code obfuscation, no downloading of executables at runtime (the signed updater of Stage 4 is the only exception).
- Fill in product name, publisher, version, description and icon.
- Leave a clearly marked, disabled code-signing step in the workflow with README instructions. Do not assume a `.pfx` file exists. Never commit secrets.

## Stage plan
1. Project, browser, security baseline, working CI that produces an installable exe (engine already compiled and bundled).
2. AIO Net and AIO Clean with their settings.
3. Accounts, password manager, clear data, dangerous site warning.
4. Licences page, English and Persian UI (Persian right-to-left), auto-update from GitHub Releases, unit tests, README.
5. Chrome extension support (full spec comes later). Keep tab management in one module so tabs can be registered with an extension host.

End each stage with: the files created, how to test it by hand, and what is not done yet.

Start Stage 1 now.

---

# PART 2: send these one at a time, after each stage builds and works

**Stage 2**
> Continue with Stage 2 (AIO Net and AIO Clean). This overrides any earlier AIO Clean wording: create the engine with `ElectronBlocker.fromPrebuiltAdsAndTracking` (not EasyList and EasyPrivacy alone), download through `session.fetch` of `persist:aiotube`, make YouTube scriptlets run before page scripts, implement per-site exceptions by wrapping `blocker.onBeforeRequest` and `blocker.onInjectCosmeticFilters` before enabling, and show blocked-request and scriptlet counts in Settings. Do not remove or rewrite working Stage 1 features. Give complete contents for every changed file.

**Stage 3**
> Continue with Stage 3 (accounts, passwords, clear data, dangerous site warning) exactly as specified. Keep earlier features working.

**Stage 4**
> Continue with Stage 4 (licences page, English and Persian UI, auto-update, tests, README). Then check the whole project against my first message and list every requirement that is missing or partial.

**When something fails**
> The GitHub Actions build (or the app) failed. Here is the exact log: [paste log]. Find the root cause, fix only what is needed, and give complete contents of the changed files. Do not drop features to make it pass.

**Stage 5 (Chrome extensions)**
> Implement Stage 5, Chrome extension support, without breaking Stages 1 to 4.
> - Use `electron-chrome-extensions` 4.10.0 and `electron-chrome-web-store` 0.13.0 on the `persist:aiotube` session. Package their preload scripts correctly and check their type definitions; do not invent APIs.
> - Register every tab with `addTab`, `selectTab` and `removeTab`, and implement `createTab`, `removeTab`, `createWindow` and `requestPermissions`.
> - Show extension toolbar buttons and popups with `<browser-action-list>` and `handleCRXProtocol`; add extension context menu items.
> - **Main requirement:** the user opens https://chromewebstore.google.com inside aiotube, clicks the store's own install button ("Add to Chrome", which the library may rebrand to the app name), confirms, and the extension is installed, shown in the toolbar and still there after restart. Use `installChromeWebStore`. Add a toolbar menu item "Get extensions" that opens the store.
> - For `chromewebstore.google.com` only, remove the `Electron/x` and `aiotube/x` tokens from the user agent (request header through `onBeforeSendHeaders`, and the page), so the store enables its button. This is the one exception to the user agent rule; every other site, including Google sign-in, stays unchanged.
> - Fallback: also install from a pasted store link or extension ID through `installExtension`.
> - Before **every** install path, show a native confirmation listing the extension's name and permissions, warning that it may read page content, including passwords. Default is Cancel. No extension is preinstalled.
> - Extensions page: list, enable or disable, remove, check for updates. Persist the disabled state.
> - Extensions cannot control proxy settings or internal aiotube pages, and get no access to the password vault.
> - The app owns `session.webRequest` (AIO Clean), so extensions relying on `chrome.webRequest` will not work. State this and other unsupported APIs on the Extensions page.
> - Acceptance test: install Dark Reader by clicking the button on its Chrome Web Store page, use its popup, restart the app, and confirm it still works. Then confirm AIO Net, AIO Clean and Google sign-in still behave as before.
