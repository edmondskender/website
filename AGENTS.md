## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Chat

The bot at the bottom right talks to the chat API from the repository `portfolio-chat` (see `docs/design.md`, section "Chat").

- `CHAT_API_URL` holds the address of the API. Without it the site is built without the chat, so a push to `main` does not publish it.
- `astro dev` uses `http://localhost:8000` (`.env.development`). The API accepts browsers only from `http://localhost:4321`.
- At phone width Astro's dev toolbar covers the bot. Turn it off with `npx astro preferences disable devToolbar`, or look at a build: `CHAT_API_URL=http://localhost:8000 npm run build && npx astro preview`.
- `npm run test:e2e` uses a stand-in for the API (`tests/e2e/chat-api.ts`), so it needs no key and no network.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
