# CLAUDE.md — cw-core

## Zweck
Geteilte Astro-Komponenten, Layouts, Styles und Manifest-Schema für alle Blitzsicht-Customer-Websites. Wird als `@cw/core` von `customer-*` Repos importiert.

## Stack
- Astro 5
- TypeScript
- Tailwind CSS v4 (`@theme` Tokens)
- Zod (Manifest-Schema)

## Hard Rules (non-negotiable)

### Customer-Repos sind dumm
Customer-Repos enthalten keine UI-Logik. Alles UI kommt aus `@cw/core`.
Detail: `customer-websites/learnings/no-custom-components-in-customer-repos.md` (gesynct in jedes Customer-`MEMORY.md`).
Audit: `/cw-component-audit` (siehe `.claude/commands/cw-component-audit.md`).

Bei jedem Code-Vorschlag, der in einem Customer-Repo eine eigene Komponente, einen `<style>`-Block > 20 LOC oder Inline-Styles erzeugt: **STOP**. Frage, ob die Abstraktion nach cw-core gehört.

## Konventionen
- **API-Stabilität:** Breaking Changes zuerst über Major-Bump, mindestens 1 Customer-Site testen
- **Tailwind:** Nur Tokens via `@theme` definieren, Customer-Sites überschreiben sie
- **Komponenten:** Headless first — jeder Customer kann via Slots/Props anpassen
- **Manifest-Schema:** Source of Truth, generiert TypeScript-Typen

## Wichtige Pfade
- `src/components/` — wiederverwendbare Astro-Components (Hero, Pakete, Kontaktformular)
- `src/layouts/` — BaseLayout, LandingPage, ContentPage
- `src/styles/` — `@theme` Tokens, Reset
- `templates/` — Starter-Templates für `@cw/cli`
- `scripts/` — Build-/Sync-Helfer

## Brand-Name-Konvention (SSOT — NIEMALS als Literal)

**`siteData.name` ist die einzige Wahrheitsquelle für den Markennamen.**

Alle anderen Felder (description, tagline, FAQs, Leistungen, robots.txt, llms.txt)
müssen **generisch** formuliert sein — kein Literal-Duplikat des Markennamens.

**Falsch:**
```ts
description: 'Mika Elektrotechnik ist Ihr Elektrofachbetrieb in München.'
```

**Richtig:**
```ts
name: 'Mika Elektrotechnik',
description: 'Ihr Elektrofachbetrieb in München für Privat- und Gewerbekunden.'
```

**Warum:** Bei einer Umbenennung muss nur `siteData.name` geändert werden.
Literal-Duplikate führen zu teuren Multi-File-Aktionen (Vorfall 2026-06-08:
~30 Literale in 13 Dateien bei customer-mika-elektrotechnik).

**Build-time-Guard:** Die ai-discovery-Integration prüft automatisch beim Build
alle Prosa-Felder + `dist/robots.txt` auf Literal-Duplikate und loggt Warnungen.
Option `strictBrandName: true` macht daraus einen Build-Fail.

Vollständige Konvention: `docs/brand-name-convention.md`.

## Häufige Gotchas
- Bei Update: alle Live-Sites der Registry kurz `pnpm build` testen, sonst Drift (Liste: `get_live_customers` in `customer-websites/scripts/lib/active-customers.sh`, nie eine feste Zahl)
- **Containerbreite (Operator 10.12.2026):** Text im `.container` läuft über dessen volle Inhaltsbreite. Kein Baustein setzt `max-width: 42rem`/`60ch` an Text, sondern `var(--text-max, none)`; bewusst schmal nur mit `data-zeilenlaenge="<grund>"`. Wächter: `scripts/textbreite-bausteine.mjs` (in `pnpm test`), Layout-Regel `textbreite`. Inventar: `docs/containerbreite.md`
- **Gestaltung (Operator 23.12.2026):** Karte, Knopf, Kartentitel, Abschnitt und Überfahren nur aus `src/styles/gestaltung.css` (`--karte-innen`, `--ecke`, `--knopf-*`, `--h3-size`, `--abschnitt`). Neue Karten und Knöpfe mit `Karte`, `Knopf`, `KartenRaster` aus `src/components/primitives/`. Nur Anklickbares reagiert beim Überfahren, nichts bewegt sich. Wächter: `scripts/gestaltung-bausteine.mjs`. Regel: `docs/gestaltung.md`
- Tailwind v4 ist breaking gegenüber v3 — keine v3-Klassen verwenden
- DSGVO: keine Google Fonts, keine externen Trackers in Default-Layouts
- **CSP: niemals `'self'` allein in `style-src{,-elem}` oder `script-src{,-elem}` — explicit-domain `https://<domain>` daneben setzen** (siehe `docs/CSP-rationale.md`, Bisection 2026-05-12 auf digital-direkt.com)

## CSP-Test-Protokoll (Pflicht bei jedem CSP-Touch)

Bei jeder Änderung an `src/templates/vercel.template.json` Content-Security-Policy:

1. Lokal mit `pnpm build` validieren — kein JSON-Syntax-Error.
2. Auf 1 Customer-Test-Site deployen (z.B. customer-blitzsicht): vercel.json mit gepatchter CSP, `git push`, ~45s warten.
3. **Browser-Smoke-Test in Edge + Safari** (Inkognito, `Cmd+Shift+R`):
   - Page rendert mit Styles (Hero gerundet, Buttons farbig)
   - DevTools-Konsole: 0 CSP-Violations
   - `securitypolicyviolation`-Listener im Browser-Konsolen-Snippet empfängt nichts
4. **Erst danach** cw-core-Release-Tag, dann Rollout an andere Sites.

**Historisch broken Pattern (Bisection 2026-05-12):**
`'self'` allein in `style-src` oder `style-src-elem` blockt same-origin Stylesheets, obwohl Header byte-clean ASCII gesendet wird. Ursache nicht abschließend identifiziert. Pragma: expliziten Origin neben `'self'` einfügen. Siehe `docs/CSP-rationale.md` für Details.

## Animations-Pipeline (E-Mail-Signaturen)

`templates/email-signature/animate/` rendert animierte Logos als **APNG** (Animated PNG) für E-Mail-Signaturen. Engine: **Motion One** (lokal gepinnt in `vendor/motion.min.js`), Headless-Render via `gstack-browse`, Frame-Assembly via `apngasm`.

**Aktivierung pro Person** (opt-in):
```ts
// customer-X/src/data/site-data.ts
persons: [
  { slug: 'name', name: '...', email: '...', animationEffect: 'shine-sweep' }
]
```

Wert ist `'shine-sweep' | 'fade-reveal' | 'subtle-pulse' | 'color-shift' | 'underline-grow'`. Wer's nicht setzt, bleibt statisch.

**Output:** `customer-X/public/email/logo-light-animated.png` (zusätzlich zu logo-light.png). HTML-Sig referenziert die animated-Variante automatisch.

**Mail-Client-Reality:** Apple Mail / Gmail Web / Thunderbird animieren. Outlook Desktop zeigt das erste Frame als statisches Fallback (per Design — Effekt-Templates starten und enden bei `scale(1)` / `opacity:1` / `width:0`). Realistische Animation-Quote: 40-60% der Empfänger.

**Volldoku:** `templates/email-signature/animate/README.md`.

## Verwandt
- `customer-websites` — Cross-Repo Learnings, Spec-Repo
- `cw-onboarding` — nutzt `cw-core` Templates für neue Kunden
- `customer-*` — die Kundenseiten der Registry (`customer-websites/customer-registry.json`) importieren `@cw/core`

<!-- SILURI-INFRA-SSOT:START (generiert von siluri-infra/scripts/install-pointer.sh) -->
## Infrastruktur-SSOT — Telegram & Co.

Bot-Handles, Chat-IDs, 1Password-Items und wer welchen Bot pollen darf stehen **nicht in
diesem Repo**, sondern zentral in `siluri-infra`:

| Was | Wo |
|---|---|
| Registry (maschinenlesbar) | `siluri-infra/integrations/telegram/bots.yaml` |
| Regeln & Runbooks | `siluri-infra/integrations/telegram/README.md` |
| Senden ohne Token-Wissen | `siluri-infra/integrations/telegram/tg-send.sh <bot-handle> "<text>"` |

Pfad: `$SILURI_INFRA`, sonst `<dieses-repo>/../siluri-infra`.

**Bevor du hier Telegram-Code anfasst:** erst `bots.yaml` lesen. Besonders `polled_by` —
`getUpdates` ist single-consumer, ein zweiter Poller am selben Bot bricht den ersten mit
`409 Conflict`. Neue Bots/Chat-IDs gehören in die Registry, nicht in dieses Repo.
<!-- SILURI-INFRA-SSOT:END -->
