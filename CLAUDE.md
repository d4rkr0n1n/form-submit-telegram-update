@AGENTS.md

# Project

Next.js (App Router, TypeScript, Tailwind v4) landing page whose form reaches
Telegram through n8n: `app/yap-form.tsx` -> `app/api/submit/route.ts` -> n8n
webhook -> Telegram. The Telegram step lives in n8n, not in this repo.
Setup and settings are in `README.md`.

## Commands

- `npm run dev`, `npm run lint`, `npm run build` (the build also type-checks).
- `npm test` runs the Vitest tests in `tests/` (`npm run test:watch` to watch).
- After a change, run lint, tests and build.
- Tests replace `fetch` and stub the `N8N_*` settings. Keep it that way so they
  never reach a real webhook.

## Rules

- Keep the `N8N_*` variables server-only: never add a `NEXT_PUBLIC_` prefix or
  read them in a client component. Never print their values or commit
  `.env.local`. New settings also go in `.env.example` and the README.
- In the route, log only the error name or status code. Full fetch errors can
  contain the webhook URL or auth value.
- The n8n workflow reads `name`, `message` and `submittedAt`. Renaming a field
  breaks it, so update the README and tell the user to change n8n too.
- Field limits live in `app/limits.ts`, shared by the form and the route.
- Leave the hidden `website` field alone: it is a spam trap. The route answers
  `ok` without sending when it is filled in.
- Test against a local stand-in webhook by overriding `N8N_WEBHOOK_URL` in the
  shell. The one in `.env.local` can send real Telegram messages.

## Style

- Colours and fonts are theme tokens in `app/globals.css`; use those
  (`bg-cobalt`, `font-display`) rather than new hex values.
- Page copy is short, casual and mostly lowercase. Error messages stay clear.
- Respect `prefers-reduced-motion` for any new animation.
