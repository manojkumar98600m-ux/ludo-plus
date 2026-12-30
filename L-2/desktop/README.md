# L-2 Windows desktop

Install Node.js 20+, then run:

```sh
npm install
npm start
```

To create a Windows installer on Windows:

```sh
npm run dist
```

Set the API URL in the app to the deployed L-2 server. The desktop client provides login/signup, server-backed chat history, chat, Hindi speech playback, and logout. Tokens are currently kept in app memory only and are cleared when the app closes. This source has not yet been packaged or tested on Windows.
