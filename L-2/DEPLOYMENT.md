# L-2 deployment checklist

This guide deploys the API from the `l-2` branch. The existing repository `main` branch is not changed.

## 1. Create the Render services

1. Sign in to Render and choose **New → Blueprint**.
2. Connect `manojkumar98600m-ux/ludo-plus`.
3. Select branch `l-2`.
4. Set the Blueprint file to `L-2/deploy/render.yaml` (if Render asks for a path).
5. Review the web service and PostgreSQL database before applying.

The API service uses `L-2/server-v2`. On first startup it creates the required `l2_users` and `l2_messages` tables automatically.

## 2. Set the required environment variables

In the Render API service, set:

- `OPENAI_API_KEY`: a valid OpenAI API key. Keep it in Render only; never put it in the mobile app or GitHub source.
- `CORS_ORIGIN`: the web origin(s) allowed to call the API. Native Android/Windows clients do not normally send a browser Origin header.
- `DATABASE_URL`: supplied by the linked Render PostgreSQL database.
- `DATABASE_SSL=true`: required for the configured hosted PostgreSQL connection.
- `JWT_SECRET`: generate a long random secret of at least 32 characters. Render Blueprint may generate this automatically.

## 3. Verify deployment

Open `https://YOUR-RENDER-SERVICE.onrender.com/health`.

A fully configured service returns HTTP 200 with `ok: true`, `databaseConnected: true`, `authConfigured: true`, and `aiConfigured: true`. HTTP 503 means one or more required services are not ready; inspect Render logs and environment variables.

## 4. Connect the clients

- Android: paste the HTTPS Render service URL into the API URL field on the login screen.
- Windows: paste the same HTTPS URL into the API URL field in the desktop app.
- Create a test account, sign in, send a short Hindi message, restart the app, and verify chat history and session restoration.

## Security and release notes

- Never commit API keys, database passwords, or JWT secrets.
- Use HTTPS only for production.
- The current Android workflow produces a debug APK, not a Play Store-signed release.
- The Windows workflow produces an installer artifact; test it on a clean Windows machine before public distribution.
- Complete signup, login, chat, logout, history, and error-path tests before announcing a public release.
