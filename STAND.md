# Stand MitFahr.io — 12.12.2026

## Läuft

Fahrgemeinschaft abrechnen. Container `mitfahr-io` (Image `tankpreis_rechner-mitfahr-io`,
Version 2.0.0), Datenbank `mitfahr-db` (PostgreSQL 16), Domain
`https://mitfahr.nas-timgreen.com`, LAN-Port 22225.

- **Konten:** Registrierung mit Vorname, Nachname, E-Mail, Passwort (min. 8 Zeichen,
  Großbuchstabe, Zahl, Sonderzeichen); bestehende Person kann übernommen werden.
- **Vier Bereiche:** Fahrten, Zahlungen, Personen, Konto (seit 2.0.0).
- **Tankpreis:** automatisch von clever-tanken.de, sechs Stunden Cache.
- **Web Push:** direkt aus der Instanz, ohne Drittanbieter.

## Deploy

| Was | Wert |
| --- | --- |
| Container | `mitfahr-io` |
| Compose | `/volume1/docker/compose_files/tankpreis_rechner` (dort liegt die `.env`) |
| Repo | `projekte/tankpreis_rechner` |
| Domain | `https://mitfahr.nas-timgreen.com` |
| Version prüfen | `GET /api/version` |
| Deploy | `./scripts/deploy.sh` (baut aus dem Repo, startet im Compose-Ordner, prüft `/api/version`) |
| Rollback | Image-Tag `tankpreis_rechner-mitfahr-io:rollback-<datum>-<sha>` auf `:latest`, dann `docker compose up -d --no-build mitfahr-io` |

**Nicht** im Compose-Ordner bauen: dort liegt eine Code-Kopie vom Oktober. Genau daran
hing die Produktion bis 12.12.2026 fünf Wochen zurück.

## Konfiguration

| Variable | Pflicht | Bedeutung |
|---|---|---|
| `JWT_SECRET` | ja | Signatur der Sitzung |
| `COOKIE_SECURE` | ja | Cookies nur über HTTPS |
| `POSTGRES_PASSWORD` | ja | Datenbank |
| `FUEL_PLZ` | nein | Standard-PLZ für die Tankstellensuche |
| `DEFAULT_CONSUMPTION` | nein | Standardverbrauch in l/100 km |
| `ADMIN_EMAIL` | nein | Konto, das beim Registrieren Admin wird |

## Zuletzt geändert

- 12.12.2026 — 2.0.0: gemeinsames Gerüst (Kopfzeile, Navigation, Kennzahlen), vier
  Bereiche statt zwei Reiter, Personen- und Konto-Seite, `/api/version`, `scripts/deploy.sh`,
  README mit Bildern. Produktion war zuvor auf dem Stand vom 19.11.
- 05.12.2026 — Tippziele und Leerzustände.

## Bekannte Grenzen

- Kein Fahrzeugverzeichnis: `src/lib/server/vehicleRoutes.ts` ist fertig, aber nirgends
  registriert, und die Tabellen `vehicles`/`fuel_logs` fehlen. Ein Reiter „Fahrzeuge"
  wäre erst nach Schema und Routen ehrlich.
- Alte Seitenstruktur (`src/pages/TripsPage.tsx` u. a.) liegt ungenutzt im Baum.
- Für Bildschirmfotos existiert ein Testkonto `foto.test@nas-timgreen.local`
  (nicht Admin, ohne Person). Die Demo-Anmeldung `demo@example.com` (Max Muster, Admin)
  ist der Weg für Sichtprüfungen ohne Passwort.

## Nächste Schritte

- [ ] Fahrzeugverzeichnis (Verbrauch je Auto) oder Modul entfernen
- [ ] Alte Seitenstruktur entfernen, wenn niemand sie vermisst
- [ ] Quittung je Person als PDF
