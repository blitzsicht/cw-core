# iPhone-Mailprofile

Je Person ein Apple-Konfigurationsprofil (`.mobileconfig`, Payload `com.apple.mail.managed`) mit Server,
Ports und Benutzername, **ohne Passwort**. Ausgeliefert wird es über die Website des Kunden, neben den
Seiten der E-Mail-Signatur unter `public/email/`. Die Mitarbeiterin tippt nur ihr Passwort.

## Warum so

- iOS kennt viele Anbieter nicht (STRATO zum Beispiel), rät Servernamen und wartet auf Timeouts. Ein
  Profil legt das Konto direkt an.
- Ein Profil mit Passwort auf einer Website wäre ein Zugang für jeden, der den Link kennt. Ohne Passwort
  verrät es nur Adresse und Server. Das Passwort geht getrennt raus, als Einmal-Link
  (`op item share <eintrag> --view-once`). `--expires-in` dazu lehnt 1Password ab („The expiration cannot
  be set when the share is only one view“, 02.12.2026). Ein Dienstkonto darf gar nicht teilen (403), der
  Link entsteht also im Konto eines Menschen.
- Das Profil zu entfernen löscht das Konto restlos vom iPhone.

## Ablauf

1. **Daten in `persons[]`** (`src/data/site-data.ts` des Kunden), flach:

   ```ts
   {
     slug: 'anna-beispiel',
     name: 'Anna Beispiel',
     email: 'info@beispiel.example',          // Signatur, unverändert
     mailAddress: 'a.beispiel@beispiel.example', // Absender im Profil, darf ein Alias sein
     mailLogin: 'anna.beispiel@beispiel.example', // Login am Server, ohne Angabe = mailAddress
     mailProvider: 'strato',                  // Schlüssel aus providers.json
   },
   ```

   Flach, weil `read-customer-data.py` verschachtelte Objekte plattmacht und dabei gleichnamige Felder
   der Person überschreiben würde.

2. **Header-Regel in `vercel.json`** des Kunden, aus `src/templates/vercel.template.json`:

   ```json
   {
     "source": "/email/(.*)\\.mobileconfig",
     "headers": [
       { "key": "Content-Type", "value": "application/x-apple-aspen-config" },
       { "key": "X-Robots-Tag", "value": "noindex, nofollow" },
       { "key": "Cache-Control", "value": "no-store" }
     ]
   }
   ```

   Ohne diesen Typ lädt Safari das Profil nicht. Der Generator bricht ab, wenn keine Regel ohne
   `has`/`missing` den Pfad `/email/<datei>.mobileconfig` trifft.

   Die Regel nicht auf `/email/(.*)` erweitern: Dann bekämen auch die HTML-Seiten den Profil-Typ, und
   Safari böte sie als Profil an.

3. **Erzeugen** vom cw-core-Checkout aus, Ziel ist das Kundenrepo (auch ein Worktree):

   ```bash
   pnpm mail:profile --repo <pfad-zum-kundenrepo>     # alle Personen mit mailAddress
   pnpm mail:profile --repo <pfad> --nur anna-beispiel
   ```

   Reproduzierbar mit dem Stand, auf den der Kunde pinnt, aus dem Kundenrepo heraus:

   ```bash
   uv run --with segno python3 node_modules/@cw/core/templates/mail-profile/generate.py bauen --repo .
   ```

   Ergebnis: `public/email/<slug>-<token>.mobileconfig`, `public/email/<slug>-iphone-<token>.html`
   und `mail-profile/manifest.json` (Token je Person, außerhalb von `public/`). Vorher prüft der
   Generator alle Personen und bricht ohne eine geschriebene Datei ab, wenn etwas fehlt: `slug` oder
   `name` fehlt, ein Slug kommt doppelt vor oder endet auf `-iphone`, eine Adresse ist ungültig. Der QR auf der Seite
   braucht `segno`; `pnpm mail:profile` holt es über `uv`. Ohne `segno` fehlt der QR, und die
   Computer-Box nennt stattdessen die Seitenadresse.

4. **Passwort neu setzen, immer.** Vor jeder Einrichtung bekommt das Postfach beim Anbieter ein neues
   Passwort, auch wenn jemand das alte noch kennen könnte. Den Kunden fragen wir vorher nicht, ob das
   Postfach noch woanders eingerichtet ist. Ein PC oder ein altes Konto auf dem iPhone fragt dann nach
   dem neuen Passwort. Das steht als Hinweis in der Nachricht, nicht als Frage.
   Selbst zurücksetzen können die Nutzer meist nicht: Bei STRATO setzt ein vergessenes Postfach-Passwort
   nur der Kunden-Login neu, also wer das Paket verwaltet. Das neue Passwort erzeugt der Passwortmanager,
   in den Anbieter tippt es ein Mensch.

5. **Login prüfen** mit dem neuen Passwort, bevor jemand installiert. Das iPhone prüft das Passwort
   beim Installieren zwar selbst beim Server (Gerätetest 01.12.2026), ein Fehler fiele dann aber erst
   der Person auf. Die Probe belegt außerdem, dass der Reset gegriffen hat.

   ```bash
   pnpm mail:check <kundenrepo>/public/email/<slug>-<token>.mobileconfig
   OP_BIN=/opt/homebrew/bin/op pnpm mail:check <profil> --op-ref op://<tresor>/<eintrag>/password
   ```

   Gelesen wird das erzeugte Profil (Server, Port, Benutzer), nicht `providers.json`. Kein Versand.
   Mit Bedacht: Jeder Lauf mit falschem Passwort ist ein Fehlversuch am echten Server.

6. **Bauen und deployen** im Kundenrepo (`pnpm build`, der CSP-Check prüft auch `public/email/`).
   Danach `curl -sI https://<domain>/email/<slug>-<token>.mobileconfig` muss
   `content-type: application/x-apple-aspen-config` zeigen.

7. **Nachrichten:** Passwort als Einmal-Link einzeln an die Person, Seiten-Link
   `https://<domain>/email/<slug>-iphone-<token>.html` mit dem Hinweis „in Safari öffnen, gleich
   installieren“. Reset und Nachrichten am selben Tag: Ab dem Reset fragt jedes Gerät mit dem alten
   Passwort nach dem neuen.

## Einzelprofil ohne Kundenrepo

Zum Testen per AirDrop:

```bash
python3 templates/mail-profile/generate.py einzel --name "Anna Beispiel" \
  --adresse anna@beispiel.example --anbieter strato --firma "Beispiel GmbH" \
  --kennung beispiel.example --slug anna-beispiel --aus /tmp/profil
```

Mit derselben `--kennung` (Domain des Kunden) und demselben `--slug` hat es dieselbe Kennung wie das
spätere Profil von der Website. Das ersetzt dann das Testprofil. `--kennung` darf auch die
Website-Adresse sein (`https://www.beispiel.example`); sie wird wie beim Bauen auf die Domain gekürzt.

## Wächter

```bash
python3 templates/mail-profile/generate.py pruefe <kundenrepo>/public/email/*.mobileconfig
```

Exit 1, wenn eine Datei kein gültiges Mail-Profil ist, Benutzer fehlen oder ein Passwort-Schlüssel darin
steht.

## Rückbau

- **Person geht:** Postfach-Passwort beim Anbieter ändern. `mailAddress` aus `persons[]` nehmen (die
  Zeile löschen; auskommentiert zählt sie seit dem Leser-Fix auch nicht mehr), neu erzeugen. Der
  Generator löscht Profil und Seite. Danach deployen.
- **Seiten-Link ist nach außen gelangt:** Token der Person in `mail-profile/manifest.json` löschen, neu
  erzeugen, deployen. Auf der Kundendomain liefert der alte Link dann 404. Ältere Vercel-Deployments
  behalten die Datei unter ihrer festen `*.vercel.app`-Adresse. Erst prüfen:
  `curl -sI <alte-deployment-url>/email/<slug>-<alter-token>.mobileconfig`. Ein 302 auf `vercel.com/sso-api`
  heißt: Deployment-Protection hält sie zurück, nichts zu tun. Nur bei 200 die alten Deployments
  löschen, und das nur nach Rücksprache, weil `vercel rm` auch die Ziele für einen Rollback löscht.
  Das Postfach-Passwort muss nicht geändert werden, das Profil enthält keins.
- **Passwort-Link ist nach außen gelangt:** Postfach-Passwort beim Anbieter ändern, neuen Einmal-Link
  schicken.

## Bekannt

- Das Profil ist unsigniert. iOS zeigt „Nicht signiert“ und einen Warnbildschirm, installiert aber normal.
  Gerätetest 01.12.2026 (iOS 27.2.1): nur das Passwort wird abgefragt und sofort beim IMAP-Server geprüft;
  falsch → erneute Abfrage, nichts installiert. Chrome bietet nur „Speichern“. Ein geladenes, nicht installiertes
  Profil löscht iOS nach 8 Minuten (Apple-Support 102400, nicht gemessen).
- Nur Safari lädt Profile. Andere Browser und Vorschaufenster in Apps tun nichts; die Seite sagt das.
- Die Seite trennt Computer und iPhone ohne Skript per `@media (hover: hover) and (pointer: fine)`:
  am Computer QR oben und die Schritte eingeklappt („Anleitung hier ansehen“), am iPhone umgekehrt. Der QR
  hat weißen Grund und 4 Module Ruhezone; ohne beides stand er im Dunkelmodus schwarz auf Dunkelblau.
  Ein iPad mit Trackpad oder Maus gilt der Weiche als Computer; der Text schickt es zu „Anleitung hier
  ansehen“. Außerhalb der Weiche ist der Schalter `display:none`, sonst fände VoiceOver am iPhone eine
  namenlose Checkbox ohne Wirkung. Beim Drucken stehen die Schritte immer da.
- `robots.txt` sperrt `/email/` (`src/templates/robots.txt.template`). Crawler rufen die Seiten deshalb nie
  ab und sehen weder das Meta-`noindex` noch einen `X-Robots-Tag`-Header. Eine öffentlich verlinkte Adresse
  kann Google ohne Inhalt listen, mit dem Slug der Person im Pfad. Schutz ist das Token: Die Adressen gehen
  nur einzeln an die Person. Ein Header allein ändert daran nichts, erst eine Freigabe in `robots.txt`.
- Nur der Personen-Leser überspringt Kommentare. Firmenname und Website-Adresse liest
  `read-customer-data.py` weiter ohne Kommentarbehandlung: Ein auskommentiertes `// url: …` vor dem
  echten würde Kennung, UUID und Links ändern.
- Firmen-iPhones mit MDM (Apple Business Manager) brauchen eine eigene Payload mit getrennten
  Passwörtern: `OutgoingPasswordSameAsIncomingPassword` greift bei einer Installation ohne Nutzer nicht.

## Anbieter

`providers.json`. Neue Einträge nur mit Messung: TLS-Probe auf Host und Port, Zertifikat gültig, Login
mit echtem Postfach über `pruefen.py`. Nur SSL-Ports auf Ein- und Ausgang (`"ssl": true`, z. B.
993/465). Ein Eintrag mit `"ssl": false` bricht ab, weil ungemessen ist, ob das iPhone dann STARTTLS
spricht oder im Klartext anmeldet.
