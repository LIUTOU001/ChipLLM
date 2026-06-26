const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('chipAPI', {
  getApiKey: () => ipcRenderer.invoke('get-api-key'),
  saveApiKey: (apiKey) => ipcRenderer.invoke('save-api-key', apiKey),
  writeClipboard: (text) => ipcRenderer.invoke('write-clipboard', text),
  callModel: (messages) => ipcRenderer.invoke('call-model', messages),
  runIverilog: (payload) => ipcRenderer.invoke('run-iverilog', payload),
  listSamples: () => ipcRenderer.invoke('list-samples'),
  readSample: (filename) => ipcRenderer.invoke('read-sample', filename)
})
