# MineLaunch Desktop Launcher (TypeScript + Electron + Vite)

Custom frameless **Minecraft (Fabric 1.21+)** desktop launcher written in **strict TypeScript** with **Electron 33**, **React 18**, **Vite 6**, and **Tailwind CSS**.

## Highlights

- **100% TypeScript:** Both the Electron main/preload/game modules (`electron/*.ts`) and the React UI (`src/**/*.tsx`) compile with `strict: true`.
- **Automated Cross-Platform JDK Provisioning:** Downloads and extracts **Eclipse Temurin JDK 17 / 21** (`.zip` / `.tar.gz`) automatically via `MineLaunch API` (with direct Adoptium fallback).
- **SHA-256 Asset Integrity:** Synchronizes server mods, resource packs, and required config files before game launch.
- **Offline Demo Fallback:** Connects to `MineLaunch API` (`http://localhost:3030`) by default, and gracefully falls back to `Demo` / `demo1234` offline mode when no API is running.

## Scripts

```bash
npm install
npm run typecheck   # Strict TypeScript check for both Renderer and Electron main process
npm run build       # Build Vite bundle (dist/) and Electron TypeScript (dist-electron/)
npm run dev         # Launch Vite dev server + Electron window concurrently
npm start           # Build production bundle and launch Electron
```
