import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { askChat, ChatError } from '../../src/lib/chat-api';

type Handler = (request: IncomingMessage, response: ServerResponse) => void;

let close = () => {};
afterEach(() => close());

/** A real HTTP server, so chunks, broken connections and silence are real too. */
async function serve(handler: Handler): Promise<string> {
  const server = createServer(handler);
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  close = () => {
    server.closeAllConnections();
    server.close();
  };
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const line = (event: object) => `${JSON.stringify(event)}\n`;
const start = line({ type: 'start', inProfile: true });
const text = (value: string) => line({ type: 'text', text: value });
const done = line({ type: 'done' });
const question = { question: 'Kann er Python?', lang: 'de' as const, history: [{ question: 'Hallo', answer: 'Guten Tag' }] };

async function collect(api: string, silence?: number) {
  const parts: (boolean | string)[] = [];
  let error: unknown;
  try {
    for await (const part of askChat(api, question, silence)) parts.push(part);
  } catch (caught) {
    error = caught;
  }
  return { parts, error };
}

const failure = (kind: string) => expect.objectContaining({ kind });

describe('askChat', () => {
  it('posts the question and yields the marker first, then the text', async () => {
    let body = '';
    let head: IncomingMessage | undefined;
    const api = await serve(async (request, response) => {
      head = request;
      for await (const chunk of request) body += chunk;
      response.end(start + text('Ja, ') + text('er kann das.') + done);
    });
    expect(await collect(api)).toEqual({ parts: [true, 'Ja, ', 'er kann das.'], error: undefined });
    expect(`${head?.method} ${head?.url} ${head?.headers['content-type']}`).toBe('POST /chat application/json');
    expect(JSON.parse(body)).toEqual(question);
  });

  it('delivers text as soon as it arrives, not at the end', async () => {
    let finish = () => {};
    const api = await serve((_, response) => {
      response.write(start + text('Ja, '));
      finish = () => response.end(done);
    });
    const parts = askChat(api, question);
    expect((await parts.next()).value).toBe(true);
    expect((await parts.next()).value).toBe('Ja, ');
    finish();
    expect((await parts.next()).done).toBe(true);
  });

  it('puts lines and umlauts back together when the network splits them', async () => {
    const bytes = Buffer.from(start + text('Prüfgerät für Öl') + done);
    const api = await serve(async (_, response) => {
      for (const byte of bytes) {
        response.write(Buffer.of(byte));
        await wait(0);
      }
      response.end();
    });
    expect((await collect(api)).parts).toEqual([true, 'Prüfgerät für Öl']);
  });

  it.each([
    ['ends without "done"', (response: ServerResponse) => response.end(start + text('Ja, '))],
    ['loses its connection', (response: ServerResponse) => response.write(start + text('Ja, '), () => setTimeout(() => response.destroy(), 20))],
  ])('reports an answer that %s as aborted and keeps its text', async (_, answer) => {
    const api = await serve((_request, response) => void answer(response));
    expect(await collect(api)).toEqual({ parts: [true, 'Ja, '], error: failure('aborted') });
  });

  it.each([
    ['visitor_limit', 'visitorLimit', 480],
    ['daily_limit', 'dailyLimit', 7200],
  ])('turns %s into %s with the moment it ends', async (code, kind, retryAfter) => {
    const api = await serve((_, response) => response.writeHead(429).end(JSON.stringify({ error: { code, retryAfter } })));
    const before = Date.now();
    const { error } = await collect(api);
    expect(error).toBeInstanceOf(ChatError);
    expect(error).toEqual(failure(kind));
    const { until } = error as ChatError;
    expect(until).toBeGreaterThanOrEqual(before + retryAfter * 1000);
    expect(until).toBeLessThanOrEqual(Date.now() + retryAfter * 1000);
  });

  it.each([
    ['503', 503, '{"error":{"code":"unavailable","retryAfter":null}}'],
    ['a rejected question', 422, '{"error":{"code":"invalid_request","retryAfter":null}}'],
    ['a 429 from the hosting provider without JSON', 429, '<h1>Too many requests</h1>'],
    ['a limit without an end', 429, '{"error":{"code":"visitor_limit","retryAfter":null}}'],
    ['an empty answer', 200, ''],
    ['a page that is not the API', 200, '<!doctype html>'],
  ])('treats %s as unavailable', async (_, status, body) => {
    const api = await serve((_request, response) => response.writeHead(status).end(body));
    expect(await collect(api)).toEqual({ parts: [], error: failure('unavailable') });
  });

  it('treats a server that is not there as unavailable', async () => {
    const api = await serve(() => {});
    close();
    expect(await collect(api)).toEqual({ parts: [], error: failure('unavailable') });
  });

  it('gives up on a server that says nothing', async () => {
    const api = await serve(() => {});
    expect(await collect(api, 50)).toEqual({ parts: [], error: failure('unavailable') });
  });

  it('gives up on an answer that stalls, but not on one that is merely long', async () => {
    const api = await serve(async (_, response) => {
      response.write(start);
      for (let i = 0; i < 6; i++) {
        await wait(50);
        response.write(text('Wort '));
      }
    });
    const { parts, error } = await collect(api, 200);
    expect(parts).toEqual([true, ...Array(6).fill('Wort ')]);
    expect(error).toEqual(failure('aborted'));
  });

  it('ends the request when nobody reads the answer any more', async () => {
    let closed: Promise<unknown> = Promise.reject(new Error('no request'));
    closed.catch(() => {});
    const api = await serve((_, response) => {
      closed = new Promise((gone) => response.on('close', gone));
      response.write(start + text('Ja, '));
    });
    for await (const part of askChat(api, question)) if (part === 'Ja, ') break;
    await closed;
  });
});
