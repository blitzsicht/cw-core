// @ts-check

/**
 * Zugriffe je IP zählen, geteilt von contact- und briefing-handler. Mit Upstash
 * (KV_REST_API_* vom Vercel-Marketplace oder UPSTASH_REDIS_REST_*), sonst im Speicher der Instanz.
 * @param {string} bereich – Namensteil des Schlüssels, z.B. 'contact'
 * @returns {(ip: string, max: number, windowMs: number) => Promise<boolean>} ob die Anfrage durchdarf
 */
export function erstelleRateLimit(bereich) {
  /** @type {Map<string, number[]>} */
  const speicher = new Map();

  return async function erlaubt(ip, max, windowMs) {
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

    if (url && token) {
      const key = `rl:${bereich}:${ip}`;
      try {
        // Zählen und Ablauf in einem Schritt. Als zwei Aufrufe blieb der Zähler ohne Ablauf stehen,
        // wenn der zweite scheiterte, und die IP war dauerhaft gesperrt. NX setzt den Ablauf nur, wo
        // keiner ist: Das Fenster verlängert sich nicht, und ein alter Zähler ohne Ablauf heilt.
        const r = await fetch(`${url}/multi-exec`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify([['INCR', key], ['EXPIRE', key, Math.ceil(windowMs / 1000), 'NX']]),
          signal: AbortSignal.timeout(1500),
        });
        const daten = /** @type {{ result?: unknown, error?: string }[]} */ (await r.json());
        const anzahl = daten?.[0]?.result;
        // Fehlerantwort (Token falsch, Datenbank weg): Sonst hieße es für jeden „zu viele Anfragen“.
        if (typeof anzahl !== 'number' || daten[1]?.error) throw new Error(`Upstash HTTP ${r.status}`);
        return anzahl <= max;
      } catch (err) {
        console.error(`[rate-limit:${bereich}] Upstash gestört, zähle im Speicher:`, err);
      }
    }

    const jetzt = Date.now();
    const treffer = (speicher.get(ip) || []).filter((t) => jetzt - t < windowMs);
    if (treffer.length >= max) return false;
    treffer.push(jetzt);
    speicher.set(ip, treffer);
    return true;
  };
}
