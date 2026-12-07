const express=require('express');
const {Pool}=require('pg');
const path=require('path');
if(!process.env.DATABASE_URL) throw Error('Set DATABASE_URL in Render environment variables');
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:10000,connectionTimeoutMillis:15000});
const app=express();app.disable('x-powered-by');app.use(express.json({limit:'4kb'}));
const types=['bauble','star','duck','cane','flake','heart'];
const colors=['#d85b5a','#eec974','#8fc8bc','#a49cdb','#e9a7ba','#e9e9de'];
const wishes=['','A restful Christmas','Happiness and good health','A little more confidence','Success in the new year','A well-earned break','Kindness and friendship','Something wonderful to look forward to','Peace and joy for everyone'];
let ready;
function init(){if(!ready)ready=pool.query(`CREATE TABLE IF NOT EXISTS wish_tree_2026 (id uuid PRIMARY KEY, x double precision NOT NULL,y double precision NOT NULL,type text NOT NULL,color text NOT NULL,wish text NOT NULL,created_at timestamptz NOT NULL DEFAULT now())`).catch(e=>{ready=null;throw e});return ready;}
app.get('/api/decorations',async(req,res)=>{res.set('Cache-Control','no-store');try{await init();const r=await pool.query('SELECT id,x,y,type,color,wish FROM wish_tree_2026 ORDER BY created_at,id');res.json(r.rows)}catch(e){console.error('Read failed',e.code||e.message);res.status(503).json({error:'Tree temporarily unavailable'})}});
app.post('/api/decorations',async(req,res)=>{const {x,y,type,color,wish,requestId}=req.body||{};const width=Math.min(255,Math.max(12,(y-120)*.46));if(!Number.isFinite(x)||!Number.isFinite(y)||y<150||y>665||Math.abs(x-380)>width*.9||!types.includes(type)||!colors.includes(color)||!wishes.includes(wish)||typeof requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))return res.status(400).json({error:'Invalid decoration'});try{await init();const r=await pool.query('INSERT INTO wish_tree_2026(id,x,y,type,color,wish) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO NOTHING RETURNING id,x,y,type,color,wish',[requestId,x,y,type,color,wish]);const row=r.rows[0]||(await pool.query('SELECT id,x,y,type,color,wish FROM wish_tree_2026 WHERE id=$1',[requestId])).rows[0];res.json(row)}catch(e){console.error('Write failed',e.code||e.message);res.status(503).json({error:'Tree temporarily unavailable'})}});
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));app.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Wish tree ready'));
