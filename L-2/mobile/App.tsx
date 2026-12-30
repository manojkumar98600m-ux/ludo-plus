import React, { useState } from 'react';
import { SafeAreaView, View, Text, TextInput, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import * as Speech from 'expo-speech';

const API = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
export default function App() {
  const [message,setMessage]=useState('');
  const [reply,setReply]=useState('नमस्ते! मैं L-2 हूँ। मुझसे हिंदी में बात करें।');
  const [busy,setBusy]=useState(false);
  async function send(){
    const text=message.trim(); if(!text||busy)return; setBusy(true); setMessage('');
    try { const r=await fetch(`${API}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text})}); const data=await r.json(); if(!r.ok)throw new Error(data.error||'Request failed'); setReply(data.reply); }
    catch(e:any){setReply(`कनेक्शन समस्या: ${e.message}`)} finally{setBusy(false)}
  }
  return <SafeAreaView style={s.root}><Text style={s.logo}>L-2</Text><Text style={s.sub}>Your Hindi AI Assistant</Text><ScrollView style={s.chat}><View style={s.bubble}><Text style={s.reply}>{reply}</Text></View></ScrollView><TextInput style={s.input} value={message} onChangeText={setMessage} placeholder="यहाँ लिखें..." placeholderTextColor="#8b91a4" multiline/><View style={s.actions}><Pressable style={s.button} onPress={send} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.btnText}>Send</Text>}</Pressable><Pressable style={s.buttonAlt} onPress={()=>Speech.speak(reply,{language:'hi-IN',pitch:1.05,rate:0.92})}><Text style={s.btnText}>🔊 सुनें</Text></Pressable></View></SafeAreaView>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#0b1020',padding:22},logo:{color:'#fff',fontSize:38,fontWeight:'800',marginTop:24},sub:{color:'#aab2cc',fontSize:15,marginBottom:24},chat:{flex:1},bubble:{backgroundColor:'#19233d',padding:18,borderRadius:18,marginBottom:16},reply:{color:'#fff',fontSize:17,lineHeight:26},input:{backgroundColor:'#19233d',color:'#fff',padding:15,borderRadius:14,minHeight:54,maxHeight:120},actions:{flexDirection:'row',gap:12,marginTop:12},button:{backgroundColor:'#526dff',padding:15,borderRadius:12,flex:1,alignItems:'center'},buttonAlt:{backgroundColor:'#293653',padding:15,borderRadius:12,flex:1,alignItems:'center'},btnText:{color:'#fff',fontWeight:'700'}});
