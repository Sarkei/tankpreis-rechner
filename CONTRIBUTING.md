# Mitmachen — MitFahr.io

## Einrichten

```bash
git clone https://github.com/Sarkei/tankpreis-rechner.git
cd tankpreis-rechner
npm install
cp .env.example .env      # JWT_SECRET und COOKIE_SECURE setzen
npm run build
```

## Arbeiten

- **Ein Commit pro Gedanke.** Nachricht: was und warum, nicht „fix".
- **Vor dem Push:** `npx tsc --noEmit` und `npm run build` müssen grün sein.
- **Farben nie direkt im Code** — über die Tokens aus dem Design-Kit.
- **Tankpreis** kommt von clever-tanken.de; bei Änderungen dort den Parser mit
  echten Antworten prüfen.

## Deploy

`npm run build`, dann `docker cp` für `dist/.` und `server.js`, dann Restart
des Containers `mitfahr-io`.
