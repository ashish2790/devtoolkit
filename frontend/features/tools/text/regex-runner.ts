import type { RegexRequest, RegexResult } from "./regex";

export const REGEX_TIMEOUT_MS = 1000;

export const TIMEOUT_ERROR =
  "The pattern ran for more than 1 second and was stopped. It may cause catastrophic backtracking; try making nested quantifiers like (a+)+ more specific.";

export type RegexRunner = {
  run: (request: RegexRequest) => Promise<RegexResult>;
  dispose: () => void;
};

/** Minimal surface of Worker used here, so tests can provide a fake. */
export type WorkerLike = {
  postMessage: (message: unknown) => void;
  terminate: () => void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
};

export function createRegexWorker(): WorkerLike {
  return new Worker(new URL("./regex.worker.ts", import.meta.url), { type: "module" }) as unknown as WorkerLike;
}

/**
 * Runs regexes in a Web Worker with a hard time limit. A run that exceeds the limit,
 * or is superseded by a newer run, terminates the worker so the page never freezes.
 */
export function createRegexRunner(
  createWorker: () => WorkerLike = createRegexWorker,
  timeoutMs: number = REGEX_TIMEOUT_MS,
): RegexRunner {
  let worker: WorkerLike | null = null;
  let nextId = 0;
  let pending: { id: number; resolve: (r: RegexResult) => void; timer: ReturnType<typeof setTimeout> } | null = null;

  function reset() {
    worker?.terminate();
    worker = null;
  }

  function settle(result: RegexResult) {
    if (!pending) return;
    clearTimeout(pending.timer);
    const { resolve } = pending;
    pending = null;
    resolve(result);
  }

  function ensureWorker(): WorkerLike {
    if (worker) return worker;
    const w = createWorker();
    w.onmessage = (event: MessageEvent<{ id: number; result: RegexResult }>) => {
      if (pending && event.data.id === pending.id) settle(event.data.result);
    };
    w.onerror = () => {
      reset();
      settle({ ok: false, error: "The regex engine stopped unexpectedly. Try again." });
    };
    worker = w;
    return w;
  }

  return {
    run(request) {
      if (pending) {
        // The previous run may be stuck backtracking: discard that worker entirely.
        reset();
        settle({ ok: false, error: "Cancelled." });
      }
      return new Promise<RegexResult>((resolve) => {
        const id = ++nextId;
        const timer = setTimeout(() => {
          reset();
          settle({ ok: false, error: TIMEOUT_ERROR });
        }, timeoutMs);
        pending = { id, resolve, timer };
        try {
          ensureWorker().postMessage({ id, request });
        } catch {
          reset();
          settle({ ok: false, error: "This browser cannot run the regex engine in a background worker." });
        }
      });
    },
    dispose() {
      reset();
      settle({ ok: false, error: "Cancelled." });
    },
  };
}
