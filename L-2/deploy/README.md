# L-2 deployment

## Render blueprint

A Render blueprint is included at `L-2/deploy/render.yaml`. In Render, create a new Blueprint Instance and point it at this repository, branch `l-2`, blueprint path `L-2/deploy/render.yaml`. Review the proposed web service and PostgreSQL database. When prompted, enter your OpenAI API key and the public API CORS origin (for the mobile/desktop app, use the actual app origins; for native Android clients, requests may have no Origin header). Keep all secrets private.

After deployment, open the API service URL plus `/health`. Confirm `authConfigured: true` and `aiConfigured: true`. Then set the mobile app's `EXPO_PUBLIC_API_URL` to that service URL before creating a new APK, and enter the same URL in the Windows app.

**Important:** Render free services/databases may sleep or have limited availability and are not a production SLA. Database schema must be applied once: connect to the created PostgreSQL database and run `L-2/server-v2/schema.sql`. Do not assume deployment is live until Render reports success and health checks pass. Public launch still needs email verification, password reset, privacy/terms, monitoring, backups, and security review.
