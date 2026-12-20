import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
const local=name=>readFile(new URL(name,import.meta.url),'utf8');
function replaceOnce(source,marker,value){
 const parts=source.split(marker);
 if(parts.length!==2)throw new Error('Recheck editor integration marker '+marker.slice(0,45));
 return parts[0]+value+parts[1];
}

// Compose only the speech preview. Never edit public/, carry over its worker,
// or present the writing release's microphone-free notice in the voice UI.
export async function edition({downloadMB}={}){
 let page=await local('../../public/index.html');
 const begin='<section aria-labelledby="offline-heading"',end='<p id="status"';
 const cutoff=page.indexOf(begin),tail=page.indexOf(end);
 if(cutoff<0||tail<=cutoff)throw new Error('Recheck the writing editor sections');
 page=page.slice(0,cutoff)+page.slice(tail);
 page=replaceOnce(page,'<link rel="manifest" href="/manifest.webmanifest">','');
 page=replaceOnce(page,'<script type="module" src="/offline.js"></script>','');
 page=replaceOnce(page,'<a href="#offline-heading" data-as="অফলাইন সঁজুলি">Offline tools</a>',
  '<a href="#dictation" data-as="কথাৰ পৰা লিখনী">Dictation</a>');
 const selector='<select id="interface-language" autocomplete="off"><option value="en" lang="en">English</option><option value="as" lang="as"';
 page=replaceOnce(page,selector+'>',selector+' selected>');
 page=replaceOnce(page,'LANGUAGE PLATFORM · DEVELOPMENT PROTOTYPE','LANGUAGE PLATFORM · LOCAL SPEECH PREVIEW');
 page=replaceOnce(page,'অসমীয়া লিখন</h1>','অসমীয়া কথাৰ পৰা লিখনী</h1>');
 page=replaceOnce(page,'Assamese-first writing workspace · free · no account','Assamese dictation · local preview · no account');
 page=replaceOnce(page,'</header>','</header>\n'+await local('panel.html'));
 if(downloadMB){
  const controls=(await local('download.html')).replaceAll('MODEL_MB',String(downloadMB));
  const marker='<button type="button" class="voice-primary" id="speech-load"';
  page=replaceOnce(page,'<div class="toolbar">\n'+marker,controls+'<div class="toolbar">\n'+marker);
  page=replaceOnce(page,'AI4Bharat IndicConformer · Assam AI Initiative (AAII) INT8 ONNX conversion · CC BY 4.0 · ONNX Runtime Web 1.24.3',
   '<a href="https://huggingface.co/ai4bharat/IndicConformer" target="_blank" rel="noopener noreferrer">AI4Bharat IndicConformer</a> · '+
   '<a href="https://huggingface.co/aaiiaxom/indicconformer-assamese-onnx-int8/tree/171389d94c147c2af165ba2e34e52c1d6457e0c0" target="_blank" rel="noopener noreferrer">Assam AI Initiative INT8 ONNX conversion</a> · '+
   '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Split for download. Model weights unchanged. '+
   '<a href="https://www.npmjs.com/package/onnxruntime-web/v/1.24.3" target="_blank" rel="noopener noreferrer">ONNX Runtime Web 1.24.3</a>');
  page=replaceOnce(page,'LOCAL SPEECH PREVIEW','SPEECH BETA');
  page=replaceOnce(page,'local preview · no account','on-device recognition · no account');
 }
 const [body,rest]=page.split('<footer lang="en">');
 if(!rest||!rest.includes('</footer>'))throw new Error('Missing editor footer');
 page=body+'<footer lang="en">Local speech preview. No automatic saving. Check each draft. Finish customer clears speech and document state in this tab. Check clipboard and downloaded files separately.</footer>'+rest.split('</footer>')[1];
 if(/offline\.js|release-notices|no speech recognition/i.test(page))throw new Error('Mixed editions');
 if(downloadMB)page=replaceOnce(page,'Local speech preview.','Speech beta. Static files are downloaded from this site. Audio stays on this device.');
 const reset='session++;documentRevision++;beforeEdit=null;compositionBefore=null;';
 const editor=replaceOnce(await local('../../public/app.js'),reset,'voice.reset();'+reset);
 const assets=new Map([
  ['/',page],['/app.js',editor+'\n'+await local('bridge.js')],
  ['/style.css',await local('../../public/style.css')+'\n'+await local('panel.css')]
 ]);
 for(const name of ['text.js','transliteration.js','documents.js','docx-export.js','document-templates.js',
  'document-search.js','keyboard.js','icon.svg'])assets.set('/'+name,await local('../../public/'+name));
 for(const name of ['dictation.mjs','audio.mjs','capture.mjs','recorder.mjs','recognize.mjs','measure.mjs','model-source.mjs','model-parts.mjs'])
  assets.set('/'+name,await local(name));
 return assets;
}

export const policy={
 'Content-Security-Policy':"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
 'Permissions-Policy':'microphone=(self), camera=(), geolocation=()',
 'Cross-Origin-Opener-Policy':'same-origin',
 'Cross-Origin-Resource-Policy':'same-origin',
 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'
};
const types={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',mjs:'text/javascript;charset=utf-8',
 css:'text/css;charset=utf-8',json:'application/json',svg:'image/svg+xml',wasm:'application/wasm',onnx:'application/octet-stream',bin:'application/octet-stream'};

export function server(assets,headers=policy){
 const instance=createServer((req,res)=>{
  const host=req.headers.host,port=instance.address().port;
  const reject=status=>{res.writeHead(status,{...headers,Connection:'close'});res.end();};
  if(host!=='127.0.0.1:'+port&&host!=='localhost:'+port)return reject(403);
  if(req.method!=='GET'||req.headers['transfer-encoding']||req.headers['content-length'])return reject(405);
  if(!assets.has(req.url))return reject(404);
  const data=assets.get(req.url),type=req.url==='/'?'html':req.url.split('.').at(-1);
  res.writeHead(200,{...headers,'Content-Type':types[type],'Content-Length':Buffer.byteLength(data)});
  res.end(data);
 });
 instance.on('checkContinue',(_,res)=>{res.writeHead(417,headers);res.end();});
 return instance;
}
