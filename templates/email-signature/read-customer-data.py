#!/usr/bin/env python3
"""Liest customer-X/src/data/site-data.ts + tokens.css → Shell-ENV-Vars.

Usage:
  read-customer-data.py <customer-dir>             # → eval-able shell exports
  read-customer-data.py <customer-dir> --list-persons  # → JSON-Array der persons[]
"""
import sys, re, json
from pathlib import Path

if len(sys.argv) < 2:
    print("Usage: read-customer-data.py <customer-dir> [--list-persons]", file=sys.stderr)
    sys.exit(1)

customer_dir = Path(sys.argv[1])
list_persons_mode = "--list-persons" in sys.argv[2:]
sd_path = customer_dir / "src/data/site-data.ts"
tk_path = None
for p in ["src/styles/tokens.css", "src/styles/global.css", "src/styles/theme.css"]:
    cand = customer_dir / p
    if cand.exists():
        tk_path = cand
        break

content = sd_path.read_text() if sd_path.exists() else ""

def extract_block(name, src=content):
    """Greedy-find the named block: { ... } at top-level."""
    m = re.search(rf"\b{name}:\s*\{{", src)
    if not m:
        return ""
    start = m.end()
    depth = 1
    i = start
    while i < len(src) and depth > 0:
        if src[i] == "{": depth += 1
        elif src[i] == "}": depth -= 1
        i += 1
    return src[start:i-1]

def kv(block, key, default=""):
    m = re.search(rf"\b{key}:\s*['\"]([^'\"]+)['\"]", block)
    return m.group(1) if m else default

def kv_arr(block, key, idx=0, default=""):
    """For array-of-strings: just take first match."""
    m = re.search(rf"\b{key}:\s*['\"]([^'\"]+)['\"]", block)
    return m.group(1) if m else default

def firmenname(src):
    """Der Name aus dem TOP-LEVEL-Objekt — nicht irgendein `name:` im Dokument (#125).

    `kv()` sucht global und nimmt den ersten Treffer. Steht der Firmenname als
    Variable (`name: BRAND`), greift der Ausdruck dort nicht und gewinnt
    stattdessen ein spaeteres `name: '…'`: ein Angebotspaket, eine
    Handwerkskammer, eine Aufsichtsbehoerde. Am 10.09.2026 gemessen: fuenf von
    elf Repos mit Signatur bekamen so einen fremden Namen — er steht in der
    Signatur im Firmenblock UND im Alternativtext des Logos.

    Deshalb zwei Schritte statt einem:

    1. Gesucht wird ab dem Beginn der Seitendaten (`siteData = {`), also im
       Top-Level-Objekt, und dort das ERSTE `name:`.
    2. Steht dort ein Bezeichner statt einer Zeichenkette, wird er im selben
       Dokument aufgeloest (`const BRAND = '…'`).

    Laesst sich nichts aufloesen, bricht der Leser ab. Ein falscher Firmenname
    faellt niemandem auf, der die Signatur nicht auswendig kennt; eine
    Fehlermeldung faellt sofort auf.
    """
    beginn = re.search(r"\bsiteData\s*=\s*\{", src)
    ab = beginn.end() if beginn else 0
    treffer = re.search(r"\bname:\s*(['\"]([^'\"]+)['\"]|[A-Za-z_$][\w$]*)", src[ab:])
    if not treffer:
        sys.exit("read-customer-data: kein `name:` in den Seitendaten gefunden")
    if treffer.group(2):
        return treffer.group(2)
    bezeichner = treffer.group(1)
    wert = re.search(rf"\b(?:const|let|var)\s+{re.escape(bezeichner)}\s*=\s*['\"]([^'\"]+)['\"]", src)
    if not wert:
        sys.exit(f"read-customer-data: `name: {bezeichner}` liess sich nicht aufloesen — "
                 f"kein `const {bezeichner} = '…'` im Dokument")
    return wert.group(1)


# Top-level fields
name = firmenname(content)


def buchungsadresse(src):
    """Die Terminbuchungs-Adresse, auch wenn sie neben den Seitendaten steht (#127).

    Gesucht wird zuerst im Objekt (`booking.url`), danach in den exportierten
    Konstanten desselben Dokuments: `CAL_BOOKING_URL`, `calUrl` und Verwandte.
    Bei customer-blitzsicht steht sie als eigenes `export const` — der Leser
    fand sie nicht, und die Signatur verlor beim Neuerzeugen ihren Knopf
    „Termin vereinbaren", ohne dass es jemand meldete.

    Kein Rueckfallwert und kein Abbruch: Wer keine Buchung anbietet, hat hier
    nichts, und das ist der Normalfall.
    """
    for muster in (r"\b(?:CAL_BOOKING_URL|BOOKING_URL|calUrl|calBookingUrl)\s*[:=]\s*['\"]([^'\"]+)['\"]",):
        treffer = re.search(muster, src)
        if treffer:
            return treffer.group(1)
    return ""
url = kv(content, "url")
tagline = kv(content, "tagline")

# legal block
legal = extract_block("legal")
form = kv(legal, "form") or kv(legal, "rechtsform")
owner = kv(legal, "owner") or kv(legal, "company")
street = kv(legal, "street")
zip_ = kv(legal, "zip")
city = kv(legal, "city")
phone = kv(legal, "phone")
email = kv(legal, "email")
ust_id = kv(legal, "ustIdNr") or kv(legal, "taxId")
hrb = kv(legal, "handelsregister")
if not hrb:
    reg = kv(legal, "register")
    # customer-site-data.ts fuehrt die englische Schreibweise als SSOT
    # (registerNumber/registerCourt); die deutsche ist Bestand. ImpressumBlock
    # kennt beide seit jeher — hier fehlte die englische, weshalb bei
    # customer-zink-baeckerei und customer-mika-elektrotechnik die
    # Handelsregister-Zeile still ausfiel (35a HGB-Pflichtangabe).
    nr = kv(legal, "registerNummer") or kv(legal, "registerNumber")
    if reg and nr:
        # Die beiden Schreibweisen sind unterschiedlich befuellt: registerNummer
        # (deutsch) traegt nur die Ziffern ("11164"), registerNumber (englisch)
        # das Praefix gleich mit ("HRB 2749"). Ohne diese Pruefung stand in der
        # Signatur "HRB HRB 2749".
        hrb = nr if nr.upper().startswith(reg.upper()) else f"{reg.upper()} {nr}"
registergericht = (
    kv(legal, "registergericht")
    or kv(legal, "registerCourt")
    or kv(legal, "registry")
)

def register_teile(nummer):
    """'HRB 21336' → ('HRB', '21336'). Für Kundenvorlagen (layout 'kunde').

    Eine Agenturvorlage setzt gern "HRB Nr. 21336" — dafür braucht sie Art und
    Nummer getrennt. Ohne erkennbare Art (nur Ziffern) bleibt die Art leer und
    die Nummer vollständig; die Vorlage bekommt dann eine Warnung für die
    leere Art statt eines erfundenen Präfixes.
    """
    m = re.match(r"^\s*([A-Za-z]+)\.?\s*(?:Nr\.?\s*)?(\S.*?)\s*$", nummer)
    if m and re.search(r"\d", m.group(2)):
        return m.group(1), m.group(2)
    return "", nummer.strip()

register_art, register_nr = register_teile(hrb)


def firmenname_mit_rechtsform(name, rechtsform, inhaber):
    """Der Name, wie er im Register steht: 'Elektrotechnik Mika GmbH'.

    `name` ist die Marke (oft ohne Rechtsform), `legal.owner` bei einer
    Gesellschaft der eingetragene Name. Trägt `owner` die Rechtsform, gilt er —
    er kann vom Markennamen abweichen ('Zink GmbH Bäckerei und Konditorei').
    Bei Einzelunternehmen ist `owner` die Person; dort und ohne gepflegte
    Rechtsform bleibt es beim Namen, es wird keine Rechtsform erfunden (#121).
    """
    if not rechtsform:
        return name
    klein = rechtsform.lower()
    if klein in ("einzelunternehmen", "einzelunternehmer", "freiberufler"):
        return name
    enthaelt = lambda s: re.search(rf"(^|\s){re.escape(klein)}($|\s)", s.lower()) is not None
    if inhaber and enthaelt(inhaber):
        return inhaber
    if enthaelt(name):
        return name
    return f"{name} {rechtsform}"

company_legal_name = firmenname_mit_rechtsform(name, form, owner)

# representatives[] (GbR/OHG/KG): alle vertretungsberechtigten Gesellschafter
representatives = ""
rm_match = re.search(r"representatives:\s*\[([^\]]*)\]", legal)
if rm_match:
    names = re.findall(r"['\"]([^'\"]+)['\"]", rm_match.group(1))
    representatives = ", ".join(names)

# contact block (fallback for phone if not in legal)
contact = extract_block("contact")
phone = phone or kv(contact, "phone") or kv(contact, "telefon")

# v4 email-sig blocks
gmb = extract_block("gmb")
gmb_review_url = kv(gmb, "review_url")
booking = extract_block("booking")
booking_url = kv(booking, "url") or buchungsadresse(content)  # #127
booking_label = kv(booking, "label", "Termin vereinbaren")

# tokens.css → primary/accent
color_primary = "#000000"
color_accent = "#666666"
if tk_path:
    css = tk_path.read_text()
    mp = re.search(r"--color-primary:\s*([^;]+);", css)
    ma = re.search(r"--color-accent:\s*([^;]+);", css)
    if mp: color_primary = mp.group(1).strip()
    if ma: color_accent = ma.group(1).strip()

def ohne_kommentare(src):
    """TS-Quelltext ohne // … und /* … */; Strings in ' " ` bleiben unberührt (https:// u. a.).

    Wer eine Person oder ein Feld auskommentiert, meint: weg. Ohne diesen Schritt las der
    Personen-Leser auskommentierte Zeilen mit, und ein Mail-Profil blieb nach dem Rückbau online.
    """
    aus = []
    i, n = 0, len(src)
    zeichen = None  # offenes Anführungszeichen
    while i < n:
        c = src[i]
        if zeichen:
            aus.append(c)
            if c == "\\" and i + 1 < n:
                aus.append(src[i + 1])
                i += 2
                continue
            if c == zeichen:
                zeichen = None
            i += 1
            continue
        if c in "'\"`":
            zeichen = c
        elif src.startswith("//", i):
            ende = src.find("\n", i)
            i = n if ende == -1 else ende  # Zeilenumbruch bleibt
            continue
        elif src.startswith("/*", i):
            ende = src.find("*/", i + 2)
            i = n if ende == -1 else ende + 2
            aus.append(" ")
            continue
        aus.append(c)
        i += 1
    return "".join(aus)


# Wert bis zum selben Anführungszeichen, das ihn geöffnet hat: "Anna D'Amato" bleibt ganz.
PERSON_KV = re.compile(r"""(\w+):\s*(['"])((?:\\.|(?!\2)[^\\\n])*)\2""")


# persons[] block (v6) — JSON-Array
def extract_persons():
    """Parse persons: [ { ... }, { ... } ] from site-data.ts (Kommentare zählen nicht)."""
    src = ohne_kommentare(content)
    m = re.search(r"\bpersons:\s*\[", src)
    if not m:
        return []
    start = m.end()
    depth = 1
    i = start
    while i < len(src) and depth > 0:
        if src[i] == "[": depth += 1
        elif src[i] == "]": depth -= 1
        i += 1
    arr_body = src[start:i-1]

    persons = []
    obj_depth = 0
    obj_start = None
    for j, ch in enumerate(arr_body):
        if ch == "{":
            if obj_depth == 0:
                obj_start = j + 1
            obj_depth += 1
        elif ch == "}":
            obj_depth -= 1
            if obj_depth == 0 and obj_start is not None:
                obj_body = arr_body[obj_start:j]
                p = {}
                for km in PERSON_KV.finditer(obj_body):
                    p[km.group(1)] = re.sub(r"\\(['\"\\])", r"\1", km.group(3))
                if p:
                    persons.append(p)
                obj_start = None
    return persons

if list_persons_mode:
    print(json.dumps(extract_persons(), ensure_ascii=False))
    sys.exit(0)

# Output as shell-eval-able exports
def esc(v):
    return v.replace('"', '\\"').replace("`", "\\`").replace("$", "\\$")

out = {
    "CUSTOMER_NAME": name,
    "CUSTOMER_URL": url,
    "TAGLINE": tagline,
    "COMPANY_NAME": name,
    "LEGAL_FORM": form,
    "GF_NAME": owner,
    "REPRESENTATIVES": representatives,
    "STREET": street,
    "ZIP_CITY": f"{zip_} {city}".strip(),
    "PHONE": phone,
    "EMAIL_LEGAL": email,
    "UST_ID": ust_id,
    "HRB": hrb,
    "REGISTERGERICHT": registergericht,
    "COLOR_PRIMARY": color_primary,
    "COLOR_ACCENT": color_accent,
    "GOOGLE_REVIEW_URL": gmb_review_url,
    "BOOKING_URL": booking_url,
    "BOOKING_LABEL": booking_label,
    # Einzelwerte für Kundenvorlagen (layout 'kunde'); die eingebauten Layouts
    # lesen sie nicht.
    "ZIP": zip_,
    "CITY": city,
    "REGISTER_ART": register_art,
    "REGISTER_NR": register_nr,
    "COMPANY_LEGAL_NAME": company_legal_name,
    # Firmennummer (legal.phone, sonst contact). PHONE oben ist derselbe Wert, wird
    # aber in regenerate-all.sh je Person mit persons[].phone überschrieben.
    "COMPANY_PHONE": phone,
}

for k, v in out.items():
    print(f'export {k}="{esc(v)}"')
