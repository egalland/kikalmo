const windowMs = 10_000;
const maxTrackedAddresses = 10_000;

// Each guard protects one traffic class within the current Worker isolate.
export function ipWindowLimit(maxRequests: number) {
  const counts = new Map<string, number>();
  let currentWindow = -1;
  return (req: Request, now = Date.now()) => {
    const ip = req.headers.get('cf-connecting-ip');
    if (!ip) return false;
    const window = Math.floor(now / windowMs);
    if (window !== currentWindow) {
      counts.clear();
      currentWindow = window;
    }
    const count = counts.get(ip) ?? 0;
    if (count >= maxRequests || (count === 0 && counts.size >= maxTrackedAddresses)) return true;
    counts.set(ip, count + 1);
    return false;
  };
}

export function rateLimitResponse() {
  return Response.json({error:'Trop de requêtes. Réessaie dans un instant.'}, {
    status:429,
    headers:{'Cache-Control':'no-store','Retry-After':String(windowMs / 1000)},
  });
}

export async function readJsonObject(req: Request, maxBytes: number): Promise<{status: 400|413|415} | {body: Record<string, any>}> {
  if (req.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') return {status:415};
  if (Number(req.headers.get('content-length')) > maxBytes) return {status:413};
  if (!req.body) return {status:400};

  const reader = req.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  let length = 0;
  let raw = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        void reader.cancel().catch(() => {});
        return {status:413};
      }
      raw += decoder.decode(value, {stream:true});
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    return body && typeof body === 'object' && !Array.isArray(body)
      ? {body:body as Record<string, any>}
      : {status:400};
  } catch {
    void reader.cancel().catch(() => {});
    return {status:400};
  } finally {
    reader.releaseLock();
  }
}
