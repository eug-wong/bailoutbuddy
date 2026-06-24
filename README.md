# BailoutBuddy

Schedule a discreet, perfectly-timed phone call to give yourself a graceful exit
from any meeting, date, or dinner.

Originally built at a 2024 hackathon; this is a refreshed front end — modern build
tooling and a clean, minimal redesign — while keeping the original Firebase data
contract intact so the existing backend keeps working.

## How it works

1. Sign in with Google and register the phone number to ring.
2. Hit the big **Call me** dial for an instant bailout (a random saved prompt
   rings you in 90 seconds), or **Schedule a call** to choose a specific prompt.
3. A backend worker polls the Firebase queue and places the call at the
   scheduled time.

## Stack

- **React 18 + TypeScript**, built with **Vite**
- **Firebase** Auth (Google) + Realtime Database
- Zero UI-framework dependencies — custom components, [Hanken Grotesk] + [JetBrains Mono]

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build to dist/
npm run preview  # serve the production build
```

> Google sign-in requires `localhost` to be an authorized domain in the Firebase
> console (it is by default for local development).

## Firebase data contract

These shapes are kept identical to the original backend — **do not change them**
without updating the worker that places calls:

| Path                          | Value                  | Meaning                          |
| ----------------------------- | ---------------------- | -------------------------------- |
| `/users/{user}/prompts/{uid}` | `string`               | A saved prompt template          |
| `/users/{user}/Queue/{uid}`   | `{ time, prompt }`     | This user's scheduled calls      |
| `/queue/{uid}`                | `{ id, user }`         | Global queue the backend polls   |
| `/users/{user}/phoneNumber`   | `string`               | Number to ring (additive)        |

`user` is the Google account display name. `time`/`id` are unix seconds.

## Note on the Firebase config

The config in `src/firebase.ts` is committed intentionally. For Firebase web apps
the `apiKey` is a public project identifier, not a secret — access is enforced by
Firebase Security Rules. Lock down reads/writes there, not by hiding the key.

[Hanken Grotesk]: https://fonts.google.com/specimen/Hanken+Grotesk
[JetBrains Mono]: https://fonts.google.com/specimen/JetBrains+Mono
