import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
const app=express(),port=Number(process.env.PORT||3000);
const origins=(process.env.CORS_ORIGIN||'http://localhost:8081').split(',').map(x=>x.trim());
app.use(cors({origin:(origin,cb)=>cb(null,!origin||origins.includes(origin))}));
app.use(express.json({limit:'1mb'}));
app.use('/api/auth',rateLimit({windowMs:900000,limit:20,standardHeaders:true,legacyHeaders:false}));
app.use('/api/chat',rateLimit({windowMs:60000,limit:30,standardHeaders:true,legacyHeaders:false}));
const {Pool}=pg,pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DATABASE_SSL==='true'?{rejectUnauthorized:false}:undefined}):null;
const ai=process.env.OPENAI_API_KEY&&process.env.OPENAI_API_KEY!=='replace_me'?new OpenAI({apiKey:process.env.OPENAI_API_KEY}):null,secret=process.env.JWT_SECRET;
const configured=()=>Boolean(pool&&secret&&secret.length>=32);
const sign=u=>jwt.sign({sub:String(u.id),email:u.email},secret,{expiresIn:'30d',issuer:'l2-api',audience:'l2-app'});
function auth(req,res,next){if(!configured())return res.status(503).json({error:'Server auth setup incomplete.'});const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return res.status(401).json({error:'Please log in.'});try{req.user=jwt.verify(h.slice(7),secret,{issuer:'l2-api',audience:'l2-app'});next();}catch{return res.status(401).json({error:'Session expired.'});}}
app.get('/health',async(_q,s)=>{
 let databaseConnected=false;
 if(pool){try{await pool.query('SELECT 1');databaseConnected=true;}catch{}}
 const ready=Boolean(databaseConnected&&configured()&&ai);
 s.status(ready?200:503).json({
  ok:ready,
  service:'l2-api',
  databaseConnected,
  authConfigured:configured(),
  aiConfigured:Boolean(ai)
 });
});
app.post('/api/auth/signup',async(q,s)=>{try{if(!configured())return s.status(503).json({error:'Configure DATABASE_URL and JWT_SECRET (32+ chars).'});const email=typeof q.body?.email==='string'?q.body.email.trim().toLowerCase():'',password=typeof q.body?.password==='string'?q.body.password:'';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return s.status(400).json({error:'Valid email required.'});if(password.length<10||password.length>128)return s.status(400).json({error:'Password must be 10–128 characters.'});const hash=await bcrypt.hash(password,12),r=await pool.query('INSERT INTO l2_users(email,password_hash) VALUES($1,$2) RETURNING id,email',[email,hash]),u=r.rows[0];s.status(201).json({token:sign(u),user:{id:u.id,email:u.email}});}catch(e){if(e.code==='23505')return s.status(409).json({error:'Email already registered.'});console.error(e.message);s.status(500).json({error:'Signup failed.'});}});
app.post('/api/auth/login',async(q,s)=>{try{if(!configured())return s.status(503).json({error:'Server auth setup incomplete.'});const email=String(q.body?.email||'').trim().toLowerCase(),password=String(q.body?.password||''),r=await pool.query('SELECT id,email,password_hash FROM l2_users WHERE email=$1',[email]),u=r.rows[0];if(!u||!(await bcrypt.compare(password,u.password_hash)))return s.status(401).json({error:'Email or password incorrect.'});s.json({token:sign(u),user:{id:u.id,email:u.email}});}catch(e){console.error(e.message);s.status(500).json({error:'Login failed.'});}});
app.get('/api/auth/me',auth,async(q,s)=>{const r=await pool.query('SELECT id,email FROM l2_users WHERE id=$1',[q.user.sub]);if(!r.rows[0])return s.status(401).json({error:'Account not found.'});s.json({user:r.rows[0]});});
app.get('/api/history',auth,async(q,s)=>{const r=await pool.query('SELECT id,role,content,created_at FROM l2_messages WHERE user_id=$1 ORDER BY id DESC LIMIT 50',[q.user.sub]);s.json({messages:r.rows.reverse()});});
app.post('/api/chat',auth,async(q,s)=>{try{const message=typeof q.body?.message==='string'?q.body.message.trim():'';if(!message||message.length>8000)return s.status(400).json({error:'Message must be 1–8000 characters.'});if(!ai)return s.status(503).json({error:'Set OPENAI_API_KEY on server.'});await pool.query('INSERT INTO l2_messages(user_id,role,content) VALUES($1,$2,$3)',[q.user.sub,'user',message]);const r=await ai.responses.create({model:'gpt-4.1-mini',input:message}),reply=r.output_text||'माफ़ कीजिए, जवाब नहीं मिल पाया।';await pool.query('INSERT INTO l2_messages(user_id,role,content) VALUES($1,$2,$3)',[q.user.sub,'assistant',reply]);s.json({reply});}catch(e){console.error(e.message);s.status(500).json({error:'AI request failed.'});}});
async function start(){
 if(pool){
  await pool.query(`CREATE TABLE IF NOT EXISTS l2_users (
   id BIGSERIAL PRIMARY KEY,
   email TEXT NOT NULL UNIQUE,
   password_hash TEXT NOT NULL,
   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS l2_messages (
   id BIGSERIAL PRIMARY KEY,
   user_id BIGINT NOT NULL REFERENCES l2_users(id) ON DELETE CASCADE,
   role TEXT NOT NULL CHECK (role IN ('user','assistant')),
   content TEXT NOT NULL CHECK (length(content) <= 8000),
   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS l2_messages_user_created_idx ON l2_messages(user_id, created_at DESC)');
  console.log('L-2 database schema ready');
 }
 app.listen(port,()=>console.log('L-2 API listening on '+port));
}
start().catch(error=>{console.error('L-2 startup failed:',error.message);process.exit(1)});
