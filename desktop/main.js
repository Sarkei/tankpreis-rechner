/**
 * Electron-Hülle für eine Web-App — mit Selbst-Update.
 *
 * Warum Electron und nicht eine native Nachbildung: Die Apps sind Web-Apps mit
 * eigenem Server. Eine Hülle, die die bestehende URL lädt, ist in Minuten
 * gebaut, bleibt automatisch aktuell (kein zweiter Code-Stand) und verhält sich
 * auf dem Desktop wie ein eigenes Programm — eigenes Fenster, Symbol in
 * Taskleiste und Startmenü.
 *
 * **Update:** `electron-updater` liest die GitHub-Releases. Beim Start und
 * danach alle vier Stunden fragt es nach einer neueren Version. Liegt eine vor,
 * lädt es sie im Hintergrund und meldet sich — installiert wird auf Klick
 * (halbautomatisch, damit niemand mitten in der Arbeit ein Neustart bekommt).
 *
 * Sicherheit: `nodeIntegration` aus, `contextIsolation` an. Die Seite bekommt
 * keinen Zugriff auf das Dateisystem des Rechners.
 */
const { app, BrowserWindow, shell, Menu, dialog } = require('electron');
const path = require('path');

/** Ziel-URL je App — wird beim Bauen ersetzt. */
const ZIEL = 'https://mitfahr.nas-timgreen.com';
const APP_NAME = 'MitFahr';

/*
 * Auto-Update nur in der installierten Fassung.
 *
 * Im Entwicklungsbetrieb (`npm start`) gibt es kein `app-update.yml`, und
 * `electron-updater` würde bei jedem Start eine Fehlermeldung produzieren.
 */
const { autoUpdater } = require('electron-updater');

let hauptFenster = null;
let updateBereit = false;

function fenster() {
  const w = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 420,
    minHeight: 560,
    backgroundColor: '#0e1211',
    title: APP_NAME,
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  w.loadURL(ZIEL);

  /*
   * Externe Links im Systembrowser öffnen, nicht in der App.
   * Ohne das öffnet sich z. B. ein Hilfelink in einem Fenster ohne Adressleiste,
   * aus dem man nicht mehr zurückkommt.
   */
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http') && !url.startsWith(ZIEL.split('/').slice(0, 3).join('/'))) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  /* Titel aus der Seite übernehmen, damit die Taskleiste den Bereich zeigt. */
  w.on('page-title-updated', (e) => e.preventDefault());

  return w;
}

/* ---------------------------------------------------------------- Update */

function updateEinrichten() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    console.log('Update verfügbar:', info.version);
  });

  autoUpdater.on('update-downloaded', (info) => {
    updateBereit = true;
    const antwort = dialog.showMessageBoxSync({
      type: 'info',
      buttons: ['Jetzt neu starten', 'Später'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update bereit',
      message: `${APP_NAME} ${info.version} ist heruntergeladen.`,
      detail: 'Neu starten, um die neue Fassung zu nutzen? Beim Schließen der App wird sie sonst automatisch eingespielt.',
    });
    if (antwort === 0) {
      autoUpdater.quitAndInstall();
    }
  });

  autoUpdater.on('error', (e) => {
    // Kein Netz oder Rate-Limit: still bleiben, beim nächsten Start erneut.
    console.warn('Update-Prüfung fehlgeschlagen:', e && e.message ? e.message : e);
  });

  void autoUpdater.checkForUpdates();
  setInterval(() => void autoUpdater.checkForUpdates(), 4 * 60 * 60 * 1000);
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  hauptFenster = fenster();
  updateEinrichten();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) hauptFenster = fenster();
  });
});

app.on('before-quit', () => {
  // Installiert ein heruntergeladenes Update, falls der Nutzer "Später" wählte.
  if (updateBereit) autoUpdater.autoInstallOnAppQuit = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
