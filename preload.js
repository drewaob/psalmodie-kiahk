const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('electronAPI', {
  displays: () => ipcRenderer.invoke('displays'),
  openView: (o) => ipcRenderer.invoke('openView', o),
});
