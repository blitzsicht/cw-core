#!/usr/bin/env python3
"""Mail-Profile fürs iPhone: Apple-Konfigurationsprofil je Person, ohne Passwort.

Ein Profil (`.mobileconfig`, Payload `com.apple.mail.managed`) trägt Server, Ports
und Benutzernamen. Das Passwort fragt das iPhone bei der Installation ab, es steht in
keiner Datei. Ausgeliefert wird über die Website des Kunden, neben den Seiten der
E-Mail-Signatur unter `public/email/`.

Aufrufe:
  generate.py bauen  --repo <kundenrepo> [--nur <slug>] [--ohne-qr]
      Liest persons[] aus src/data/site-data.ts (über read-customer-data.py). Für jede
      Person mit `mailAddress` und `mailProvider` entstehen:
        public/email/<slug>-<token>.mobileconfig
        public/email/<slug>-iphone-<token>.html   (Anleitung, Button, QR am Computer)
      Token je Person in mail-profile/manifest.json (außerhalb von public/).
      Bricht ab, wenn vercel.json keine Header-Regel für .mobileconfig hat: ohne
      `Content-Type: application/x-apple-aspen-config` lädt Safari das Profil nicht.

  generate.py einzel --name <name> --adresse <adresse> [--login <login>]
                     --anbieter <anbieter> --firma <firma> --kennung <domain>
                     --aus <ordner>
      Ein einzelnes Profil ohne Kundenrepo, etwa zum Testen per AirDrop. --kennung darf
      Domain oder Website-Adresse sein (https://www.… wird wie bei bauen auf die Domain
      gekürzt), damit das Website-Profil das Testprofil später ersetzt.

  generate.py pruefe <datei.mobileconfig> ...
      Wächter: Exit 1, wenn eine Datei kein gültiges Mail-Profil ist oder ein
      Passwort-Schlüssel darin steht.

Felder in persons[] (flach, weil read-customer-data.py verschachtelte Objekte
plattmacht):
  mailAddress   Absenderadresse im Profil (darf ein Alias sein)
  mailLogin     Benutzername am Server (ohne Angabe: mailAddress)
  mailProvider  Schlüssel aus providers.json, z. B. "strato"

Nur Anbieter mit SSL auf Ein- und Ausgang (z. B. 993/465). Ein Eintrag mit "ssl": false
bricht ab: Was das iPhone bei UseSSL=false tut (STARTTLS oder Klartext), ist ungemessen.

Erst prüfen, dann schreiben: Alle Personen werden geprüft und ihre Profile gebaut, bevor
eine Datei entsteht. Ein Datenfehler hinterlässt keinen halben Lauf.

Exit-Codes: 0 gut, 1 Daten oder Wächter rot, 2 Aufruf falsch.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import io
import json
import plistlib
import re
import secrets
import shutil
import subprocess
import sys
import uuid
from pathlib import Path
from urllib.parse import urlparse

HIER = Path(__file__).resolve().parent
LESER = HIER.parent / "email-signature" / "read-customer-data.py"
INSTALL_CSS = HIER.parent / "email-signature" / "install.css"
PROVIDERS = {k: v for k, v in json.loads((HIER / "providers.json").read_text(encoding="utf-8")).items()
             if not k.startswith("_")}

MIME = "application/x-apple-aspen-config"
# Fester Namensraum: dieselbe Person beim selben Kunden bekommt immer dieselbe UUID.
# Abgeleitet aus Kunde + Slug, nicht aus der Adresse: Wechselt die Absenderadresse
# (Alias ↔ lange Adresse), ersetzt das neue Profil das alte, statt ein zweites
# Konto anzulegen.
NAMENSRAUM = uuid.UUID("f0bde6d9-3679-53cf-b713-7aa43ce20861")
ERLAUBTE_PASSWORT_SCHLUESSEL = {"OutgoingPasswordSameAsIncomingPassword"}
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]*[a-z0-9]$")
ADRESSE_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[a-z]{2,}$", re.I)
TOKEN_RE = r"[0-9a-f]{16}"
ERZEUGT_RE = re.compile(rf"^(?P<slug>[a-z0-9][a-z0-9-]*?)(?:-iphone)?-(?P<token>{TOKEN_RE})\.(?:mobileconfig|html)$")
# So sieht ein erzeugtes Profil auf der Website aus; die Header-Regel muss es treffen.
BEISPIEL_PFAD = "/email/x-0123456789abcdef.mobileconfig"


class Rot(Exception):
    """Daten- oder Wächterfehler: Exit 1 mit Meldung."""


# --------------------------------------------------------------------------- Profil

def passwort_schluessel(obj, pfad=""):
    """Alle Schlüssel mit 'password' im Namen, außer dem erlaubten Schalter."""
    funde = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if "password" in k.lower() and k not in ERLAUBTE_PASSWORT_SCHLUESSEL:
                funde.append(f"{pfad}{k}")
            funde += passwort_schluessel(v, f"{pfad}{k}.")
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            funde += passwort_schluessel(v, f"{pfad}{i}.")
    return funde


def kennung_aus_url(url: str) -> str:
    host = urlparse(url).hostname or ""
    if not host:
        raise Rot(f"keine Domain aus der Website-Adresse lesbar: {url!r}")
    return host.removeprefix("www.")


def kennung_normalisieren(wert: str) -> str:
    """Domain oder Website-Adresse → Domain wie in bauen (klein, ohne www.)."""
    w = wert.strip()
    return kennung_aus_url(w if "://" in w else "https://" + w).lower()


def profil(firma: str, kennung: str, slug: str, name: str, adresse: str, login: str, anbieter: str) -> dict:
    if anbieter not in PROVIDERS:
        raise Rot(f"{slug}: Anbieter {anbieter!r} unbekannt, bekannt sind: {', '.join(sorted(PROVIDERS))}")
    if not SLUG_RE.match(slug):
        raise Rot(f"Slug {slug!r} ist nicht URL-sicher")
    for feld, wert in (("mailAddress", adresse), ("mailLogin", login)):
        if not ADRESSE_RE.match(wert):
            raise Rot(f"{slug}: {feld} {wert!r} ist keine E-Mail-Adresse")
    p = PROVIDERS[anbieter]
    if not (p["imap"].get("ssl") is True and p["smtp"].get("ssl") is True):
        raise Rot(f"{slug}: Anbieter {anbieter!r} ohne SSL auf Ein- oder Ausgang. Unterstützt sind nur SSL-Ports "
                  f"(z. B. 993/465); was das iPhone bei UseSSL=false tut, ist ungemessen.")
    basis = "com.blitzsicht.mail." + re.sub(r"[^a-z0-9]+", "-", kennung.lower()) + "." + slug
    konto = {
        "PayloadType": "com.apple.mail.managed",
        "PayloadVersion": 1,
        "PayloadIdentifier": basis + ".konto",
        "PayloadUUID": str(uuid.uuid5(NAMENSRAUM, f"{kennung}/{slug}/konto")).upper(),
        "PayloadDisplayName": f"E-Mail {adresse}",
        "EmailAccountType": "EmailTypeIMAP",
        "EmailAccountDescription": firma,
        "EmailAccountName": name,
        "EmailAddress": adresse,
        "IncomingMailServerHostName": p["imap"]["host"],
        "IncomingMailServerPortNumber": p["imap"]["port"],
        "IncomingMailServerUseSSL": p["imap"]["ssl"],
        "IncomingMailServerAuthentication": "EmailAuthPassword",
        "IncomingMailServerUsername": login,
        "OutgoingMailServerHostName": p["smtp"]["host"],
        "OutgoingMailServerPortNumber": p["smtp"]["port"],
        "OutgoingMailServerUseSSL": p["smtp"]["ssl"],
        "OutgoingMailServerAuthentication": "EmailAuthPassword",
        # Fehlt der Benutzer für den Ausgang, fragt iOS ihn bei der Installation ab.
        "OutgoingMailServerUsername": login,
        # Eine einzige Passwortabfrage für Eingang und Ausgang.
        "OutgoingPasswordSameAsIncomingPassword": True,
        "PreventMove": False,
        "PreventAppSheet": False,
        "SMIMEEnabled": False,
    }
    gesamt = {
        "PayloadType": "Configuration",
        "PayloadVersion": 1,
        "PayloadIdentifier": basis,
        "PayloadUUID": str(uuid.uuid5(NAMENSRAUM, f"{kennung}/{slug}/profil")).upper(),
        "PayloadDisplayName": f"E-Mail {firma}",
        "PayloadDescription": (f"Richtet das Postfach {adresse} in der Mail-App ein. Das Passwort fragt das "
                               f"iPhone bei der Installation ab, es steht nicht in diesem Profil."),
        "PayloadOrganization": firma,
        "PayloadRemovalDisallowed": False,
        "PayloadContent": [konto],
    }
    funde = passwort_schluessel(gesamt)
    if funde:  # kann nur durch eine Code-Änderung passieren; der Wächter bleibt trotzdem
        raise Rot(f"{slug}: Passwort-Schlüssel im Profil: {', '.join(funde)}")
    return gesamt


def profil_bytes(d: dict) -> bytes:
    return plistlib.dumps(d, fmt=plistlib.FMT_XML, sort_keys=True)


def pruefe_datei(pfad: Path) -> list[str]:
    """Fehler eines vorhandenen Profils; leere Liste = in Ordnung."""
    try:
        d = plistlib.loads(pfad.read_bytes())
    except Exception as e:  # noqa: BLE001 - jede Lesestörung ist ein Befund
        return [f"nicht lesbar ({e.__class__.__name__}: {e})"]
    fehler = []
    if d.get("PayloadType") != "Configuration":
        fehler.append("PayloadType ist nicht 'Configuration'")
    konten = [c for c in d.get("PayloadContent", []) if c.get("PayloadType") == "com.apple.mail.managed"]
    if not konten:
        fehler.append("kein Payload com.apple.mail.managed")
    for c in konten:
        for k in ("IncomingMailServerUsername", "OutgoingMailServerUsername", "EmailAddress"):
            if not c.get(k):
                fehler.append(f"{k} fehlt (iOS fragt dann danach)")
    for f in passwort_schluessel(d):
        fehler.append(f"Passwort-Schlüssel {f}")
    return fehler


# --------------------------------------------------------------------------- Kundenrepo

def kunde_lesen(repo: Path) -> tuple[dict, list[dict]]:
    def lauf(*extra):
        r = subprocess.run([sys.executable, str(LESER), str(repo), *extra],
                           capture_output=True, text=True)
        if r.returncode != 0:
            raise Rot(f"read-customer-data.py: {r.stderr.strip() or r.stdout.strip()}")
        return r.stdout
    werte = {}
    for zeile in lauf().splitlines():
        m = re.match(r'^export (\w+)="(.*)"$', zeile)
        if m:
            werte[m.group(1)] = re.sub(r'\\(["`$])', r"\1", m.group(2))
    return werte, json.loads(lauf("--list-persons"))


def quelle_als_regex(source: str) -> re.Pattern | None:
    """Vercel-`source` (path-to-regexp) grob als Regex: :name* → .*, :name+ → .+, :name → [^/]+."""
    muster = re.sub(r":[A-Za-z_]\w*\*", ".*", source)
    muster = re.sub(r":[A-Za-z_]\w*\+", ".+", muster)
    muster = re.sub(r":[A-Za-z_]\w*", "[^/]+", muster)
    try:
        return re.compile(muster)
    except re.error:
        return None


def header_regel_vorhanden(repo: Path) -> bool:
    vj = repo / "vercel.json"
    if not vj.exists():
        return False
    try:
        d = json.loads(vj.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return False
    for regel in d.get("headers", []):
        if regel.get("has") or regel.get("missing"):
            continue  # greift nur unter Bedingungen (Host, Cookie …), nicht für jeden Abruf
        rx = quelle_als_regex(regel.get("source", ""))
        if not (rx and rx.fullmatch(BEISPIEL_PFAD)):
            continue
        for h in regel.get("headers", []):
            if h.get("key", "").lower() == "content-type" and h.get("value", "").strip() == MIME:
                return True
    return False


def manifest_laden(pfad: Path) -> dict:
    if pfad.exists():
        return json.loads(pfad.read_text(encoding="utf-8"))
    return {"_hinweis": ("Token je Person für die Adressen unter public/email/. Token wechseln = alter Link "
                         "wird 404 (generate.py bauen neu laufen lassen und deployen)."),
            "personen": {}}


def qr_svg(url: str) -> str | None:
    try:
        import segno  # pyright: ignore[reportMissingImports]  # nur lokal: uv run --with segno
    except ImportError:
        return None
    buf = io.BytesIO()
    # Heller Grund und Ruhezone von 4 Modulen gehören zum Code: ohne sie stand er im Dunkelmodus
    # schwarz auf #1e293b (1,44:1) und war kaum lesbar.
    # omitsize: viewBox statt fester width/height, sonst skaliert CSS nur den Rahmen und der Code
    # klebt links oben (225 px Code in 240 px Rahmen, rechts und unten 15 px mehr Weiß).
    segno.make(url, error="m").save(buf, kind="svg", scale=5, border=4, dark="#000", light="#fff",
                                    omitsize=True, xmldecl=False, svgns=True, nl=False,
                                    title="QR-Code zu dieser Seite")
    return buf.getvalue().decode("utf-8")


def seite(firma: str, farbe: str, css_v: str, person: dict, datei: str, url: str, qr: str | None,
          anbieter: dict) -> str:
    e = lambda s: html.escape(str(s), quote=True)  # noqa: E731
    # Die Weiche kennt nur das Zeigegerät: ein iPad mit Trackpad landet hier. Darum nennt der Text den Weg
    # fürs iPad mit, statt „nur fürs iPhone“ zu behaupten.
    ipad = ('<p>Auf einem iPad: „Anleitung hier ansehen“ aufklappen und direkt dort einrichten. '
            'Wo die Schritte „iPhone“ sagen, ist das iPad gemeint.</p>')
    if qr:
        computer = (f'<p>Den Code mit der Kamera des iPhones scannen und dort weitermachen.</p>'
                    f'<div class="qr-tafel">{qr}</div>{ipad}')
    else:
        computer = (f'<p>Diese Seite auf dem iPhone in Safari öffnen:</p><p><code>{e(url)}</code></p>{ipad}')
    qr_block = f'<div class="section nur-computer"><h2>Am Computer?</h2>{computer}</div>'
    return f"""<!DOCTYPE html>
<html lang="de"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>E-Mail aufs iPhone — {e(person['name'])}</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/email/install.css?v={css_v}">
<style>:root {{ --primary: {e(farbe)}; --accent: {e(farbe)}; }}
/* a.btn.btn-gross: install.css setzt a.btn (0,1,1), ein blankes .btn-gross (0,1,0) verlor dagegen. */
a.btn.btn-gross {{ display:inline-block; font-size:1.15rem; padding:.9rem 1.4rem; }}
.qr-tafel {{ display:block; width:fit-content; margin:16px auto 0; background:#fff; padding:8px; border-radius:8px; line-height:0; }}
.qr-tafel svg {{ display:block; width:240px; height:240px; }}
table.einst {{ border-collapse:collapse; margin:.5rem 0; }}
table.einst td {{ padding:.25rem .8rem .25rem 0; vertical-align:top; }}
/* Aufklapper in Textfarbe statt Markenfarbe: #d90570 auf #1e293b hatte 2,93:1. */
summary, .aufklapp-knopf {{ color:#111827; font-size:15px; font-weight:600; cursor:pointer; }}
summary::marker {{ color:inherit; }}
/* Der Schalter existiert nur am Computer. Am iPhone ist sein Label ausgeblendet; nur optisch versteckt
   bliebe er für VoiceOver als namenlose Checkbox ohne Wirkung im Weg. */
.aufklapp {{ display:none; }}
.aufklapp-knopf::before {{ content:"▶"; display:inline-block; width:1.15em; font-size:.85em; }}
.aufklapp:checked + .aufklapp-knopf::before {{ content:"▼"; }}
.aufklapp:focus-visible + .aufklapp-knopf {{ outline:2px solid currentColor; outline-offset:3px; }}
@media (prefers-color-scheme: dark) {{ summary, .aufklapp-knopf {{ color:#f1f5f9; }} }}
/* Geräteweiche ohne Skript: Maus = Computer. Dort QR oben, Schritte eingeklappt; am iPhone umgekehrt. */
.nur-computer {{ display:none; }}
@media (hover: hover) and (pointer: fine) {{
  .nur-computer {{ display:block; }}
  .aufklapp {{ display:block; position:absolute; width:1px; height:1px; opacity:0; }}
  .aufklapp:not(:checked) ~ .schritte {{ display:none; }}
}}
/* Ausdruck am Computer: die Schritte immer, den Schalter nie. Steht nach der Weiche, gleiche Spezifität. */
@media print {{
  .schritte {{ display:block !important; }}
  .aufklapp-knopf {{ display:none !important; }}
}}</style>
</head><body>
<div class="wrap">

<h1>E-Mail aufs iPhone — {e(person['name'])}</h1>
<p class="sub">{e(firma)} · Postfach {e(person['mailAddress'])} · dauert 2 Minuten</p>

{qr_block}

<input type="checkbox" id="schritte-zeigen" class="aufklapp">
<label for="schritte-zeigen" class="section aufklapp-knopf nur-computer">Anleitung hier ansehen</label>
<div class="schritte">

<div class="section">
  <h2>1 · Passwort bereitlegen</h2>
  <p>Den Passwort-Link, der einzeln per Nachricht kam, <b>auf diesem iPhone</b> öffnen und das Passwort
  kopieren. Der Link geht nur einmal auf. Das Passwort ist neu, das alte gilt nicht mehr.</p>
  <p>Steht das Postfach schon auf dem iPhone, das alte Konto zuerst löschen: <b>Einstellungen → Apps →
  Mail → Mail-Accounts</b>, das Konto antippen und ganz unten löschen.</p>
</div>

<div class="section">
  <h2>2 · Profil laden</h2>
  <div class="actions"><a class="btn btn-gross" href="/email/{e(datei)}">Mail-Profil laden</a></div>
  <ol>
    <li>Auf „Zulassen“ tippen. Das iPhone meldet „Profil geladen“.</li>
    <li>Bietet das iPhone nur „Speichern“ an oder passiert nichts: diese Seite in <b>Safari</b> öffnen.
    Chrome, andere Browser und Vorschaufenster in Apps laden keine Profile.</li>
  </ol>
  <p>Danach <b>gleich</b> weitermachen: Das iPhone verwirft ein geladenes Profil nach 8 Minuten wieder.</p>
</div>

<div class="section">
  <h2>3 · Installieren</h2>
  <ol>
    <li><b>Einstellungen</b> öffnen. Ganz oben steht „Profil geladen“, antippen.</li>
    <li>Rechts oben „Installieren“, den Code des iPhones eingeben, dann noch zweimal „Installieren“.</li>
    <li>Das iPhone fragt nach dem Passwort: einfügen, „Weiter“. Das iPhone braucht dafür Internet.</li>
    <li>Meldet es „falscher Benutzername und/oder falsches Passwort“: „OK“ und das Passwort noch einmal
    einfügen. Eingerichtet wird erst mit dem richtigen Passwort.</li>
    <li>„Fertig“. Die Mails stehen in der Mail-App unter „{e(firma)}“.</li>
  </ol>
  <p>Das iPhone zeigt beim Profil „Nicht signiert“ und warnt vor einem unsignierten Profil. Das steht bei
  jedem Profil ohne digitale Unterschrift;
  dieses kommt von {e(urlparse(url).hostname or '')}.</p>
</div>
</div>

<div class="section">
  <details>
    <summary>Von Hand einrichten, falls das Profil nicht geht</summary>
    <table class="einst">
      <tr><td>Art</td><td>IMAP</td></tr>
      <tr><td>E-Mail</td><td>{e(person['mailAddress'])}</td></tr>
      <tr><td>Benutzername</td><td>{e(person['mailLogin'])}</td></tr>
      <tr><td>Eingang</td><td>{e(anbieter['imap']['host'])}, Port {e(anbieter['imap']['port'])}, SSL an</td></tr>
      <tr><td>Ausgang</td><td>{e(anbieter['smtp']['host'])}, Port {e(anbieter['smtp']['port'])}, SSL an</td></tr>
      <tr><td>Passwort</td><td>das aus dem Passwort-Link, für Eingang und Ausgang</td></tr>
    </table>
  </details>
  <details>
    <summary>Wieder entfernen</summary>
    <p>Einstellungen → Allgemein → VPN und Geräteverwaltung → „E-Mail {e(firma)}“ → „Profil entfernen“.
    Das Konto verschwindet vom iPhone, die Mails bleiben im Postfach.</p>
  </details>
</div>

<p class="sub">Eingerichtet von Blitzsicht für {e(firma)}.</p>
</div>
</body></html>
"""


def vorpruefen(personen: list[dict], firma: str, kennung: str) -> list[tuple[dict, dict]]:
    """Alle Personen mit mailAddress prüfen und ihre Profile bauen, bevor etwas geschrieben wird."""
    gesehen: set[str] = set()
    fertig = []
    for nr, p in enumerate(personen, 1):
        slug = p.get("slug") or ""
        if not slug:
            raise Rot(f"Person {nr} ({p.get('mailAddress')}): slug fehlt")
        if not p.get("name"):
            raise Rot(f"{slug}: name fehlt")
        if not p.get("mailProvider"):
            raise Rot(f"{slug}: mailAddress ohne mailProvider")
        if slug.endswith("-iphone"):
            # <slug>-<token>.mobileconfig sähe sonst aus wie die Seite einer anderen Person,
            # und das Aufräumen löschte die Dateien.
            raise Rot(f"{slug}: Slug darf nicht auf -iphone enden")
        if slug in gesehen:
            raise Rot(f"{slug}: Slug doppelt in persons[]")
        gesehen.add(slug)
        login = p.get("mailLogin") or p["mailAddress"]
        person = {**p, "mailLogin": login}
        d = profil(firma, kennung, slug, p["name"], p["mailAddress"], login, p["mailProvider"])
        fertig.append((person, d))
    return fertig


def bauen(repo: Path, nur: str | None, ohne_qr: bool) -> int:
    repo = repo.resolve()
    if not (repo / "src" / "data" / "site-data.ts").exists():
        raise Rot(f"{repo}: keine src/data/site-data.ts, kein Kundenrepo")
    if not header_regel_vorhanden(repo):
        raise Rot(f"{repo / 'vercel.json'}: Header-Regel fehlt. Nötig ist ein Eintrag unter \"headers\" mit "
                  f"\"source\": \"/email/(.*)\\\\.mobileconfig\" und Content-Type {MIME} "
                  f"(Vorlage: src/templates/vercel.template.json). Ohne sie lädt Safari das Profil nicht.")
    werte, personen = kunde_lesen(repo)
    firma = werte.get("COMPANY_NAME") or werte.get("CUSTOMER_NAME") or ""
    url_basis = (werte.get("CUSTOMER_URL") or "").rstrip("/")
    if not firma or not url_basis:
        raise Rot("Firmenname oder Website-Adresse fehlen in site-data.ts")
    kennung = kennung_aus_url(url_basis)
    farbe = werte.get("COLOR_PRIMARY") or "#000000"

    # Erst alle prüfen und bauen, dann schreiben (auch bei --nur alle, damit doppelte Slugs auffallen).
    fertig = vorpruefen([p for p in personen if p.get("mailAddress")], firma, kennung)
    if nur:
        fertig = [(p, d) for p, d in fertig if p["slug"] == nur]
        if not fertig:
            raise Rot(f"keine Person {nur!r} mit mailAddress in persons[]")

    ziel = repo / "public" / "email"
    ziel.mkdir(parents=True, exist_ok=True)
    css = ziel / "install.css"
    if not css.exists():
        shutil.copyfile(INSTALL_CSS, css)
    css_v = hashlib.sha256(css.read_bytes()).hexdigest()[:8]

    mpfad = repo / "mail-profile" / "manifest.json"
    manifest = manifest_laden(mpfad)
    eintraege = manifest.setdefault("personen", {})

    geschrieben = []
    for person, d in fertig:
        slug = person["slug"]
        token = eintraege.setdefault(slug, {}).get("token")
        if not (token and re.fullmatch(TOKEN_RE, token)):
            token = secrets.token_hex(8)
            eintraege[slug]["token"] = token
        datei = f"{slug}-{token}.mobileconfig"
        seiten_datei = f"{slug}-iphone-{token}.html"
        seiten_url = f"{url_basis}/email/{seiten_datei}"
        qr = None if ohne_qr else qr_svg(seiten_url)
        (ziel / datei).write_bytes(profil_bytes(d))
        (ziel / seiten_datei).write_text(
            seite(firma, farbe, css_v, person, datei, seiten_url, qr, PROVIDERS[person["mailProvider"]]),
            encoding="utf-8")
        geschrieben.append((slug, seiten_url, qr is not None))

    # Veraltete Erzeugnisse entfernen (Token gewechselt, Person ohne mailAddress).
    # Bei --nur bleiben die anderen Personen unberührt.
    aktiv = {(s, eintraege[s]["token"]) for s, _, _ in geschrieben}
    aktive_slugs = {p["slug"] for p in personen if p.get("mailAddress")}
    entfernt = []
    for f in sorted(ziel.iterdir()):
        m = ERZEUGT_RE.match(f.name)
        if not m:
            continue
        s, t = m.group("slug"), m.group("token")
        if nur and s != nur:
            continue
        if (s, t) not in aktiv:
            f.unlink()
            entfernt.append(f.name)
    for s in list(eintraege):
        if s not in aktive_slugs:
            del eintraege[s]

    mpfad.parent.mkdir(parents=True, exist_ok=True)
    mpfad.write_text(json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")

    for slug, url, hat_qr in geschrieben:
        print(f"✓ {slug}: {url}" + ("" if hat_qr else "  (ohne QR: segno fehlt oder --ohne-qr)"))
    for name in entfernt:
        print(f"− entfernt: public/email/{name}")
    print(f"{len(geschrieben)} Profil(e) geschrieben, {len(entfernt)} veraltete Datei(en) entfernt.")
    return 0


def einzel(a) -> int:
    login = a.login or a.adresse
    slug = a.slug or re.sub(r"[^a-z0-9]+", "-", a.name.lower()).strip("-")
    d = profil(a.firma, kennung_normalisieren(a.kennung), slug, a.name, a.adresse, login, a.anbieter)
    aus = Path(a.aus)
    aus.mkdir(parents=True, exist_ok=True)
    pfad = aus / f"{slug}.mobileconfig"
    pfad.write_bytes(profil_bytes(d))
    print(f"✓ {pfad}")
    return 0


def pruefe(dateien: list[str]) -> int:
    if not dateien:
        print("pruefe: keine Datei angegeben", file=sys.stderr)
        return 2
    rot = 0
    for name in dateien:
        fehler = pruefe_datei(Path(name))
        if fehler:
            rot += 1
            print(f"ROT {name}: " + "; ".join(fehler))
        else:
            print(f"GRÜN {name}")
    print(f"{len(dateien)} geprüft, {rot} rot.")
    return 1 if rot else 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Mail-Profile fürs iPhone (ohne Passwort)")
    sub = ap.add_subparsers(dest="befehl", required=True)
    b = sub.add_parser("bauen")
    b.add_argument("--repo", required=True)
    b.add_argument("--nur")
    b.add_argument("--ohne-qr", action="store_true")
    e = sub.add_parser("einzel")
    for f in ("--name", "--adresse", "--anbieter", "--firma", "--kennung", "--aus"):
        e.add_argument(f, required=True)
    e.add_argument("--login")
    e.add_argument("--slug")
    p = sub.add_parser("pruefe")
    p.add_argument("dateien", nargs="*")
    a = ap.parse_args(argv)
    try:
        if a.befehl == "bauen":
            return bauen(Path(a.repo), a.nur, a.ohne_qr)
        if a.befehl == "einzel":
            return einzel(a)
        return pruefe(a.dateien)
    except Rot as fehler:
        print(f"ROT: {fehler}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
