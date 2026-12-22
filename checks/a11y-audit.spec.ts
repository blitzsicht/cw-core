import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Relativ navigieren — die Basis-URL kommt aus der Playwright-Config
// (`use.baseURL`), genau wie in mobile-audit.spec.ts. Vorher stand hier
// `https://blitzsicht.com` fest verdrahtet: der Test mass damit IMMER
// Produktion statt des Builds, gegen den er lief. Ein PR mit neuer
// Regression kam gruen durch, ein PR der eine behob fiel rot durch.
// Fuer Laeufe gegen Produktion: playwright.live.config.ts (LIVE_URL).
// Seiten kommen aus der Sitemap des Builds, nicht aus einer gepflegten Liste —
// dieselbe Lücke wie beim mobile-audit. Siehe tests/seiten.ts.
import { seitenAusBuild } from './seiten';
import { formularKontrastBefunde, unterSchwelle, WEISS_AUF_WEISS, LESBAR } from './formular-kontrast.mjs';
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { unentscheidbareKontraste, kurzfassung, zusammenfassungsZeile, zumErstenMal, PSEUDO_BLASS, ECHT_BLASS } from './kontrast-unentscheidbar.mjs';

const PAGES = seitenAusBuild();

for (const route of PAGES) {
  test(`a11y ${route}`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 15_000 });

    await page.addStyleTag({
      // Einblendungen in ihren ENDZUSTAND zwingen, nicht nur beschleunigen.
      //
      // `transition-duration: 0s` nimmt der Einblendung das Tempo, aber nicht den
      // Startzustand: cw-core-Seiten verstecken [data-reveal] per
      // `opacity: 0; transform: translateY(30px) skewX(-2deg)`, bis ein
      // IntersectionObserver `.is-visible` setzt. Ein skewX verbreitert die
      // Bounding-Box um rund `Hoehe x tan(2deg)` — bei einer 200 px hohen Kachel
      // etwa 7 px. Ob der Observer beim Messen schon gefeuert hat, ist ein Rennen,
      // und der Guard urteilte deshalb bei gleichem Eingang unterschiedlich:
      // customer-gympanzen, derselbe Commit, drei Laeufe — gruen, gruen, rot
      // (/club/, 7,3 px), nach der Umstellung auf `load` + fonts.ready dann
      // rot, gruen, gruen.
      //
      // Gemessen wird der Zustand, den ein Besucher sieht, wenn die Seite steht —
      // und dann sind die Einblendungen durch.
      content: `
        *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }
        [data-reveal] { opacity: 1 !important; transform: none !important; }
      `,
    });

    // Auf den fertigen Zustand warten — sonst flackert der Guard.
    //
    // Bei `domcontentloaded` laufen Schriften und Bilder noch. Ob das Layout beim
    // Messen schon steht, ist damit ein Rennen, und der Guard entscheidet mal so,
    // mal so. Belegt am 28.08.2026 an customer-gympanzen: DERSELBE Commit, drei
    // Laeufe hintereinander — gruen, gruen, rot (/club/, 7,3 px ueber). Ein
    // blockierender Gate, der bei gleichem Eingang unterschiedlich urteilt, wird
    // weggeklickt; genau so ist der Vorgaenger-Guard hier gestorben (330 Laeufe
    // seit dem 26.04.2026, kein einziger gruen).
    //
    // Gemessen wird deshalb der gesetzte Zustand: das, was ein Besucher sieht,
    // wenn die Seite fertig ist. Dauerhafte Ueberstaende faengt das unveraendert
    // — nachgemessen an gottl-richter-gomeier, wo der Befund mit fonts.ready
    // bestehen blieb (797 px), weil er eben nicht vom Laden abhing.
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();

    const critical = results.violations.filter(v => v.impact === 'critical');
    const serious  = results.violations.filter(v => v.impact === 'serious');
    const moderate = results.violations.filter(v => v.impact === 'moderate');

    if (results.violations.length > 0) {
      console.log(`\n[${route}] ${results.violations.length} violations:`);
      for (const v of results.violations) {
        console.log(`  [${v.impact}] ${v.id}: ${v.description}`);
        for (const node of v.nodes.slice(0, 2)) {
          console.log(`    → ${node.target.join(', ')}`);
          if (node.failureSummary) console.log(`      ${node.failureSummary.split('\n')[0]}`);
        }
      }
    }

    // Unentscheidbare Kontraste (blitzsicht-ops#1475): Kann axe den Kontrast nicht entscheiden (Verlauf, Emoji,
    // Hintergrund aus ::before), steht der Knoten in `incomplete` statt in `violations`, und das Gate sah ihn nie.
    // Gezählt je Grund, als Annotation und im Log, nie rot (Entscheidung 22.12.2026: Emojis bleiben für axe immer
    // unentscheidbar). Steht VOR den expect-Zeilen, auch vor der Skip-Link-Paarung, damit die Zahl auch auf einer
    // roten Seite erscheint (Review 2 von #327, Befund 2).
    // Zähllogik, Gründe und Fixtures: kontrast-unentscheidbar.mjs; Gegenprobe am Ende dieser Datei.
    const unentscheidbar = unentscheidbareKontraste(results);
    if (unentscheidbar.anzahl > 0) {
      console.log(`\n[${route}] ${unentscheidbar.anzahl} Kontraststellen für axe unentscheidbar:`);
      for (const e of unentscheidbar.jeGrund) console.log(`  ${e.grund} ${e.anzahl}: ${e.beispiele.join(' | ')}`);
      test.info().annotations.push({ type: 'kontrast-unentscheidbar', description: `${route}: ${kurzfassung(unentscheidbar)}` });
      // Sichtbar auf der Laufseite: der Reporter `github` zeigt Annotationen nicht, der Schritt ist meist
      // continue-on-error (Review #327). Nur im ersten Versuch, der hier ankommt, sonst stünde eine Seite mit
      // Wiederholung doppelt da (Marker statt `retry === 0`, Review 2 von #327). Reine Emoji-Seiten: keine Zeile.
      const zusammenfassung = process.env.GITHUB_STEP_SUMMARY;
      const zeile = zusammenfassungsZeile(test.info().project.name, route, unentscheidbar);
      if (zusammenfassung && zeile
        && zumErstenMal(join(test.info().project.outputDir, '.kontrast-zusammenfassung'), `${test.info().project.name} ${route}`)) {
        appendFileSync(zusammenfassung, zeile);
      }
    }

    // Skip-Link-Paarung auf JEDER Seite (Review nach dem Merge von #217, Befunde 1 und 2): Der Link kommt aus
    // BaseLayout, das Ziel main#inhalt nur aus LandingPage und ContentPage. Seiten mit BaseLayout direkt hatten
    // mit v0.190.0 einen toten ersten Tab-Stop (live 05.11.2026: blitzsicht /report/, /fix/, /danke/), und die
    // Probe an PAGES[0] unten sah das nicht. Seit v0.192.0 rendert BaseLayout den Link nur mit Ziel; hier wird
    // das je Seite gemessen, auch gegen eigene Layouts. Eine Seite OHNE Link ist kein Fehler, nur eine Annotation:
    // der Paket-Pin kann hinter dem Guard-Pin liegen, und eigene Layouts (gympanzen, href="#main") haben keinen
    // cw-core-Link.
    const skip = await page.evaluate(() => ({
      links: document.querySelectorAll('a.skip-link[href="#inhalt"]').length,
      ziele: document.querySelectorAll('#inhalt').length,
    }));
    if (skip.links === 0) {
      test.info().annotations.push({ type: 'skip-link', description: `${route}: kein Skip-Link im Build` });
    } else {
      expect(skip.ziele, `${route}: ${skip.links} Skip-Link(s) auf #inhalt, aber ${skip.ziele} Ziel(e) im Dokument — toter erster Tab-Stop`).toBe(1);
    }

    expect(critical, `${route}: ${critical.length} critical a11y violations: ${critical.map(v => v.id).join(', ')}`).toHaveLength(0);
    expect(serious, `${route}: ${serious.length} serious a11y violations: ${serious.map(v => v.id).join(', ')}`).toHaveLength(0);
    // moderate + minor logged but not failing

    // Formularkontrast (blitzsicht-ops#1055 A2): Eingabetext und Placeholder jedes sichtbaren
    // Felds gegen den effektiven Hintergrund. axe sieht das nicht — ein leeres Feld hat keinen
    // Textknoten, der Placeholder ist ein Pseudo-Element. Soft-Start: Befund als Annotation und
    // im Log; rot erst mit STRICT_FORMULAR_KONTRAST=1 (Flottenmessung vor dem Umschalten,
    // Muster ops#1053). Messlogik und Fixtures: formular-kontrast.mjs.
    const formular = await page.evaluate(formularKontrastBefunde);
    const schlecht = unterSchwelle(formular, 4.5);
    if (schlecht.length > 0) {
      console.log(`\n[${route}] ${schlecht.length} Formularfelder unter 4,5:1:`);
      for (const b of schlecht) {
        console.log(`  ${b.feld}: Text ${b.text} = ${b.textKontrast}:1`
          + (b.placeholder ? `, Placeholder ${b.placeholder} = ${b.placeholderKontrast}:1` : '')
          + ` auf ${b.hintergrund}`);
      }
      test.info().annotations.push({
        type: 'formular-kontrast',
        description: `${route}: ${schlecht.map((b) => `${b.feld} ${b.textKontrast}/${b.placeholderKontrast ?? '-'}`).join(', ')}`,
      });
    }
    if (process.env.STRICT_FORMULAR_KONTRAST === '1') {
      expect(schlecht, `${route}: ${schlecht.length} Formularfelder unter 4,5:1: ${schlecht.map((b) => b.feld).join(', ')}`).toHaveLength(0);
    }
  });
}

// Skip-Link (cw-core #216, Bake-off 05.11.2026 F-007 an haarwerk): der erste Tab-Stop ist der Link
// „Zum Inhalt springen", Enter setzt den Fokus auf <main id="inhalt" tabindex="-1">. Geprüft an der ERSTEN Seite
// des Builds, die den Link trägt — nicht blind an PAGES[0] (Review nach dem Merge von #217, Befund 3): der
// Guard-Pin im site-checks-Workflow läuft dem Paket-Pin des Kunden voraus, ein Build ohne Link (Paket < v0.190.0
// oder eigenes Layout) wird übersprungen und nicht rot (Memory „Neuer Guard blockt seinen eigenen Rollout“). Die
// Paarung Link⇔Ziel prüft der a11y-Test oben auf jeder Seite.
// Negativproben (gemessen 05.11.2026 am haarwerk-Build, nachgefahren am examples-Build): Link aus dem gebauten
// HTML entfernt → übersprungen mit Grund; tabindex="-1" aus main entfernt → Enter setzt keinen Fokus, Test rot;
// unverändert grün.
if (PAGES.length > 0) {
  test('skip-link: erster Tab-Stop und Enter auf main#inhalt', async ({ page }) => {
    let probe: string | null = null;
    for (const route of PAGES) {
      await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      if ((await page.locator('a.skip-link[href="#inhalt"]').count()) > 0) { probe = route; break; }
    }
    test.skip(probe === null, `kein a.skip-link in ${PAGES.length} Seiten des Builds (Paket-Pin < v0.190.0 oder eigenes Layout)`);
    await page.goto(probe!, { waitUntil: 'load', timeout: 15_000 });
    await page.keyboard.press('Tab');
    const erster = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? { tag: el.tagName, href: el.getAttribute('href') } : null;
    });
    expect(erster, 'erster Tab-Stop muss der Skip-Link (a[href="#inhalt"]) sein').toEqual({ tag: 'A', href: '#inhalt' });
    await page.keyboard.press('Enter');
    const ziel = await page.evaluate(() => document.activeElement?.id ?? '');
    expect(ziel, 'Enter auf dem Skip-Link muss den Fokus auf main#inhalt setzen').toBe('inhalt');
  });
}

// Gegenprobe des Messers im selben Lauf: der echte Fehlerfall muss melden, der Fix nicht.
// Ohne diese Probe wäre ein Guard, der nie rot wird, von einem Guard, der misst, nicht zu
// unterscheiden (claim-verification, Kurztest 3).
test('formular-kontrast: Fixture weiß-auf-weiß meldet, Fixture lesbar nicht', async ({ page }) => {
  await page.setContent(WEISS_AUF_WEISS);
  const kaputt = unterSchwelle(await page.evaluate(formularKontrastBefunde));
  expect(kaputt.length, 'Fehlerfall muss melden').toBe(2);
  await page.setContent(LESBAR);
  const heil = unterSchwelle(await page.evaluate(formularKontrastBefunde));
  expect(heil, 'Fix darf nichts melden').toHaveLength(0);
});

// Gegenprobe zu den unentscheidbaren Kontrasten (blitzsicht-ops#1475): derselbe blasse Text, einmal auf einem
// Hintergrund aus ::before (axe kann nicht entscheiden → Warnung), einmal auf dem Element selbst (Verstoß wie
// bisher). Kippt der erste Fall, hat sich axe geändert und das Gate muss neu kalibriert werden; zählt die
// Messung nichts, wäre die Warnung oben stumm, ohne dass es jemand merkt.
// Gemessen 22.12.2026 mit axe-core 4.13.0: ::before 0 Verstöße und 5 × pseudoContent, echtes Element 5 Verstöße.
// Die Probe läuft auch in den Kundenläufen mit (wie die formular-kontrast-Fixture oben). Sie hängt nur am axe aus
// checks/pnpm-lock.yaml, den cw-core-CI und Kundenläufe gleich mit --frozen-lockfile installieren (Chromium kommt per
// `playwright install` in der Revision, die das dort exakt gepinnte @playwright/test 1.62.1 festlegt): ist sie im
// cw-core-CI vor dem Tag grün, ist sie es beim Kunden auch. Rot wird sie erst mit einem neuen axe-Stand in cw-core.
test('kontrast-unentscheidbar: ::before-Hintergrund warnt, echtes Element ist Verstoß', async ({ page }) => {
  const messen = async (html: string) => {
    await page.setContent(html);
    const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    return { verstoesse: r.violations.flatMap((v) => v.nodes).length, befund: unentscheidbareKontraste(r) };
  };
  const pseudo = await messen(PSEUDO_BLASS);
  expect(pseudo.verstoesse, '::before-Hintergrund: axe meldet keinen Verstoß, das ist die Lücke').toBe(0);
  expect(kurzfassung(pseudo.befund), '::before-Hintergrund: fünf unentscheidbare Stellen mit Grund').toBe('5 (pseudoContent 5)');
  const echt = await messen(ECHT_BLASS);
  expect(echt.verstoesse, 'Hintergrund am Element: fünf Verstöße wie bisher').toBe(5);
  expect(echt.befund.anzahl, 'Hintergrund am Element: nichts unentscheidbar').toBe(0);
});
