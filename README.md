# aiotube

Personal open-source desktop web browser for Windows 10/11 (x64) with encrypted DNS, censorship resistance, ad blocking, and encrypted local password storage.

## Current status

This repository implements **Stages 1–5**:
- **Stage 1 — Core Browser & Security Baseline**: Electron 45 with `WebContentsView` tabs, persistent `persist:aiotube` session, YouTube home page (`https://www.youtube.com`), navigation bar (URL or Google search), bookmarks, history, downloads with progress, zoom, find in page, fullscreen video, context menu, single-instance lock, standard shortcuts, strict CSP, IPC sender/argument validation, per-site permission prompts (denied by default), default Chromium TLS verification, blocked `file:` / custom web schemes with external-app confirmation, and hardened Electron fuses.
- **Stage 2 — AIO Net & AIO Clean**: Local SOCKS5 engine (`bin/aio-net.exe`) with `disable-quic` and WebRTC `default_public_interface_only`, toolbar/settings toggle, error banner with Restart / Continue without AIO Net, and ad/tracker blocking via `@ghostery/adblocker-electron` with weekly disk cache, per-site exceptions, live request/scriptlet counts, early YouTube scriptlet injection via debugger CDP, and live YouTube fallback.
- **Stage 3 — Passwords, Clear Data & Dangerous Site Warning**: Encrypted local password vault backed by Electron `safeStorage` (save/update/never prompts, HTTPS top-frame exact-origin autofill only, reveal/copy with 30s conditional clipboard clear, edit/delete, never-save list), `aiotube://app/clear-data` with separate checkboxes, and basic badware blocking fetched from the upstream `badware.txt` filter list via `ses.fetch` with a full-page warning and bypass option.
- **Stage 4 — Licenses, Localization (EN/FA RTL) & Auto-Update**:
  - `aiotube://app/licenses` with full MIT notices, dependency and filter-list attributions, and the bundled `THIRD_PARTY_NOTICES.md` viewer.
  - English & Persian (`fa`) UI localization with automatic RTL layout (`dir="rtl"`) while keeping URLs, origins, file paths, and code blocks LTR.
  - Auto-update via `electron-updater` targeting GitHub Releases (`autoDownload = false`, `autoInstallOnAppQuit = true`), gracefully disabled in unpackaged dev builds or when `app-update.yml` is not present.
- **Stage 5 — Chrome Extensions**:
  - `electron-chrome-extensions` 4.10.0 (GPL-3.0) and `electron-chrome-web-store` 0.13.0 (MIT) on `persist:aiotube`, with `handleCRXProtocol`, `<browser-action-list>` toolbar icons, extension context menu items, and full tab lifecycle registration (`addTab`, `selectTab`, `removeTab`).
  - **Get extensions** menu item opens `https://chromewebstore.google.com` with the single allowed User-Agent exception (removing `Electron/x` and `aiotube/x` for `chromewebstore.google.com` only, both in `onBeforeSendHeaders` and page UA); all other sites including Google sign-in keep Electron's real User-Agent (minus `aiotube/x`).
  - Fallback install via pasted store URL or 32-character extension ID on `aiotube://app/extensions`.
  - Mandatory native confirmation dialog (default Cancel) listing name, permissions, and password/content access warning before every install path. No extensions are preinstalled.
  - Persisted disabled state, enable/disable toggle, remove, and update check.
  - Security boundaries: `chrome.webRequest` is unavailable (owned by AIO Clean), `chrome.proxy` overrides are disabled, internal `aiotube://` pages and the password vault are strictly inaccessible to extensions.

## Scripts

- `npm run dev` — serves the tiny `preview/` status page on port 3000.
- `npm run dev:desktop` — runs the Electron desktop app locally.
- `npm run typecheck` — type-checks main, preload, shared, and renderer TypeScript configs.
- `npm test` — runs pure unit tests via `tsx --test`.
- `npm run build` — builds the `preview/` page.
- `npm run build:desktop` — builds the Electron app into `out/`.
- `npm run dist:win` — builds and packages the Windows x64 NSIS installer into `release/`.

## Building on GitHub Actions

1. Push this repository to GitHub.
2. Open the **Actions** tab, select **Build Windows Installer**, and click **Run workflow** (or push a tag matching `v*`).
3. Download the `aiotube-windows-x64` artifact containing `aiotube-Setup-<version>.exe` and `aiotube-Setup-<version>.exe.sha256`.

## Auto-update setup (GitHub Releases)

`aiotube` checks GitHub Releases manually from **Settings → Updates** (`electron-updater` with `autoDownload = false` and `autoInstallOnAppQuit = true`).

To enable live updates in packaged builds:
1. Uncomment the `publish:` section in `electron-builder.yml` and set your GitHub `owner` and `repo`.
2. Ensure your workflow publishes the built installer and `latest.yml` to a GitHub Release when pushing a `v*` tag.
3. In unpackaged development builds or builds without `app-update.yml`, the Updates section stays safely disabled.

## Important disclosures

- **AIO Net**: AIO Net does not hide your IP address. It is not a VPN.
- **Dangerous site warning**: This is basic protection, not Google Safe Browsing.

## Google sign-in note

`aiotube` keeps Electron's real User-Agent and only removes the `aiotube/x.y.z` token. It does not spoof Chrome or Firefox. If Google rejects a sign-in attempt inside an embedded Electron browser, `aiotube` will not try to bypass that restriction.

## Windows trust & installer design

- Per-user NSIS installer (`perMachine: false`, `allowElevation: false`).
- No drivers, no Windows services, no autostart entries, no packers, and no runtime executable downloads.
- Hardened Electron fuses enabled in `electron-builder.yml`:
  - `runAsNode: false`
  - `enableNodeOptionsEnvironmentVariable: false`
  - `enableNodeCliInspectArguments: false`
  - `enableCookieEncryption: true`
  - `enableEmbeddedAsarIntegrityValidation: true`
  - `onlyLoadAppFromAsar: true`
  - `grantFileProtocolExtraPrivileges: false`

## Code signing (optional, disabled by default)

The workflow does not assume a `.pfx` certificate exists and never commits secrets. To enable Authenticode signing:

1. Convert your code-signing certificate (`.pfx`) to base64.
2. Add two GitHub Actions repository secrets:
   - `WINDOWS_CSC_LINK` — the base64-encoded `.pfx` file.
   - `WINDOWS_CSC_KEY_PASSWORD` — the certificate password.
3. Update `.github/workflows/build-windows.yml` to pass `CSC_LINK: ${{ secrets.WINDOWS_CSC_LINK }}` and `CSC_KEY_PASSWORD: ${{ secrets.WINDOWS_CSC_KEY_PASSWORD }}` to the `electron-builder` step.

## Default browser registration

Windows 10/11 requires the user to confirm default browser changes in **Settings → Apps → Default apps**. Clicking **Set as default** in aiotube registers the app for `http` and `https` links so it can be selected there.
