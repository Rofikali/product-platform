import {edition,server} from './edition.mjs';
import {readAssets} from './assets.mjs';

const port=8091;
const host=process.env.LANGUAGE_PREVIEW_HOST||'127.0.0.1';
try{
 const binaries=await readAssets();
 const downloadMB=Math.ceil([...binaries.values()].reduce((total,bytes)=>total+bytes.length,0)/1_000_000);
 const assets=await edition({downloadMB});
 for(const [path,bytes] of binaries)assets.set(path,bytes);
 const preview=server(assets);
 preview.on('error',()=>{console.error('Could not open local port 8091. Close the other preview and retry.');process.exitCode=1;});
 preview.listen(port,host,()=>console.log('Assamese dictation · http://127.0.0.1:'+port+'/ · Ctrl+C to stop'));
}catch{
 console.error('Local speech files unavailable. Run node apps/language-platform/infra/dictation/assets.mjs --prepare from the repository root. Check Node 24 and GNU tar.');
 process.exitCode=1;
}
