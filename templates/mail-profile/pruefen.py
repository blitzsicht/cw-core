#!/usr/bin/env python3
"""Login-Probe für erzeugte Mail-Profile: IMAP-Login und SMTP-AUTH, ohne Versand.

Server, Port, SSL und Benutzer kommen aus der `.mobileconfig` selbst, nicht aus
providers.json. Geprüft wird also genau das, was aufs iPhone geht.

Aufruf (im eigenen Terminal, das Passwort sieht nur dieser Prozess):
  pruefen.py <profil.mobileconfig> [...]            # fragt je Profil das Passwort ab
  pruefen.py <profil.mobileconfig> --op-ref op://Tresor/Eintrag/password
      liest das Passwort aus 1Password; Binary per OP_BIN (Default: op)

Ausgabe je Profil und Dienst GRÜN oder ROT, am Ende die Zählung.
Exit 0 nur, wenn mindestens ein Profil geprüft wurde und alles grün ist.

Vorsicht: Jeder Lauf mit falschem Passwort ist ein Fehlversuch am echten Server.
Mehrere hintereinander können das Postfach sperren. Gegenprobe deshalb höchstens
einmal je Lauf.
"""
from __future__ import annotations

import argparse
import getpass
import imaplib
import os
import plistlib
import smtplib
import ssl
import subprocess
import sys
from pathlib import Path

ZEIT = 20


def konto(pfad: Path) -> dict:
    d = plistlib.loads(pfad.read_bytes())
    for c in d.get("PayloadContent", []):
        if c.get("PayloadType") == "com.apple.mail.managed":
            return c
    raise ValueError("kein Payload com.apple.mail.managed")


def passwort(pfad: Path, op_ref: str | None) -> str:
    if op_ref:
        op = os.environ.get("OP_BIN", "op")
        r = subprocess.run([op, "read", op_ref], capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError(f"op read scheiterte: {r.stderr.strip()}")
        return r.stdout.rstrip("\n")
    return getpass.getpass(f"Passwort für {pfad.name}: ")


def imap_probe(c: dict, pw: str) -> str:
    host, port = c["IncomingMailServerHostName"], int(c["IncomingMailServerPortNumber"])
    ctx = ssl.create_default_context()
    if c.get("IncomingMailServerUseSSL"):
        m = imaplib.IMAP4_SSL(host, port, ssl_context=ctx, timeout=ZEIT)
    else:
        m = imaplib.IMAP4(host, port, timeout=ZEIT)
        m.starttls(ssl_context=ctx)
    try:
        typ, _ = m.login(c["IncomingMailServerUsername"], pw)
        return f"{host}:{port} Login {typ}"
    finally:
        try:
            m.logout()
        except Exception:  # noqa: BLE001
            pass


def smtp_probe(c: dict, pw: str) -> str:
    host, port = c["OutgoingMailServerHostName"], int(c["OutgoingMailServerPortNumber"])
    ctx = ssl.create_default_context()
    if c.get("OutgoingMailServerUseSSL"):
        s = smtplib.SMTP_SSL(host, port, context=ctx, timeout=ZEIT)
    else:
        s = smtplib.SMTP(host, port, timeout=ZEIT)
        s.starttls(context=ctx)
    try:
        code, _ = s.login(c["OutgoingMailServerUsername"], pw)
        return f"{host}:{port} AUTH {code}"
    finally:
        try:
            s.quit()
        except Exception:  # noqa: BLE001
            pass


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="IMAP-/SMTP-Login-Probe für Mail-Profile")
    ap.add_argument("profile", nargs="+")
    ap.add_argument("--op-ref", help="1Password-Referenz; gilt für alle angegebenen Profile")
    a = ap.parse_args(argv)
    geprueft = rot = 0
    for name in a.profile:
        pfad = Path(name)
        try:
            c = konto(pfad)
            pw = passwort(pfad, a.op_ref)
        except Exception as e:  # noqa: BLE001
            print(f"ROT {pfad.name}: {e}")
            rot += 1
            continue
        geprueft += 1
        for dienst, probe in (("IMAP", imap_probe), ("SMTP", smtp_probe)):
            try:
                print(f"GRÜN {pfad.name} {dienst} {probe(c, pw)}")
            except Exception as e:  # noqa: BLE001 - Meldung des Servers zählt, nie das Passwort
                print(f"ROT  {pfad.name} {dienst} {e.__class__.__name__}: {e}")
                rot += 1
        del pw
    print(f"{geprueft} Profil(e) geprüft, {rot} rot.")
    return 0 if geprueft and not rot else 1


if __name__ == "__main__":
    sys.exit(main())
