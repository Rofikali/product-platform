#!/usr/bin/env node
const fs=require('node:fs');
const [api,endpoint]=process.argv.slice(2);
const scenario=process.env.SCENARIO,state=process.env.MOCK_STATE;
fs.appendFileSync(state+'/calls',endpoint+'\n');
if(api!=='api')process.exit(2);
if(endpoint==='repos/Rofikali/product-platform'){
 const count=Number(fs.readFileSync(state+'/privacy','utf8'))+1;
 fs.writeFileSync(state+'/privacy',String(count));
 console.log(scenario==='public'||(scenario==='privacy-flip'&&count===2)?'false':'true');
}else if(endpoint.endsWith('/refs/heads/main'))console.log(scenario==='drift'?'changed':process.env.MOCK_COMMIT);
else if(endpoint.includes('/commits/'))console.log(process.env.MOCK_TREE);
else if(endpoint.includes('/trees/'))console.log(JSON.stringify({sha:process.env.MOCK_TREE,truncated:false,tree:[{path:'public/demo.js',type:'blob',sha:scenario==='membership'?'wrong':process.env.MOCK_SHA,mode:'100644',size:scenario==='size'?26*1024*1024:Buffer.byteLength(process.env.MOCK_BYTES)}]}));
else if(endpoint.includes('/blobs/')){
 const b=Buffer.from(scenario==='tamper'?'tampered':process.env.MOCK_BYTES,'utf8');
 console.log(JSON.stringify({sha:process.env.MOCK_SHA,encoding:'base64',content:b.toString('base64'),size:b.length}));
}else process.exit(2);
