# MitFahr.io

**Fahrgemeinschaft abrechnen, ohne Taschenrechner und ohne Diskussion.**
Wer gefahren ist, trägt die Fahrt ein — die App rechnet Spritkosten pro Kopf, führt
eine Schuldenmatrix und hakt ab, was bezahlt ist. Den Literpreis holt sie selbst.

[App öffnen](https://mitfahr.nas-timgreen.com) · Selbst gehostet auf dem eigenen NAS,
Daten bleiben im Haus.

![Fahrten am Handy](docs/bilder/fahrten-mobil-hell.png)

## Was es löst

Vier Leute, eine Strecke, unterschiedliche Tage: Am Monatsende weiß niemand mehr, wer
wem was schuldet. MitFahr macht aus jeder Fahrt einen Betrag — `km ÷ 100 × Verbrauch ×
Tankpreis`, geteilt durch alle Insassen — und führt daraus eine Matrix: Zeile = wer
ausgelegt hat, Spalte = wer es schuldet. Der Tankpreis wird beim Speichern
festgeschrieben, alte Fahrten ändern sich also nicht rückwirkend.

## Funktionen

**Fahrten** — Datum, Fahrer, Mitfahrer, Richtung (hin, zurück oder beides), Kilometer.
Kilometer lassen sich aus Start und Ziel berechnen (Ortssuche plus Streckenroute) oder
direkt eintragen. Filter nach Fahrer und Mitfahrer, Löschen nur für die eigene Fahrt
oder als Admin.

**Zahlungen** — die Schuldenmatrix. Ein offener Betrag steht in Rot, `0,00 €` in Grün;
das Häkchen in einer Zelle bestätigt eine einzelne Zahlung, der Knopf unter der Spalte
begleicht alle offenen Beträge einer Person. Jede Bestätigung fragt vorher nach.

**Personen** — wer ist in der Fahrgemeinschaft, wie oft gefahren, wie viel Kilometer,
bei wem noch etwas offen ist. Alles aus denselben Daten wie die Matrix, keine zweite
Rechnung.

**Konto** — Zuhause-Adresse (steht beim Anlegen einer Fahrt als Schnellwahl bereit),
Preisquelle, Benachrichtigungen fürs Handy und – als Admin – Verwaltung von Konten.

**Benachrichtigungen** — Web Push direkt aus der eigenen Instanz, kein Drittanbieter.
Nachrichten kommen auch an, wenn die App geschlossen ist.

| Zahlungen (Desktop, dunkel) | Personen (Handy, dunkel) | Konto (Handy, hell) |
| --- | --- | --- |
| ![Zahlungen](docs/bilder/zahlungen-desktop-dunkel.png) | ![Personen](docs/bilder/personen-mobil-dunkel.png) | ![Konto](docs/bilder/konto-mobil-hell.png) |

## Anmeldung und Rechte

Jedes Konto hängt an einer Person der Fahrgemeinschaft; bei der Registrierung kann eine
bestehende Person übernommen werden. Das erste Konto (`ADMIN_EMAIL`) wird Admin.

| Aktion | Nutzer | Admin |
| --- | --- | --- |
| Fahrten sehen | ✓ | ✓ |
| Fahrt eintragen | nur als eigener Fahrer | für alle Personen |
| Fahrt löschen | nur eigene | alle |
| Schulden begleichen | nur eigene | alle |
| Zuhause-Adresse | eigene | eigene |
| PLZ, Kraftstoff, Verbrauch, Preisquelle | – | ✓ |
| Kontenliste, Passwort setzen, Konto löschen | – | ✓ |

Die Sitzung liegt in einem `httpOnly`-Cookie (JWT, 30 Tage). Anmeldung ist auf 10,
„Passwort vergessen" auf 5 Versuche pro Viertelstunde gedrosselt. Passwörter liegen als
bcrypt-Hash in der Datenbank, Reset-Codes nur gehasht und 15 Minuten gültig.

![Anmeldung am Handy](docs/bilder/anmeldung-mobil-hell.png)

## Tankpreis

`GET /api/fuel-price` liest die Preise der Tankstellen im 10-km-Umkreis von
clever-tanken.de (Daten der MTS-K) und nimmt den Durchschnitt der fünf günstigsten.
Das Ergebnis wird sechs Stunden gecacht und im Hintergrund erneuert. Fällt die Quelle
aus, gilt der letzte bekannte Preis als „veraltet" — die App sagt das auch so.

## Stack

React 19, Vite 6, Tailwind 4 im Frontend; Express 4 in TypeScript, das API und
Frontend aus einem Prozess ausliefert; PostgreSQL 16 mit idempotentem Schema beim Start.
Gestaltung aus dem gemeinsamen Gerüst (`src/design/`): eine Akzentfarbe, hell und
dunkel, dieselbe Kopfzeile wie in den anderen Apps.

Tabellen: `users`, `reset_codes`, `mail_queue`, `persons`, `trips`, `trip_passengers`,
`payments`, `settings`, `fuel_price_cache`.

### API

| Methode | Pfad | Zweck |
| --- | --- | --- |
| GET | `/api/version` | laufende Fassung (Version + Commit) |
| GET | `/api/health` | Lebenszeichen inkl. Datenbank |
| GET | `/api/public/persons` | offene Personen für die Registrierung |
| POST | `/api/auth/register` | `{firstName, lastName, email, password, personId?}` |
| POST | `/api/auth/login` | `{email, password}` → Session-Cookie |
| POST | `/api/auth/logout` | Sitzung beenden |
| GET | `/api/auth/me` | eigenes Konto |
| POST | `/api/auth/forgot` | Code anfordern (antwortet immer 200) |
| POST | `/api/auth/verify-code` | `{email, code}` → kurzlebiger `resetToken` |
| POST | `/api/auth/reset-password` | `{resetToken, password}` |
| PUT | `/api/me/home` | eigene Zuhause-Adresse |
| GET | `/api/admin/users` | Kontenliste (Admin) |
| POST | `/api/admin/users/:id/password` | Passwort setzen (Admin) |
| DELETE | `/api/admin/users/:id` | Konto löschen (Admin) |
| GET | `/api/state` | Personen, Fahrten, Matrix, Einstellungen, Preis, Konto |
| POST | `/api/trips` | Fahrt anlegen |
| DELETE | `/api/trips/:id` | Fahrt löschen (eigene oder Admin) |
| POST | `/api/payments/settle` | `{debtorId, creditorId?}` |
| GET | `/api/fuel-price` | Preis lesen (`?refresh=1` erzwingt neu) |
| PUT | `/api/settings` | `{plz, fuelType, consumption, priceMode, manualPrice}` (Admin) |
| GET | `/api/geo/search` | Ortssuche (Photon, PLZ-gewichtet) |
| GET | `/api/geo/route` | Strecke zwischen zwei Punkten (OSRM) |

## Selbst starten

```bash
cp .env.example .env          # POSTGRES_PASSWORD und JWT_SECRET setzen
docker compose up -d --build
```

Danach läuft die App unter `http://<host>:22225`. Lokal ohne Docker: `npm install`,
`npm run dev` (API + Vite).

### Deploy auf den eigenen Server

Die Produktion liegt getrennt vom Git-Checkout (dort steht die echte `.env`). Genau
deshalb baut `scripts/deploy.sh` aus dem Repo und startet nur im Compose-Verzeichnis —
wer dort baut, baut den alten Code:

```bash
COMPOSE_DIR=/volume1/docker/compose_files/tankpreis_rechner ./scripts/deploy.sh
```

Das Skript sichert den vorherigen Stand als Image-Tag `rollback-<datum>-<sha>`, baut
neu, startet den Container und prüft `/api/version`. Rollback: den Rollback-Tag auf
`:latest` setzen, `docker compose up -d --no-build mitfahr-io`.

### Bilder neu erzeugen

`scripts/shot-config.json` beschreibt Ansichten und Themes; das Skript dafür liegt in
`tools/shots.cjs` des Agenten-Stacks und braucht Playwright (Container
`mcr.microsoft.com/playwright`). Die Bilder in `docs/bilder/` sind damit reproduzierbar,
nicht von Hand geschossen.

## Bekannte Grenzen

- Ohne Netz startet die App aus dem Service Worker, zeigt aber keine zwischengespeicherten
  Zahlen — Fahrten brauchen den Server.
- Ein Fahrzeugverzeichnis (eigene Verbräuche je Auto) ist serverseitig vorbereitet, aber
  weder Tabelle noch Oberfläche — deshalb gibt es keinen Fahrzeug-Reiter.
- `src/pages/TripsPage.tsx`, `PaymentsPage.tsx`, `VehiclesPage.tsx`, `SettingsPage.tsx` und
  `src/components/ui/index.tsx` sind Reste einer früheren Struktur und werden nicht
  eingebunden. Sie bleiben liegen, bis jemand sie bewusst entfernt.
