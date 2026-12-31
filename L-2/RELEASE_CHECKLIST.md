# L-2 pre-release verification checklist

This checklist separates successful CI packaging from real-device and production verification.

## Current build artifacts

- Android: GitHub Actions produces a **debug APK**. It is not signed with a Play Store release key.
- Windows: GitHub Actions produces an NSIS installer. It has not been signed with a Windows code-signing certificate.
- API: Render deployment is live; startup logs confirm database schema readiness and the API listening on its assigned port. External health endpoint verification and client smoke tests remain pending.

## Before testing either client

- [x] Deploy the API using `deploy/render.yaml` from branch `l-2`.
- [ ] Set `OPENAI_API_KEY` privately in the hosting dashboard.
- [ ] Confirm `/health` returns HTTP 200 and all readiness fields are true.
- [x] Set the default HTTPS API origin in Android and Windows clients. Do not use localhost on a physical phone or another computer.

## Android smoke test

- [ ] Install the debug APK on an Android test device.
- [ ] Enter the deployed HTTPS API URL.
- [ ] Create a new account and sign in.
- [ ] Send a Hindi and an English message; verify the assistant response.
- [ ] Tap the Hindi voice-input control and verify speech is transcribed.
- [ ] Verify Hindi text-to-speech playback.
- [ ] Close and reopen the app; verify the session and chat history restore.
- [ ] Sign out; verify the saved session is cleared.
- [ ] Try an invalid API URL and verify the app rejects insecure non-local HTTP URLs.

## Windows smoke test

- [ ] Install the NSIS artifact on a clean Windows test machine.
- [ ] Enter the same deployed HTTPS API URL.
- [ ] Create an account, sign in, and exchange Hindi and English messages.
- [ ] Verify Hindi text-to-speech playback.
- [ ] Restart the app; verify encrypted session and chat history restore.
- [ ] Sign out; verify the saved session is cleared.
- [ ] Verify invalid API URLs are rejected.

## Public release requirements

- [ ] Configure a protected Android release keystore and build a signed release APK/AAB.
- [ ] Prepare Play Store listing, privacy policy, support contact, and data-safety disclosures.
- [ ] Sign the Windows installer with a code-signing certificate if distributing publicly.
- [ ] Complete real-device smoke tests and document supported Android/Windows versions.
- [ ] Add billing/subscription functionality only after its provider, pricing, refund policy, and webhook verification are configured.

Do not announce a public launch until the production API and both client smoke-test lists have passed.
