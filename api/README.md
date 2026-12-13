# MineLaunch API (TypeScript)

**AuthMe-compatible** authentication, single-session Socket.IO guard, and **SHA-256** asset distribution server for **MineLaunch**, written in **strict TypeScript**.

## Highlights

- **100% TypeScript (`strict: true`):** Typed Express routes, Socket.IO session payloads, and storage adapters (`src/`).
- **Dual Storage Modes (`DB_DRIVER`):**
  - `local` *(default)* — Zero-setup local JSON store (`./data/accounts.json`) seeded with a `Demo` / `demo1234` account for instant testing.
  - `mysql` — Parameterized connection pool compatible out-of-the-box with **AuthMeReloaded** MySQL tables (`$SHA$<salt>$<hash>` password verification).
- **Automatic SHA-256 Asset Integrity:** Drop `.jar` mods into `./public/mods/` or a `.zip` pack into `./public/resourcepacks/` — `/mod-list` and `/texture-pack` automatically compute and cache SHA-256 hashes.
- **HMAC-SHA256 Signed Expiring Tokens:** Stateless expiring session tokens (`ml.<payload>.<signature>`) paired with Socket.IO duplicate-session protection.
- **Cross-Platform JDK Feed:** Serves official **Eclipse Temurin (Adoptium) JDK 17 & 21** download metadata for Windows, Linux, and macOS (`x64` & `arm64`).

## Quick Start

```bash
cd api
cp .env.example .env
npm install
npm run dev      # Development mode with hot-reload (tsx)
npm run build    # Compile TypeScript to dist/
npm test         # Run integration smoke tests
```

The API listens on `http://localhost:3030` by default.
