const {contextBridge}=require('electron');
contextBridge.exposeInMainWorld('l2Desktop',{platform:process.platform,version:process.versions.electron});
