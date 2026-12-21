# Änderungen MitFahr.io

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [2.1.0] — 21.12.2026

### Geändert
- **Hell ist der Startzustand**, dunkel bleibt über die Einstellung wählbar und dauerhaft
  gespeichert (Design-Regel von Tim, einheitlich über alle Apps; vorher dunkel als Standard).
  theme-color folgt dem neuen Standard, ohne Aufblitzen beim Laden.

## [2.0.3] — 13.12.2026

### Geändert
- Untere Leiste am Handy als schwebende Pille wie in Fitness, Meal und Eishockey
  (12 px Randabstand, deckende Fläche, 1-px-Kante, weicher Schatten, aktive Zelle als
  Fläche); die Fußzeile endet darüber statt darunter.

## [2.0.2] — 12.12.2026

### Geändert
- Neues App-Symbol: ein Wagen über der Straße, gezeichnet aus einer Quelle
  (`scripts/icons-bauen.py`) für Favicon, PWA, Apple, Launcher, Splash und
  Benachrichtigung. Die Fläche ist der Stahl-Verlauf der Palette, das Motiv in Tinte.
- Echte `maskable`-Symbole statt der quadratischen `any`-Datei; Manifest-Farben sind
  jetzt der App-Hintergrund (`#0d1416`) statt eines Fremdwerts.
- Kopfzeile: `apple-touch-icon` zeigt auf das PNG (Apple liest kein SVG), dazu
  32-px-Favicon und Manifest-Link, der vorher fehlte.


### Hinzugefügt
- Offline-Fähigkeit: Die App startet ohne Netz und zeigt eine klare Meldung
  statt der Browser-Fehlerseite.

### Geändert
- Dokumentation auf den gemeinsamen Standard, CI und Dependabot ergänzt.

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

## [2.0.3] — 13.12.2026

### Geändert
- Untere Leiste am Handy auf die schwebende Pille umgestellt (12 px Randabstand,
  Glasfläche, 1-px-Kante, weicher Schatten, aktiver Bereich als weiche Fläche über die
  ganze Zelle) — dasselbe Bild wie in Fitness, Meal und Eishockey. Der Inhalt bekommt
  entsprechend mehr Fußraum, die Fußzeile endet weiter über der Leiste.

## [0.1.0] — 03.12.2026

### Hinzugefügt
- Stand dokumentiert: Funktionen, Konfiguration, Deploy-Weg, Rollback.
