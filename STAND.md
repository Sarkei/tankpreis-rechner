# Stand MitFahr.io — 03.12.2026

## Läuft

Fahrgemeinschaft abrechnen, Container `mitfahr-io`, Domain
`tankpreis-rechner.nas-timgreen.com`, SQLite in `mitfahr-db`.

- **Konten:** Registrierung mit Vorname, Nachname, E-Mail und Passwort (min.
  8 Zeichen, Großbuchstabe, Zahl, Sonderzeichen); bestehende Person kann
  übernommen werden. `ADMIN_EMAIL` wird automatisch Admin.
- **Fahrten:** Datum, Fahrer, Mitfahrer, Richtung (hin/zurück/beides),
  Kilometer. Kosten = `km / 100 × Verbrauch × Tankpreis`.
- **Zahlungen:** Matrix, wer wem wie viel schuldet.
- **Spritpreis:** automatisch von clever-tanken.de (Daten der MTS-K).

## Zuletzt geändert

- 03.12.2026 — Offline-Fähigkeit (Service Worker), CI und Dependabot
- 03.12.2026 — Dokumentation auf den gemeinsamen Standard

## Bekannte Fehler

- Keine bekannt (Stand 03.12.2026).

## Nächste Schritte

- [ ] Quittung je Person als PDF exportieren
- [ ] Fahrten als Vorlage wiederholen
- [ ] Hinweis bei neuen offenen Beträgen

## Deploy

| Was | Wert |
|---|---|
| Container | `mitfahr-io` |
| Domain | `tankpreis-rechner.nas-timgreen.com` |
| Datenbank | SQLite in `mitfahr-db` |
| Build | `npm run build` (Vite) + esbuild für `server.ts` |
| Deploy | `docker cp dist/. mitfahr-io:/app/dist/`, `docker cp server.js`, Restart |
| Rollback | vorheriger Container-Build |

## Konfiguration

| Variable | Pflicht | Bedeutung |
|---|---|---|
| `JWT_SECRET` | ja | Signatur der Login-Token |
| `COOKIE_SECURE` | ja | Cookies nur über HTTPS |
| `ADMIN_EMAIL` | nein | Konto, das Admin wird (Standard `nagraszust@gmail.com`) |
