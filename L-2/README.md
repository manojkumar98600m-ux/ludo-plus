# L-2 AI Assistant

L-2 is a Hindi-capable personal AI assistant for Android and Windows. Its code lives in the `L-2/` folder on the `l-2` branch; the repository's existing `main` branch and LUDO PLUS project are kept separate.

## Implemented

- Android client: Expo / React Native, signup and login, secure token storage, chat history, Hindi text-to-speech, and Hindi speech input.
- Windows client: Electron desktop app, signup and login, encrypted session storage using Electron safeStorage, chat history, and Hindi text-to-speech.
- API: Express + PostgreSQL, JWT authentication, password hashing, per-user chat history, OpenAI Responses API integration, request validation, rate limits, and health endpoint.
- CI: GitHub Actions workflows for Android debug APK, Windows installer, and server validation tests.

## Project layout

- `server-v2/` — API server
- `mobile-v2/` — Android app
- `desktop/` — Windows Electron app
- `deploy/render.yaml` — Render web service + PostgreSQL blueprint
- `DEPLOYMENT.md` — deployment instructions

## Local API setup

1. Install Node.js 20 or later and PostgreSQL.
2. Open `L-2/server-v2` and run `npm install`.
3. Set environment variables: `DATABASE_URL`, `JWT_SECRET` (at least 32 characters), `OPENAI_API_KEY`, and optionally `DATABASE_SSL` and `CORS_ORIGIN`.
4. Run `npm start`. The API creates its required database tables on startup.
5. Check `/health`; a fully ready server returns HTTP 200 and `ok: true`.

## Build clients

- Android: open `L-2/mobile-v2`, run `npm install`, then `npx expo start`. The GitHub Actions workflow builds a debug APK.
- Windows: open `L-2/desktop`, run `npm install`, then `npm start`. Run `npm run dist` to build the Windows installer.

## Deployment and release status

The Render blueprint and deployment checklist are prepared, but the API is **not yet deployed**. A private OpenAI API key and the user's Render account action are still required; add secrets only in the Render dashboard, never in source code or chat.

CI build artifacts are development builds: the Android artifact is a debug APK, not a Play Store-signed release. Test the installer on a clean Windows machine and verify signup, login, chat, logout, history, and session restoration against the deployed API before public release.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the hosted deployment checklist.
