// Seul lien entre le site et l'application : le réglage « lancer au démarrage ».
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('appli', {
  lireDemarrage: () => ipcRenderer.invoke('demarrage-lire'),
  reglerDemarrage: oui => ipcRenderer.invoke('demarrage-regler', oui)
});
