# Änderungen MitFahr.io

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [2.0.1] — 12.12.2026

### Behoben
- Android-APK baut wieder. In `twa/` liegt jetzt das vollständige Gradle-Projekt
  (Gerüst, Symbole, Splash, Update-Fenster); der Workflow baut es mit Gradle und
  signiert mit `apksigner`, statt `bubblewrap` interaktiv nach Version und
  Signatur zu fragen. Genau dort brach 2.0.0 ohne APK ab.
- Windows-Workflow ergänzt: Installer und Portable liegen wieder am Release,
  damit die Downloads-Seite beide Knöpfe zeigt.

### Hinzugefügt
- Selbst-Update in der App: sie sieht auf GitHub nach einer neueren Fassung,
  meldet sie und übergibt die APK dem Installer (`mitfahr://update`).
- Signiert mit dem gemeinsamen Release-Schlüssel (84:DE…) — Fingerprint steht
  auch in `assetlinks.json`, damit die App ohne Adressleiste läuft.

## [2.0.0] — 12.12.2026

### Geändert
- Kopfzeile, Navigation und Kennzahlen kommen aus dem gemeinsamen Gerüst — MitFahr
  sieht damit aus wie die anderen Apps, hell und dunkel.
- Vier Bereiche statt zwei Reiter: Fahrten, Zahlungen, Personen, Konto.
- Theme wird vor dem ersten Bild gesetzt; kein Aufblitzen des falschen Designs mehr.

### Hinzugefügt
- Personen-Übersicht: Fahrten je Person, Kilometer, offene Beträge.
- Konto-Seite: Zuhause-Adresse, Preisquelle, Push, Verwaltung an einer Stelle.
- `GET /api/version` (Version und Commit) und `scripts/deploy.sh` mit Rollback-Tag.
- README mit Bildern aus der laufenden App, `STAND.md` auf tatsächlichen Betrieb.

### Behoben
- Die Produktion lief seit dem 19.11. auf einem fünf Wochen alten Image; das Deploy-Skript
  baut jetzt aus dem Repo und startet im Compose-Verzeichnis.

## [Unreleased]

### Hinzugefügt
- Offline-Fähigkeit: Die App startet ohne Netz und zeigt eine klare Meldung
  statt der Browser-Fehlerseite.

### Geändert
- Dokumentation auf den gemeinsamen Standard, CI und Dependabot ergänzt.

## [0.1.0] — 03.12.2026

### Hinzugefügt
- Stand dokumentiert: Funktionen, Konfiguration, Deploy-Weg, Rollback.
