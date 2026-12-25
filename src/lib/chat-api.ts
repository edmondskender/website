import type { Locale } from '../i18n/locales';

/**
 * Talks to the chat API (repository "portfolio-chat", interface at the top of
 * api.py). An answer arrives as one JSON object per line:
 *
 *   {"type": "start", "inProfile": true}
 *   {"type": "text", "text": "Yes, "}
 *   {"type": "done"}                       without it the answer is incomplete
 */
export interface ChatTurn {
  question: string;
  answer: string;
}

export interface ChatQuestion {
  question: string;
  lang: Locale;
  /** Finished turns, oldest first. The API accepts at most three. */
  history: ChatTurn[];
}

export type ChatFailure = 'aborted' | 'visitorLimit' | 'dailyLimit' | 'unavailable';

export class ChatError extends Error {
  constructor(
    readonly kind: ChatFailure,
    /** When a limit ends, as a timestamp like Date.now(). */
    readonly until = 0,
  ) {
    super(kind);
  }
}

type ChatEvent = { type: 'start'; inProfile: boolean } | { type: 'text'; text: string } | { type: 'done' };

const LIMITS: Record<string, ChatFailure> = { visitor_limit: 'visitorLimit', daily_limit: 'dailyLimit' };

async function failure(response: Response): Promise<ChatError> {
  // Not every error comes from the API itself: the hosting provider answers with a page.
  const body = await response.json().catch(() => null);
  const kind = LIMITS[body?.error?.code];
  const seconds = body?.error?.retryAfter;
  // Seconds instead of a time of day, so a wrong clock on the visitor's side does no harm.
  return kind && seconds ? new ChatError(kind, Date.now() + seconds * 1000) : new ChatError('unavailable');
}

/**
 * Yields first whether the profile contains the answer, then the text piece by
 * piece. Throws a ChatError, also when the server stays silent for too long
 * (it answers or gives up within about 20 seconds itself).
 */
export async function* askChat(api: string, question: ChatQuestion, silence = 30_000): AsyncGenerator<boolean | string> {
  const request = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const waitAgain = () => {
    clearTimeout(timer);
    timer = setTimeout(() => request.abort(), silence);
  };
  let begun = false;

  try {
    waitAgain();
    const response = await fetch(`${api}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(question),
      signal: request.signal,
    });
    if (!response.ok) throw await failure(response);

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let rest = '';
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      waitAgain();
      const lines = (rest + decoder.decode(chunk.value, { stream: true })).split('\n');
      rest = lines.pop()!;
      for (const line of lines) {
        const event: ChatEvent = JSON.parse(line);
        if (event.type === 'done') return;
        begun = true;
        yield event.type === 'start' ? event.inProfile : event.text;
      }
    }
    throw new ChatError(begun ? 'aborted' : 'unavailable');
  } catch (error) {
    throw error instanceof ChatError ? error : new ChatError(begun ? 'aborted' : 'unavailable');
  } finally {
    clearTimeout(timer);
    request.abort(); // frees the place on the server if the reader stopped early
  }
}

/** Wakes the server, so the first question does not have to wait for its start. */
export function wakeChat(api: string): void {
  fetch(`${api}/health`).catch(() => {}); // a real problem shows with the first question
}
