import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test as base } from '@playwright/test';
import type { ChatQuestion } from '../../src/lib/chat-api';

/** Stands in for the chat API. `npm run test:e2e` builds the site with this address; .invalid never exists. */
const API = 'http://chat.invalid';

export interface Reply {
  text?: string;
  inProfile?: boolean;
  /** Cuts the connection after this many words. */
  breakAfter?: number;
  /** Refuses the question. */
  error?: { status: number; code: string; retryAfter: number | null };
  /** Accepts the question and never answers. */
  silent?: boolean;
}

export interface ChatApi {
  /** Used one after the other, then every question gets the default answer. */
  replies: Reply[];
  questions: ChatQuestion[];
  /** Every request that reached the API, e.g. "GET /health". */
  requests: string[];
}

export const ANSWER =
  'Ja, Edmond hat Erfahrung mit NLP (Projektseite: https://edmondskender.de/de/work/dictation-cleanup). Mehr unter https://edmondskender.de/de/#work oder skender.edmond@gmail.com.';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function answer(response: ServerResponse, reply: Reply) {
  if (reply.silent) return;
  if (reply.error) {
    const { status, code, retryAfter } = reply.error;
    response.writeHead(status).end(JSON.stringify({ error: { code, retryAfter } }));
    return;
  }
  const send = (event: object) => response.write(`${JSON.stringify(event)}\n`);
  await wait(150); // long enough to see the bot read
  send({ type: 'start', inProfile: reply.inProfile ?? true });
  const words = (reply.text ?? ANSWER).split(/(?<= )/);
  for (const [i, text] of words.entries()) {
    if (i === reply.breakAfter) {
      response.destroy();
      return;
    }
    send({ type: 'text', text });
    await wait(5);
  }
  send({ type: 'done' });
  response.end();
}

/** Every test gets a real server of its own, so answers arrive piece by piece as in reality. */
export const test = base.extend<{ chat: ChatApi }>({
  chat: [
    async ({ page }, use) => {
      const api: ChatApi = { replies: [], questions: [], requests: [] };
      const server = createServer(async (request, response) => {
        response.setHeader('Access-Control-Allow-Origin', 'http://localhost:4321');
        if (request.method === 'OPTIONS') {
          // The browser asks whether this site may send JSON. Chromium's never arrives here, Playwright answers it.
          response.setHeader('Access-Control-Allow-Headers', 'content-type');
          response.writeHead(204).end();
          return;
        }
        api.requests.push(`${request.method} ${request.url}`);
        if (request.url === '/health') {
          response.end('{"status":"ok"}');
          return;
        }
        let body = '';
        for await (const chunk of request) body += chunk;
        api.questions.push(JSON.parse(body));
        await answer(response, api.replies.shift() ?? {});
      });
      await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
      const { port } = server.address() as AddressInfo;
      await page.route(`${API}/**`, (route) =>
        route.continue({ url: route.request().url().replace(API, `http://127.0.0.1:${port}`) }),
      );
      await use(api);
      server.closeAllConnections();
      server.close();
    },
    { auto: true },
  ],
});
export { expect } from '@playwright/test';
