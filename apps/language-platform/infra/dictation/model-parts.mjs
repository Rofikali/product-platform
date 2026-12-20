// Only used by the static voice build. One preallocated model, one part in flight.
// The build derives all part digests from the already verified pinned model.
export const PART_BYTES=8*1024*1024;
export const MODEL_CACHE='language-platform-assamese-parts-v1';
const hex=/^[a-f0-9]{64}$/;
const sha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
 n=>n.toString(16).padStart(2,'0')).join('');

export function partName(index,digest){
 return 'as-'+String(index).padStart(2,'0')+'-'+digest+'.bin';
}

async function readPart(response,dest,digest){
 if(!response||response.status!==200||response.redirected||!response.body)throw Error('Missing model part');
 const reader=response.body.getReader();
 let offset=0;
 try{
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   if(value.length>dest.length-offset)throw Error('Oversized model part');
   dest.set(value,offset);
   offset+=value.length;
  }
 }catch(error){
  await reader.cancel().catch(()=>{});
  throw error;
 }finally{reader.releaseLock();}
 if(offset!==dest.length||await sha256(dest)!==digest)throw Error('Invalid model part');
}

export async function loadParts({bytes,digests},remember,progress){
 if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>200*1024*1024||!Array.isArray(digests)||
    digests.length!==Math.ceil(bytes/PART_BYTES)||!digests.every(d=>typeof d==='string'&&hex.test(d)))
  throw Error('Invalid model layout');
 const model=new Uint8Array(bytes);
 let cache,stored=0;
 if(remember){
  try{cache=await caches.open(MODEL_CACHE);}catch{/* Private mode and disabled storage. */}
 }
 for(const [i,digest] of digests.entries()){
  const dest=model.subarray(i*PART_BYTES,(i+1)*PART_BYTES);
  const url=new URL(partName(i,digest),import.meta.url).href;
  let valid=false;
  if(cache){
   try{
    const hit=await cache.match(url);
    if(hit){await readPart(hit,dest,digest);valid=true;stored++;}
   }catch{
    try{await cache.delete(url);}catch{/* A cache failure never admits bad bytes. */}
   }
  }
  if(!valid){
   const response=await fetch(url,{mode:'same-origin',redirect:'error',credentials:'omit',
    cache:'no-store',signal:AbortSignal.timeout(105000)});
   await readPart(response,dest,digest);
   if(cache){
    try{await cache.put(url,new Response(dest));stored++;}catch{cache=null;}
   }
  }
  progress({done:i+1,total:digests.length,stored});
 }
 return model;
}
