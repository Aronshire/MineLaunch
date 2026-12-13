<p align="center">
  <img src="./launcher/public/logo.png" alt="MineLaunch Logo" width="112" />
</p>

<h1 align="center">MineLaunch</h1>

<p align="center">
  <strong>Open-source, white-label Minecraft (Fabric 1.21+) Desktop Launcher &amp; AuthMe-compatible Server Gateway</strong>
</p>

<p align="center">
  <a href="https://github.com/Aronshire/MineLaunch/actions/workflows/ci.yml"><img src="https://github.com/Aronshire/MineLaunch/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Electron-33-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square" alt="MIT License" />
</p>

---

## Overview

**MineLaunch** is a full-stack TypeScript monorepo combining a modern frameless **Electron + React** desktop launcher with an **AuthMeReloaded-compatible** authentication, single-session Socket.IO guard, and **SHA-256** mod/resource-pack integrity backend.

Server owners can customize branding, server address, announcements, and enforced mods from a single configuration, while players get automated **Eclipse Temurin JDK 17/21** setup and one-click **Fabric 1.21+** launching.

## Monorepo Structure

| Package | Tech Stack | Description |
| :--- | :--- | :--- |
| [**`./launcher`**](./launcher) | `TypeScript` `Electron 33` `React 18` `Vite 6` `Tailwind CSS` | Custom frameless desktop client with automated JDK provisioning, SHA-256 mod/pack verification, Fabric 1.21+ launch pipeline, RAM & resolution controls, live Debug Console, auto-updater, and bilingual (`TR` / `EN`) UI. |
| [**`./api`**](./api) | `TypeScript` `Express` `Socket.IO` `MySQL / Local JSON` | AuthMe `$SHA$` salted password authentication, expiring HMAC-SHA256 bearer tokens, duplicate-session prevention via Socket.IO, automatic SHA-256 manifest generation for `public/mods/*.jar`, and cross-platform JDK feeds. |

---

## Key Features

- **100% Strict TypeScript:** End-to-end type safety across the Electron main process (`launcher/electron/`), React renderer (`launcher/src/`), and REST/WebSocket server (`api/src/`).
- **Zero-Setup Local Mode + Production AuthMe MySQL:**
  - `DB_DRIVER=local` *(default)* runs out-of-the-box using a local JSON store seeded with a `Demo` / `demo1234` account.
  - `DB_DRIVER=mysql` connects directly to an existing Minecraft **AuthMeReloaded** MySQL table (`$SHA$<salt>$<hash>`) using parameterized queries.
- **Automatic SHA-256 Mod & Resource Pack Integrity:** Drop `.jar` mods into `api/public/mods/` or a `.zip` pack into `api/public/resourcepacks/`. The API automatically hashes and serves them, and the launcher removes tampering or outdated client mods before game start.
- **Automated Cross-Platform JDK Provisioning:** Downloads and extracts official **Eclipse Temurin JDK 17 / 21** archives for Windows, Linux, and macOS (`x64` & `arm64`) with real-time progress bars.
- **GitHub Releases Auto-Updater:** Built-in `electron-builder` + `electron-updater` workflow publishes Windows NSIS installers (`MineLaunch Setup.exe`) and `latest.yml` update feeds directly to GitHub Releases.

---

## Quick Start

### 1. Start the API Server (`http://localhost:3030`)

```bash
cd api
cp .env.example .env
npm install
npm test
npm run dev
```

### 2. Start the Desktop Launcher

```bash
cd launcher
npm install
npm run dev
```

> Sign in using the seeded **`Demo`** / **`demo1234`** credentials, or create a new account from the **Register** screen. Even if the API server is offline, the launcher supports an offline `Demo` showcase mode.

---

## White-Label Customization

1. **Launcher Branding & Server Target:** Edit [`launcher/electron/config.ts`](./launcher/electron/config.ts) (or set environment variables `MINELAUNCH_NAME`, `MINELAUNCH_MC_HOST`, `MINELAUNCH_API_URL`, `MINELAUNCH_SOCKET_URL`).
2. **Server Mods & Resource Packs:**
   - Place required Fabric `.jar` mods in `api/public/mods/`.
   - Place an optional server resource pack `.zip` in `api/public/resourcepacks/`.
   - Edit launcher news cards in [`api/data/news.json`](./api/data/news.json).
3. **Production MySQL (AuthMe):** Set `DB_DRIVER=mysql` and configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_TABLE` in `api/.env`.

---

## Building & Publishing Releases

```bash
# Build both packages locally
npm --prefix api run build
npm --prefix launcher run build

# Build a local Windows NSIS installer (.exe) into launcher/release/
npm --prefix launcher run dist:win
```

Pushing a semantic version tag (e.g. `v2.0.0`) triggers [`.github/workflows/release.yml`](./.github/workflows/release.yml), which automatically runs API integration tests, builds the Windows Setup `.exe` + `latest.yml` auto-update manifest, packages `minelaunch-api-v2.0.0.zip`, and publishes both assets to **GitHub Releases**.

## License

Released under the [MIT License](./LICENSE).
