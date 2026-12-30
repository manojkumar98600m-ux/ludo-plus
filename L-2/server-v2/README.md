# L-2 backend v2 setup

Run `npm install`, create a PostgreSQL database, execute `schema.sql`, copy `.env.example` to `.env`, fill in real secrets, then run `npm start`. Check `/health` for `authConfigured` and `aiConfigured`.

Endpoints: POST `/api/auth/signup`, POST `/api/auth/login`, GET `/api/auth/me`, GET `/api/history`, POST `/api/chat` (all except health require Bearer token as applicable).

Do not commit `.env`. This is an implementation starter; email verification, password reset, production security review, hosting and end-to-end tests are still required.
