# L-2 build workflows

Two GitHub Actions workflows are provided:

- **L-2 Android APK**: builds a debug APK from `mobile-v2` and uploads it as the workflow artifact.
- **L-2 Windows Installer**: builds the Electron NSIS installer and uploads the `.exe` artifact.

Open the repository's **Actions** tab, select a workflow, and choose **Run workflow** on branch `l-2`. Wait for completion, open the run, and download the artifact. These are build pipelines, not proof of a successful build; check the workflow result. The APK is a debug build, not a Play Store signed release. The app needs a deployed API URL and configured database/OpenAI credentials to provide live AI functionality.
