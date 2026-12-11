export async function fetchJsonSafe<T>(
  url: string,
  init: RequestInit,
  retriesOnHtml = 1
): Promise<{ ok: boolean; status: number; data: T }> {
  let attempt = 0;

  while (true) {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();
    const trimmed = rawText.trimStart();
    const looksLikeHtml = trimmed.startsWith('<') || contentType.includes('text/html');

    if (!looksLikeHtml) {
      try {
        const parsed = JSON.parse(rawText) as T;
        return { ok: res.ok, status: res.status, data: parsed };
      } catch {
        throw new Error('Observatory returned a malformed JSON payload. Please try again.');
      }
    }

    if (attempt < retriesOnHtml) {
      attempt += 1;
      await new Promise((r) => setTimeout(r, 650));
      continue;
    }

    throw new Error(
      `Observatory server returned a temporary gateway page (HTTP ${res.status}). Please retry in a moment.`
    );
  }
}
