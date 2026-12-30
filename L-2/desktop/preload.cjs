const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('l2Desktop',{
 platform:process.platform,
 version:process.versions.electron,
 getSession:()=>ipcRenderer.invoke('l2:session:get'),
 saveSession:token=>ipcRenderer.invoke('l2:session:save',token),
 clearSession:()=>ipcRenderer.invoke('l2:session:clear')
});
