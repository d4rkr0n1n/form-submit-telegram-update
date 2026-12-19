# form-submit-telegram-update

A Next.js landing page with a form that messages you on Telegram. "yapform" is
the placeholder brand name used on the page.

```
form on the page  ->  /api/submit  ->  n8n webhook  ->  Telegram
```

The app checks each submission and passes it to n8n. The n8n workflow sends the
Telegram message, so the bot token lives in n8n and not in this project.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` (see below), then open http://localhost:3000. Restart the
server if you change the settings while `npm start` is running.

| Command         | What it does                       |
| --------------- | ---------------------------------- |
| `npm run dev`   | Starts the development server      |
| `npm run build` | Builds for production              |
| `npm start`     | Runs the production build          |
| `npm run lint`  | Checks the code with ESLint        |
| `npm test`      | Runs the tests once                |

`npm run test:watch` reruns the tests as you edit. They need Node.js 22.22.2+,
24.15+ or 26+, and use a fake webhook, so they never send a Telegram message.

## Settings

| Variable                  | Required | What it is                                    |
| ------------------------- | -------- | --------------------------------------------- |
| `N8N_WEBHOOK_URL`         | Yes      | Address of the n8n Webhook node               |
| `N8N_WEBHOOK_AUTH_HEADER` | No       | Header name, if the node uses Header Auth     |
| `N8N_WEBHOOK_AUTH_VALUE`  | No       | Header value; use a long random one           |

The auth header is sent only when both auth settings are filled in. All three
stay on the server. `.env.local` is ignored by git, so set the same variables on
your host when you deploy.

## GitHub Pages

The workflow in `.github/workflows/nextjs.yml` publishes the page to GitHub
Pages. It sets `GITHUB_PAGES` and `PAGES_BASE_PATH`, which `next.config.ts` uses
to build a static copy, and `PAGES_ORIGIN`, which `app/layout.tsx` uses for the
share image link. You don't need to set these yourself.

GitHub Pages can't run `/api/submit`, so **the form can't send messages there**.
For a working form, use a host that runs Next.js and add the `N8N_*` settings.

## Icons and link previews

The tab icons (`favicon.ico`, `icon.svg`, `apple-icon.png`) and the share image
(`opengraph-image.png`, with its alt text) live in `app/`, and Next.js links them
automatically. The preview text and main site address are in `app/layout.tsx`.
If you deploy to your own address, change `siteUrl` there.

## Set up n8n

1. Add a **Webhook** node with the method set to **POST**. Turn on Header Auth
   if you use the auth settings.
2. Connect it to a Telegram **Send a text message** node.
3. Use `{{ $json.body.name }}` and `{{ $json.body.message }}` in the text.

The webhook receives:

```json
{ "name": "sam", "message": "hi", "submittedAt": "2026-01-01T12:00:00.000Z" }
```

A `/webhook-test/` URL only works while n8n is listening for a test event. For
real use, publish the workflow and use its `/webhook/` URL.

## If a message doesn't arrive

- **The page shows an error:** check the server log. A 404 from n8n usually
  means the test URL isn't listening or the workflow isn't published. A 401 or
  403 usually means the auth settings don't match.
- **The page says "Sent":** n8n accepted it, so check the workflow's executions
  in n8n.

## Good to know

- Names are limited to 40 characters and messages to 200 (`app/limits.ts`).
- A hidden field catches simple spam bots, but there is no rate limit yet. Add
  one before sharing the page widely.
