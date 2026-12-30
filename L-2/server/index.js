import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

const app = express();
const port = Number(process.env.PORT || 3000);
const origins = (process.env.CORS_ORIGIN || 'http://localhost:8081').split(',').map(x => x.trim());
app.use(cors({origin:(origin,cb)=>cb(null,!origin||origins.includes(origin))}));
app.use(express.json({limit:'1mb'}));
app.use('/api/auth',rateLimit({windowMs:900000,limit:20,standardHeaders:true,legacyHeaders:false}));
app.use('/api/chat',rateLimit({windowMs:60000,limit:30,standardHeaders:true,legacyHeaders:false}));

const {Pool}=pg;
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DATABASE_SSL==='true'?{rejectUnauthorized:false}:undefined}):null;
const ai=process.env.OPENAI_API_KEY&&process.env.OPENAI_API_KEY!=='replace_me'?new OpenAI({apiKey:process.env.OPENAI_API_KEY}):null;
const secret=process.env.JWT_SECRET;
const configured=()=>Boolean(pool&&secret&&secret.length>=32);
const tokenFor=u=>jwt.sign({sub:String(u.id),email:u.email},secret,{expiresIn:'30d',issuer:'l2-api',audience:'l2-app'});
function auth(req,res,next){
 if(!configured())return res.status(503).json({error:'Server auth setup incomplete.'});
 const h=req.headers.authorization||'';
 if(!h.startsWith('Bearer '))return res.status(401).json({error:'Please log in.'});
 try{req.user=jwt.verify(h.slice(7),secret,{issuer:'l2-api',audience:'l2-app'});next();}
 catch{return res.status(401).json({error:'Session expired. Please log in again.'});}
}
app.get('/health',(_req,res)=>res.json({ok:true,service:'l2-api',authConfigured:configured(),aiConfigured:Boolean(ai)}));
app.post('/api/auth/signup',async(req,res)=>{
 try{
  if(!configured())return res.status(503).json({error:'Set DATABASE_URL and JWT_SECRET (32+ characters).'});
  const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'';
  const password=typeof req.body?.password==='string'?req.body.password:'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return res.status(400).json({error:'Valid email required.'});
  if(password.length<10||password.length>128)return res.status(400).json({error:'Password must be 10–128 characters.'});
  const hash=await bcrypt.hash(password,12);
  const q=await pool.query('INSERT INTO l2_users(email,password_hash) VALUES($1,$2) RETURNING id,email',[email,hash]);
  const u=q.rows[0];res.status(201).json({token:tokenFor(u),user:{id:u.id,email:u.email}});
 }catch(e){if(e.code==='23505')return res.status(409).json({error:'Email already registered.'});console.error('signup',e.message);res.status(500).json({error:'Signup failed.'});}
});
app.post('/api/auth/login',async(req,res)=>{
 try{
  if(!configured())return res.status(503).json({error:'Server auth setup incomplete.'});
  const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'';
  const password=typeof req.body?.password==='string'?req.body.password:'';
  const q=await pool.query('SELECT id,email,password_hash FROM l2_users WHERE email=$1',[email]);const u=q.rows[0];
  if(!u||!(await bcrypt.compare(password,u.password_hash)))return res.status(401).json({error:'Email or password incorrect.'});
  res.json({token:tokenFor(u),user:{id:u.id,email:u.email}});
 }catch(e){console.error('login',e.message);res.status(500).json({error:'Login failed.'});}
});
app.get('/api/auth/me',auth,async(req,res)=>{
 const q=await pool.query('SELECT id,email FROM l2_users WHERE id=$1',[req.user.sub]);
 if(!q.rows[0])return res.status(401).json({error:'Account not found.'});res.json({user:q.rows[0]});
});
app.get('/api/history',auth,async(req,res)=>{
 const q=await pool.query('SELECT id,role,content,created_at FROM l2_messages WHERE user_id=$1 ORDER BY id DESC LIMIT 50',[req.user.sub]);
 res.json({messages:q.rows.reverse()});
});
app.post('/api/chat',auth,async(req,res)=>{
 try{
  const message=typeof req.body?.message==='string'?req.body.message.trim():'';
  if(!message||message.length>8000)return res.status(400).json({error:'Message must be 1–8000 characters.'});
  if(!ai)return res.status(503).json({error:'Set OPENAI_API_KEY on the server.'});
  await pool.query('INSERT INTO l2_messages(user_id,role,content) VALUES($1,$2,$3)',[req.user.sub,'user',message]);
  const result=await ai.responses.create({model:'gpt-4.1-mini',input:message});
  const reply=result.output_text||'माफ़ कीजिए, जवाब नहीं मिल पाया।';
  await pool.query('INSERT INTO l2_messages(user_id,role,content) VALUES($1,$2,$3)',[req.user.sub,'assistant',reply]);
  res.json({reply});
 }catch(e){console.error('chat',e.message);res.status(500).json({error:'AI request failed.'});}
});
app.listen(port,()=>console.log('L-2 API listening on '+port));
