// @ts-check
/**
 * Breadcrumb-Regeln — steht jede Seite an ihrem Platz in der Struktur?
 *
 * ANLASS (Operator 23.12.2026): Von einer Unterseite führte der Breadcrumb nur zur Startseite, obwohl sie fachlich unter
 * einer anderen Seite liegt. Der Baustein war richtig, die von Hand getippten Stufen nicht. Sichtbarer Pfad und Schema
 * kommen aus denselben Stufen und liefen nie auseinander; geprüft wird deshalb die Einordnung.
 *
 *   ohne-breadcrumb     Unterseite nach Adresse (/a/b), aber kein Breadcrumb. `noindex`-Seiten zählen nicht.
 *   eltern-nur-anker    Eine Zwischenstufe führt auf einen Anker (/#studios) statt auf eine Seite, oder nirgends hin.
 *   eltern-fehlt        Die Zwischenstufe gibt es im Build nicht.
 *   unbegruendet-flach  Seite aus einem Seitenbaum (`data-seitenpfad`), nur zwei Stufen und kein `data-eigenstaendig`.
 *                       Sites ohne Seitenbaum prüft diese Regel nicht.
 */

/** Läuft im Browser. */
export function breadcrumbLesen() {
  const nav = [...document.querySelectorAll('nav[aria-label]')].find((n) => /breadcrumb|brotkr/i.test(n.getAttribute('aria-label') || ''));
  return {
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
    noindex: /noindex/i.test(document.querySelector('meta[name="robots"]')?.getAttribute('content') || ''),
    ausBaum: !!nav?.hasAttribute('data-seitenpfad'),
    eigenstaendig: nav?.getAttribute('data-eigenstaendig') || '',
    stufen: nav
      ? [...nav.querySelectorAll('li')].map((li) => ({
          name: (li.querySelector('a, [aria-current]') || li).textContent?.trim() || '',
          href: li.querySelector('a')?.getAttribute('href') || null,
        }))
      : null,
  };
}

/**
 * @param {string} pfad Adresse der Seite
 * @param {ReturnType<typeof breadcrumbLesen>} b
 * @param {(href: string) => Promise<boolean>} gibtEs
 */
export async function breadcrumbBefunde(pfad, b, gibtEs) {
  const teile = pfad.split(/[?#]/)[0].split('/').filter(Boolean);
  if (!b.stufen) return teile.length > 1 && !b.noindex ? [`ohne-breadcrumb: ${pfad}`] : [];
  const zeilen = [];
  for (const s of b.stufen.slice(1, -1)) {
    if (!s.href || s.href.includes('#')) zeilen.push(`eltern-nur-anker: „${s.name}“ führt auf ${s.href || 'nichts'}`);
    else if (!(await gibtEs(s.href))) zeilen.push(`eltern-fehlt: „${s.name}“ führt auf ${s.href}, die Seite gibt es nicht`);
  }
  if (b.ausBaum && b.stufen.length === 2 && !b.eigenstaendig) zeilen.push(`unbegruendet-flach: ${pfad} hat keine Elternseite und keinen Grund dafür`);
  return zeilen;
}

/**
 * Adresse, unter der ein Breadcrumb-Ziel im Build liegt. Die eigene Domain (aus canonical) wird auf den lokalen Server
 * umgelegt: Eine neue Seite gibt es live noch nicht. `null` = liegt nicht im Build (fremde Seite, mailto, kaputte Adresse).
 * @param {string} href @param {string} seite Adresse der gerade geprüften Seite @param {string} canonical
 */
export function imBuild(href, seite, canonical) {
  if (!URL.canParse(href, seite)) return null;
  const ziel = new URL(href, seite);
  const hier = new URL(seite);
  const domain = (/** @type {URL} */ u) => u.hostname.replace(/^www\./, '');
  const eigene = ziel.origin === hier.origin || (URL.canParse(canonical) && domain(ziel) === domain(new URL(canonical)));
  return eigene && /^https?:$/.test(ziel.protocol) ? hier.origin + ziel.pathname + ziel.search : null;
}
