import {edition,server} from './edition.mjs';
import {readAssets} from './assets.mjs';

const port=8091;
try{
 const assets=await edition();
 for(const [path,bytes] of await readAssets())assets.set(path,bytes);
 const preview=server(assets);
 preview.on('error',()=>{console.error('Could not open local port 8091. Close the other preview and retry.');process.exitCode=1;});
 preview.listen(port,'127.0.0.1',()=>console.log('Assamese dictation · http://127.0.0.1:'+port+'/ · Ctrl+C to stop'));
}catch{
 console.error('Local speech files unavailable. Run node apps/language-platform/infra/dictation/assets.mjs --prepare from the repository root. Check Node 24 and GNU tar.');
 process.exitCode=1;
}
