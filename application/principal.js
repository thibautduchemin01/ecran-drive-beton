// Application Windows : deux fenêtres (régie et écran) qui affichent le site publié par GitHub.
// Toute modification du site arrive donc ici sans réinstaller quoi que ce soit.
const { app, BrowserWindow, Menu, Tray, screen, session, ipcMain, powerSaveBlocker } = require('electron');
const path = require('path');

const SITE = 'https://thibautduchemin01.github.io/ecran-drive-beton/';
const DEMARRAGE = '--demarrage'; // lancé par Windows à l'ouverture de session
const ESSAI = process.argv.includes('--essai'); // vérification automatique après fabrication
const fen = { regie: null, ecran: null };
let icone, eveil = null;

const estSite = u => { try { const a = new URL(u), s = new URL(SITE); return a.origin === s.origin && a.pathname.startsWith(s.pathname); } catch { return false; } };

function preparer(f, page) {
  const c = f.webContents;
  const charger = () => { if (!f.isDestroyed()) f.loadURL(SITE + page).catch(() => {}); };
  c.on('did-fail-load', (e, code, texte, url, principale) => {
    if (!principale || code === -3) return; // -3 : chargement simplement interrompu
    f.loadFile('attente.html').catch(() => {});
    setTimeout(charger, 15000);
  });
  c.on('will-navigate', (e, url) => { if (!estSite(url)) e.preventDefault(); });
  c.setWindowOpenHandler(({ url }) => {
    if (estSite(url)) (/regie\.html/.test(url) ? ouvrirRegie : ouvrirEcran)();
    return { action: 'deny' };
  });
  c.on('before-input-event', (e, t) => {
    if (t.type !== 'keyDown') return;
    if (t.key === 'F5') { e.preventDefault(); charger(); }
    if (t.key === 'F11') { e.preventDefault(); f.setFullScreen(!f.isFullScreen()); }
    if (t.key === 'Escape' && f.isFullScreen()) { e.preventDefault(); f.setFullScreen(false); }
  });
  c.on('did-finish-load', () => { // l'accès au dossier photos est repris sans rien demander
    if (estSite(c.getURL())) c.executeJavaScript("accesDossier().then(a => a === 'demander' && rouvrirDossier())", true).catch(() => {});
  });
  charger();
}
function montrer(f) { if (f.isMinimized()) f.restore(); f.show(); f.focus(); }

function ouvrirRegie() {
  if (fen.regie) return montrer(fen.regie);
  const f = fen.regie = new BrowserWindow({ width: 1320, height: 900, minWidth: 420, minHeight: 500, title: 'Régie Drive Béton', backgroundColor: '#E3E2DE', icon: path.join(__dirname, 'icone.ico'), webPreferences: { preload: path.join(__dirname, 'pont.js') } });
  f.on('closed', () => { fen.regie = null; });
  preparer(f, 'regie.html');
}
function ouvrirEcran() {
  if (fen.ecran) { montrer(fen.ecran); fen.ecran.setFullScreen(true); return; }
  // Un deuxième écran est branché : on s'y installe
  const principal = screen.getPrimaryDisplay(), autre = screen.getAllDisplays().find(d => d.id !== principal.id) || principal;
  const f = fen.ecran = new BrowserWindow({ ...autre.bounds, fullscreen: true, title: 'Écran Drive Béton', backgroundColor: '#E3E2DE', icon: path.join(__dirname, 'icone.ico'), webPreferences: { preload: path.join(__dirname, 'pont.js'), backgroundThrottling: false } });
  eveil ??= powerSaveBlocker.start('prevent-display-sleep');
  f.on('closed', () => { fen.ecran = null; if (eveil !== null) { powerSaveBlocker.stop(eveil); eveil = null; } });
  preparer(f, 'index.html');
}

const auDemarrage = () => app.getLoginItemSettings({ args: [DEMARRAGE] }).openAtLogin;
function reglerDemarrage(oui) { app.setLoginItemSettings({ openAtLogin: !!oui, args: [DEMARRAGE] }); menuIcone(); }
function menuIcone() {
  icone?.setContextMenu(Menu.buildFromTemplate([
    { label: 'Ouvrir la régie', click: ouvrirRegie },
    { label: "Ouvrir l'écran", click: ouvrirEcran },
    { type: 'separator' },
    { label: "Lancer l'écran au démarrage de Windows", type: 'checkbox', checked: auDemarrage(), click: m => reglerDemarrage(m.checked) },
    { type: 'separator' },
    { label: 'Quitter', click: () => app.quit() }
  ]));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('fr.drivebeton.ecran');
  app.on('second-instance', ouvrirRegie);
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    const permis = ['fileSystem', 'fullscreen', 'screen-wake-lock', 'persistent-storage', 'clipboard-sanitized-write'];
    session.defaultSession.setPermissionRequestHandler((c, p, ok, d) => ok(permis.includes(p) && estSite(d.requestingUrl || c.getURL())));
    session.defaultSession.setPermissionCheckHandler((c, p, origine) => permis.includes(p) && origine.replace(/\/$/, '') === new URL(SITE).origin);
    const duSite = e => estSite(e.senderFrame?.url || '');
    ipcMain.handle('demarrage-lire', e => duSite(e) && auDemarrage());
    ipcMain.handle('demarrage-regler', (e, oui) => { if (duSite(e)) reglerDemarrage(oui); return auDemarrage(); });
    try { icone = new Tray(path.join(__dirname, 'icone.ico')); icone.setToolTip('Écran Drive Béton'); icone.on('double-click', ouvrirRegie); menuIcone(); } catch {}
    // Windows vient de démarrer : l'écran seul. Ouverture à la main : la régie, et l'écran si un deuxième moniteur est branché.
    if (process.argv.includes(DEMARRAGE)) ouvrirEcran();
    else { if (screen.getAllDisplays().length > 1) ouvrirEcran(); ouvrirRegie(); }
    if (ESSAI) essai();
  });
}

async function essai() {
  const attendre = s => new Promise(r => setTimeout(r, s * 1000));
  ouvrirEcran(); await attendre(20);
  const lire = (f, js) => f.webContents.executeJavaScript(js).catch(e => 'ERREUR ' + e);
  console.log('ESSAI ' + JSON.stringify({
    regie: await lire(fen.regie, "({ titre: document.title, appli: !!window.appli, sources: document.querySelector('#sources')?.innerText, photos: document.querySelector('#photoEtat')?.innerText, ecran: document.querySelector('#etat')?.innerText })"),
    ecran: await lire(fen.ecran, "(async () => ({ titre: document.title, meteo: document.querySelector('#meteo')?.innerText.slice(0, 120), actu: document.querySelector('#actu')?.innerText.slice(0, 120), horsLigne: !!(await navigator.serviceWorker.getRegistration()) }))()"),
    pleinEcran: fen.ecran.isFullScreen(), demarrage: auDemarrage()
  }));
  app.exit(0);
}
