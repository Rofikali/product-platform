// Raw edit distance with linear space. Keep audio, prompts and results in this tab.
function distance(a,b){
 const costs=Uint16Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  let diagonal=costs[0];costs[0]=i;
  for(let j=1;j<=b.length;j++){
   const old=costs[j];
   costs[j]=Math.min(diagonal+Number(a[i-1]!==b[j-1]),old+1,costs[j-1]+1);
   diagonal=old;
  }
 }
 return {errors:costs[b.length],total:a.length};
}
export function score(reference,original){
 if(typeof reference!=='string'||typeof original!=='string'||reference.length>1024||original.length>4096)
  throw new Error('length');
 if(!reference.trim())return null;
 const words=s=>s.trim()?s.trim().split(/\s+/u):[];
 return {word:distance(words(reference),words(original)),character:distance([...reference],[...original])};
}
