// Diagnostic loopback server for generated static files only; not a production server.
import {createServer} from 'node:http';
import {readFile,lstat,realpath} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
import {collectHeaders} from './native-free-static-csp.mjs';
const port=Number(process.argv[2]);assert.ok(Number.isInteger(port)&&port>1024&&port<=65535);
const root=await realpath('.output/public');
const {headers:securityHeaders}=await collectHeaders(root);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
createServer(async(req,res)=>{
 for(const [name,value] of Object.entries(securityHeaders))res.setHeader(name,value);
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  const decoded=decodeURIComponent(p);
  if(!decoded.startsWith('/')||decoded.includes('\\')||decoded.split('/').some(x=>x==='..'||x==='.')||/[\x00-\x1f]/.test(decoded))throw Error('invalid path');
  let path=resolve(root,'.'+decoded);
  if(!path.startsWith(root+sep)&&path!==root)throw Error('outside root');
  if((await lstat(path)).isDirectory())path=resolve(path,'index.html');
  const actual=await realpath(path);
  if(!actual.startsWith(root+sep)||!(await lstat(actual)).isFile())throw Error('invalid file');
  const bytes=await readFile(actual);
  res.writeHead(200,{'content-type':mime[extname(actual)]??'application/octet-stream','content-length':bytes.length,'x-content-type-options':'nosniff','cache-control':'no-store'});
  res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404,{'content-type':'text/plain'}).end('Not found');}
}).listen(port,'127.0.0.1');
