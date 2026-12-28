# Optional Features — cw-core

Zusatzfunktionen und was sie leisten. Nicht jede ist abgeschaltet: llms.txt entsteht mit `ai-discovery` immer.

## llms.txt / llms-full.txt — `integrations/ai-discovery`

**Status:** entsteht bei jedem Build mit `ai-discovery`. Kein Hebel für Suche oder KI-Antworten.

**Was es macht:** Generiert `/llms.txt` und `/llms-full.txt` aus `site-data.ts`
nach dem [llmstxt.org-Spec](https://llmstxt.org/).

**Einbindung:**

```typescript
// astro.config.ts
import aiDiscovery from '@cw/core/integrations/ai-discovery';

export default defineConfig({
  integrations: [
    aiDiscovery({
      siteData: () => import('./src/data/site-data').then((m) => m.siteData),
      faqs: (s) => s.faqs,
      services: (s) => s.leistungen,
    }),
  ],
});
```

### Was die Datei nicht leistet

Google schreibt im [Leitfaden zu KI-Funktionen](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
(Stand 02.12.2026) über llms.txt: „Doing so will neither harm nor help your site's visibility or rankings in Google Search, as Google
Search ignores them.“ Die Bing-Richtlinien nennen die Datei nicht. Wir verkaufen sie deshalb nicht und führen sie in keinem Bericht
als Maßnahme. Sie bleibt für Agenten, die sie von sich aus lesen.

### Cleanup bestehender llms.txt

Plan-Phase 0 (Audit) erkennt Bestand via `aiCargoCultCheck`. **Kein Auto-Cleanup** — User entscheidet pro Customer.

## Hreflang Multi-Language

**Status:** opt-in via `ai-discovery`-Integration mit `languages`-Param.

```typescript
aiDiscovery({
  siteData: () => ...,
  languages: ['de', 'en'], // generiert /llms-de.txt, /llms-en.txt
}),
```

Aktuell nur 1 Customer (blitzsicht) mit Multi-Language. Default off.

## Plausible Analytics Custom Events

`components/analytics/Plausible.astro` lädt Plausible-Tracker. Custom Events
können via `data-cta="..."` Attribute getriggert werden — Default-Pattern für
CTA-Buttons.

**Anti-Pattern:** Custom-Events für jede Page-Interaction. Plausible ist
DSGVO-konform genau weil es **wenige** Events tracked.

## Verwandte Dokumentation

- [google-ai-guide-compliance.md](./google-ai-guide-compliance.md) — was wir machen / nicht machen
- [bing-indexnow.md](./bing-indexnow.md): Änderungen an Bing melden
- [non-commodity-content-guide.md](./non-commodity-content-guide.md): Bausteine für eigene Inhalte
