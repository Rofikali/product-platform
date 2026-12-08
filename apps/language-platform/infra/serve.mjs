import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {HTTP_TYPES as types} from '../public/static-assets.js';
import {admitPreviewRequest} from './preview-http-policy.mjs';
const headers={};for(const line of (await readFile(new URL('../public/_headers',import.meta.url),'utf8')).split('\n')){const i=line.indexOf(':');if(line.startsWith('  ')&&i>0)headers[line.slice(0,i).trim()]=line.slice(i+1).trim();}
function refuse(res,status){
 const message={400:'Bad request',404:'Not found',405:'Method not allowed',417:'Expectation failed'}[status];
 res.writeHead(status,{...headers,'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store','Connection':'close',...(status===405?{Allow:'GET'}:{})});
 res.end(message);
}
const server=http.createServer(async(req,res)=>{
 const decision=admitPreviewRequest(req.method,req.url,req.headers);
 if(decision!==200){refuse(res,decision);return;}
 const path=req.url;
 // Model the documented static host canonical HTML redirect; never precache this alias.
 if(path==='/index.html'){res.writeHead(307,{...headers,Location:'/', 'Cache-Control':'no-store'});res.end();return;}
 try{const data=await readFile(new URL('../public'+(path==='/'?'/index.html':path),import.meta.url));res.writeHead(200,{...headers,'Content-Type':types[path]});res.end(data);}
 catch{res.writeHead(500,{...headers,'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store'});res.end('Error');}
});
server.on('checkContinue',(_req,res)=>refuse(res,417));
server.on('checkExpectation',(_req,res)=>refuse(res,417));
server.listen(Number(process.env.PREVIEW_PORT??8080),'127.0.0.1',()=>console.log('Development preview: http://127.0.0.1:'+server.address().port));
