let token='',mode='login',api=localStorage.getItem('l2-api')||'https://l2-assistant-api-8g1u.onrender.com';
const $=id=>document.getElementById(id);
$('api').value=api;$('apiAuth').value=api;
function validateApiUrl(value){let u;try{u=new URL(value.trim());}catch{throw new Error('Valid API URL डालें');}const local=['localhost','127.0.0.1','[::1]'].includes(u.hostname);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&local))throw new Error('Production में HTTPS API URL जरूरी है');if(u.username||u.password)throw new Error('API URL में username/password नहीं डालें');return u.origin;}
async function call(path,body,auth=false){const base=validateApiUrl(api);const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok){const error=new Error(d.error||'Request failed');error.status=r.status;throw error;}return d;}
function showChat(){ $('auth').classList.add('hidden');$('app').classList.remove('hidden');$('logout').classList.remove('hidden');$('status').textContent='Signed in · '+api;}
function add(role,content){const el=document.createElement('div');el.className='msg '+role;el.textContent=content;$('chat').appendChild(el);$('chat').scrollTop=$('chat').scrollHeight;}
async function history(){try{const d=await call('/api/history',null,true);$('chat').textContent='';d.messages.forEach(m=>add(m.role,m.content));}catch(e){$('chatError').textContent=e.message;}}
function saveApiUrl(value){try{api=validateApiUrl(value);localStorage.setItem('l2-api',api);$('api').value=api;$('apiAuth').value=api;$('status').textContent='Secure API URL saved: '+api;return true;}catch(e){$('status').textContent=e.message;return false;}}
$('saveApi').onclick=()=>saveApiUrl($('api').value);
$('apiAuth').addEventListener('change',()=>saveApiUrl($('apiAuth').value));
$('toggleAuth').onclick=()=>{mode=mode==='login'?'signup':'login';$('authTitle').textContent=mode==='login'?'Login':'Create account';$('submitAuth').textContent=mode==='login'?'Login':'Sign up';$('toggleAuth').textContent=mode==='login'?'Create account':'Back to login';$('authError').textContent='';};
$('submitAuth').onclick=async()=>{const email=$('email').value.trim(),password=$('password').value;$('authError').textContent='';$('submitAuth').disabled=true;try{const d=await call('/api/auth/'+mode,{email,password});token=d.token;await window.l2Desktop.saveSession(token);showChat();await history();}catch(e){$('authError').textContent=e.message;}finally{$('submitAuth').disabled=false;}};
$('logout').onclick=async()=>{token='';await window.l2Desktop.clearSession();$('app').classList.add('hidden');$('auth').classList.remove('hidden');$('logout').classList.add('hidden');$('chat').textContent='';};
async function send(){const message=$('message').value.trim();if(!message)return;$('message').value='';add('user',message);$('send').disabled=true;$('chatError').textContent='';try{const d=await call('/api/chat',{message},true);add('assistant',d.reply);if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance(d.reply);u.lang='hi-IN';u.rate=.94;u.pitch=1.08;speechSynthesis.speak(u);}}catch(e){$('message').value=message;$('chatError').textContent=e.status===401?'Session expired. Please sign in again.':e.message;if(e.status===401){token='';await window.l2Desktop.clearSession().catch(()=>{});$('app').classList.add('hidden');$('auth').classList.remove('hidden');$('logout').classList.add('hidden');}}finally{$('send').disabled=false;}}
$('send').onclick=send;$('message').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});

(async function restoreSession(){
 let saved='';
 try{
  saved=await window.l2Desktop.getSession();
  if(!saved)return;
  token=saved;
  await call('/api/auth/me',null,true);
  showChat();
  await history();
 }catch(e){
  if(e.status===401){
   token='';
   await window.l2Desktop.clearSession().catch(()=>{});
   $('status').textContent='Session expired. Please sign in again.';
  }else{
   token=saved;
   showChat();
   $('status').textContent='Offline or API unavailable · session kept safely';
   await history();
  }
 }
})();
