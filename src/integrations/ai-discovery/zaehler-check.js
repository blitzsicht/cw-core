// @ts-check
/**
 * @cw/core/integrations/ai-discovery/zaehler-check
 *
 * Schickt die Website dem Zähler die Adresse des Besuchers mit? Reines JS (+ zaehler-check.d.ts) wie csp-check.js, damit
 * scripts/onboard/wire-site-analytics.mjs dieselbe Regel setzt, die der Build prüft.
 *
 * Hintergrund (blitzsicht-ops#1514): Plausible erkennt einen Besucher an einer Prüfsumme, in die seine Adresse eingeht. Der
 * Proxy vor dem Zähler ersetzt `x-forwarded-for` durch die wechselnde Adresse von Vercel, ein Besucher zählte deshalb als
 * mehrere. Die Regel in `routes` setzt `x-plausible-ip`, das Plausible zuerst liest. Belegt auf siluri.de (customer-siluri#264):
 * vorher 28 % der Verweildauer-Meldungen ohne passenden Seitenaufruf, nachher 0 %.
 *
 * @typedef {'zaehler_ohne_besucheradresse'|'zaehler_regel_abweichend'|'zaehler_rueckfall_fehlt'} ZaehlerIssueType
 * @typedef {{ type: ZaehlerIssueType, details: string }} ZaehlerIssue
 */

export const ZAEHLER_QUELLE = '/api/event';
export const ZAEHLER_ZIEL = 'https://events.blitzsicht.com/api/event';

/** Die eine Regel. `x-vercel-forwarded-for` bleibt laut Vercel auch hinter einem weiteren Proxy stehen, `set` überschreibt Fälschungen. */
export const zaehlerRegel = () => ({
  src: ZAEHLER_QUELLE,
  has: [{ type: 'header', key: 'x-vercel-forwarded-for', value: '(?<ip>.+)' }],
  transforms: [{ type: 'request.headers', op: 'set', target: { key: 'x-plausible-ip' }, args: '$ip' }],
  dest: ZAEHLER_ZIEL,
});

/** @param {unknown} v @returns {any[]} */
const liste = (v) => (Array.isArray(v) ? v : []);

/** `rewrites` ist eine Liste oder ein Objekt mit beforeFiles, afterFiles, fallback. @param {any} cfg */
const rewritesVon = (cfg) => (Array.isArray(cfg?.rewrites) ? cfg.rewrites : Object.values(cfg?.rewrites ?? {}).flatMap(liste));

/**
 * Seiten ohne eigenen Zählweg (kein `/api/event`) liefern nichts. Kaputtes JSON meldet schon der Cache-Header-Linter.
 * @param {string} vercelJsonRaw
 * @returns {ZaehlerIssue[]}
 */
export function checkZaehler(vercelJsonRaw) {
  /** @type {any} */
  let cfg;
  try {
    cfg = JSON.parse(vercelJsonRaw);
  } catch {
    return [];
  }
  const rueckfall = rewritesVon(cfg).some((r) => r?.source === ZAEHLER_QUELLE && r?.destination === ZAEHLER_ZIEL);
  const regeln = liste(cfg?.routes).filter((r) => r?.src === ZAEHLER_QUELLE);
  if (regeln.length === 0) {
    if (!rueckfall) return [];
    return [{
      type: 'zaehler_ohne_besucheradresse',
      details:
        'vercel.json leitet /api/event weiter, ohne die Adresse des Besuchers mitzuschicken. Ein Besucher zählt dann als mehrere. ' +
        'Beheben: node <cw-core>/scripts/onboard/wire-site-analytics.mjs --repo . --nur-adresse --apply, dazu der Satz zur ' +
        'IP-Adresse in der Datenschutzerklärung (DatenschutzBlock bringt ihn mit).',
    }];
  }
  /** @type {ZaehlerIssue[]} */
  const issues = [];
  const soll = zaehlerRegel();
  const [r] = regeln;
  const quelle = liste(r.has).some((h) => h?.type === 'header' && h?.key === soll.has[0].key && h?.value === soll.has[0].value);
  const setzt = liste(r.transforms).some(
    (t) => t?.type === 'request.headers' && t?.op === 'set' && t?.target?.key === 'x-plausible-ip' && t?.args === '$ip',
  );
  if (regeln.length > 1 || r.dest !== soll.dest || !quelle || !setzt) {
    issues.push({
      type: 'zaehler_regel_abweichend',
      details: `Die routes-Regel für /api/event weicht vom Soll ab. Soll: ${JSON.stringify(soll)}`,
    });
  }
  if (!rueckfall) {
    issues.push({
      type: 'zaehler_rueckfall_fehlt',
      details: `Der Eintrag /api/event → ${ZAEHLER_ZIEL} fehlt in rewrites. Greift die routes-Regel einmal nicht, geht das Ereignis verloren.`,
    });
  }
  return issues;
}

/**
 * Trägt die Regel in den Text einer vercel.json ein und lässt jede andere Zeile, wie sie ist.
 * Wirft, wenn keine Weiterleitung /api/event da ist oder schon ein `routes`-Block steht, der nicht dem Soll entspricht.
 * @param {string} raw
 * @returns {string} neuer Text, oder derselbe, wenn nichts zu tun ist
 */
export function mitZaehlerRegel(raw) {
  const cfg = JSON.parse(raw);
  const issues = checkZaehler(raw);
  if (issues.length === 0) {
    if (liste(cfg.routes).some((r) => r?.src === ZAEHLER_QUELLE)) return raw;
    throw new Error(`Keine Weiterleitung ${ZAEHLER_QUELLE} → ${ZAEHLER_ZIEL} in rewrites. Erst die Zählung verdrahten (--pa).`);
  }
  if ('routes' in cfg) throw new Error(`vercel.json hat schon einen routes-Block, bitte von Hand ergänzen: ${issues[0].details}`);
  const block = JSON.stringify([zaehlerRegel()], null, 2).split('\n').join('\n  ');
  const neu = raw.replace(/^([ \t]*)"rewrites"\s*:/m, (treffer, einzug) => `${einzug}"routes": ${block},\n${treffer}`);
  const { routes, ...rest } = JSON.parse(neu);
  if (JSON.stringify(rest) !== JSON.stringify(cfg) || JSON.stringify(routes) !== JSON.stringify([zaehlerRegel()])) {
    throw new Error('Die Regel ließ sich nicht einfügen, ohne anderes zu ändern. Bitte von Hand ergänzen.');
  }
  return neu;
}
