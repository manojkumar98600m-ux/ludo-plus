const {app,BrowserWindow,shell,ipcMain,safeStorage}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const tokenFile=()=>path.join(app.getPath('userData'),'session.bin');
function readToken(){
 if(!safeStorage.isEncryptionAvailable())return '';
 try{return safeStorage.decryptString(fs.readFileSync(tokenFile()));}catch{return '';}
}
function writeToken(token){
 if(!safeStorage.isEncryptionAvailable())throw new Error('Secure storage is unavailable on this device');
 fs.writeFileSync(tokenFile(),safeStorage.encryptString(token),{mode:0o600});
}
ipcMain.handle('l2:session:get',()=>readToken());
ipcMain.handle('l2:session:save',(_event,token)=>{
 if(typeof token!=='string'||!token||token.length>8192)throw new Error('Invalid session token');
 writeToken(token);return true;
});
ipcMain.handle('l2:session:clear',()=>{
 try{fs.rmSync(tokenFile(),{force:true});}catch{}
 return true;
});
function createWindow(){
 const win=new BrowserWindow({width:1100,height:760,minWidth:720,minHeight:560,backgroundColor:'#0b1020',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('file://'))event.preventDefault();});
 win.webContents.session.setPermissionRequestHandler((_webContents,_permission,callback)=>callback(false));
 win.loadFile(path.join(__dirname,'index.html'));
 win.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);return {action:'deny'};});
}
app.whenReady().then(()=>{createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
