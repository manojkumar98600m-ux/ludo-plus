# L-2 AI Assistant

Standalone Android + Windows AI assistant starter. This work is isolated on the `l-2` branch; the existing `main` branch and LUDO PLUS files are unchanged.

## Current scope
- Expo React Native mobile client starter
- Node.js API using the OpenAI Responses API
- Hindi female text-to-speech via device speech engine
- Environment-based API key handling (key stays on server)

## Setup
1. Install Node.js LTS.
2. In `L-2/server`, run `npm install`, copy `.env.example` to `.env`, and set `OPENAI_API_KEY`.
3. Run `npm start` in `L-2/server`.
4. In `L-2/mobile`, run `npm install` then `npx expo start`.
5. Set `EXPO_PUBLIC_API_URL` to the reachable server URL.

## Not yet complete
This is a source starter, not a shipped product. Authentication, persistent chat database, Windows packaging, native Android voice recognition, deployment, and signed APK/EXE builds remain to be implemented and tested.