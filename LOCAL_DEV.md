# Running Sandpiper locally (annotation app)

This guide stands up the Sandpiper annotation app on your machine with the
lightest local path — no GitHub OAuth app and no BullMQ Pro license required.

> Added on the `local-standup` branch. This branch adds: a **dev-login bypass**
> (skip GitHub OAuth), an **OpenAI provider** (`OPEN_AI`) with a `json_object`
> response-format fix, and a `docker-compose.override.yml` that exposes the
> Dockerized Mongo on `:27018` so it doesn't collide with a native `mongod` on
> `:27017`. Run from this branch for the local setup below.

## What Sandpiper needs

| Dependency           | How we provide it locally                           | Required?              |
| -------------------- | --------------------------------------------------- | ---------------------- |
| **MongoDB**          | `docker compose up` (this repo) — replica-set Mongo | ✅ Yes                 |
| **Redis** (BullMQ)   | `docker compose up` or `yarn redis`                 | ✅ Yes                 |
| **LLM**              | OpenAI key (`OPEN_AI` provider) — model `gpt-4o`    | ⚠️ For annotation runs |
| **GitHub OAuth**     | **bypassed** via `/auth/dev-login` (local only)     | ❌ No                  |
| **BullMQ Pro token** | not needed for the local document/queue path        | ❌ No                  |

## Quick start

```bash
# 0. Use the local-standup branch
git checkout local-standup

# 1. Install deps (Node + Yarn)
yarn

# 2. Start Mongo + Redis (docker-compose.override.yml maps Mongo to :27018)
docker compose up -d mongodb redis
#    Containers come up as sandpiper-mongodb (:27018) and sandpiper-redis (:6380).

# 3. Configure env
cp .env.example .env
#    Set, at minimum:
#      LLM_PROVIDER='OPEN_AI'
#      OPEN_AI_KEY='sk-...'          # reuse the key from steps-tutor-be/.env
#      DOCUMENT_DB_LOCAL='true'      # local Mongo, disables TLS
#      REDIS_LOCAL='true'           # or REDIS_URL=redis://localhost:6380
#      SESSION_SECRET='<openssl rand -hex 64>'
#    GITHUB_CLIENT_ID / SECRET can stay blank — dev-login (step 5) skips OAuth.

# 4. Start the dev server (HMR)
yarn app:dev
```

The app runs at **http://localhost:5173**.

## Logging in without GitHub (local only)

GitHub OAuth is impractical for a local demo, so this branch adds a dev-login
route that mints a session for a seeded user:

```
http://localhost:5173/auth/dev-login                 # logs in as `testadmin`
http://localhost:5173/auth/dev-login?username=<name> # a specific seeded user
```

Open that URL once; you'll be redirected into the app (or to `/onboarding` if
the user hasn't completed it). The route is defined in
`app/modules/authentication/containers/devLogin.route.tsx` and is intended for
local standup/demo use only.

## Notes & gotchas

- **Mongo port collision.** If you have a native `mongod` on `:27017`,
  `docker-compose.override.yml` keeps the Dockerized Mongo on `:27018`. Point
  the app at whichever one holds your data.
- **OpenAI `json_object` quirk.** OpenAI rejects `response_format: json_object`
  unless the prompt contains the word "json"; the `OPEN_AI` provider on this
  branch handles that — see `app/modules/llm/providers/openAI.ts`.
- **Feeding it a STEPS transcript.** Export a tutor session from STEPS
  (`GET /performs/:id/messages` or the `message` table) and annotate it with the
  failure-mode codebook in
  `../steps-sandpiper-integration/codebook-tutor-failure-modes.md`.
