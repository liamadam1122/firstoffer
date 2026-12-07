/** One timeout, then one retry. A caller abort does not retry. */

function withTimeout(
  caller: AbortSignal | null | undefined,
  timeoutMs: number,
): { signal: AbortSignal; cancel: () => void } {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const onAbort = () => ctrl.abort();
  if (caller) {
    if (caller.aborted) ctrl.abort();
    else caller.addEventListener("abort", onAbort, { once: true });
  }
  return {
    signal: ctrl.signal,
    cancel: () => {
      clearTimeout(timer);
      caller?.removeEventListener("abort", onAbort);
    },
  };
}

export async function fetchRetry(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 10000,
): Promise<Response> {
  const caller = init.signal ?? null;
  const once = async () => {
    const { signal, cancel } = withTimeout(caller, timeoutMs);
    try {
      return await fetch(input, { ...init, signal });
    } finally {
      cancel();
    }
  };

  if (caller?.aborted) throw new DOMException("Aborted", "AbortError");

  try {
    const res = await once();
    if (res.status < 500) return res;
  } catch (err) {
    if (caller?.aborted) throw err;
  }

  if (caller?.aborted) throw new DOMException("Aborted", "AbortError");
  return once();
}
