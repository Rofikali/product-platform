// Static candidate CSP. Exact generated HTML is the hash source, not a trust certification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inventory} from './native-free-static-evidence.mjs';
export function candidateHeaders(scripts){
 assert.ok(Array.isArray(scripts)&&scripts.length<=64,'inline script count limit');
 const hashes=new Set();
 for(const text of scripts){
  assert.ok(typeof text==='string'&&Buffer.byteLength(text)<=256*1024,'inline script limit');
  hashes.add("'sha256-"+createHash('sha256').update(text,'utf8').digest('base64')+"'");
 }
 const csp=["default-src 'none'",["script-src 'self'",...Array.from(hashes).sort()].join(' '),"script-src-attr 'none'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self'","connect-src 'self'","object-src 'none'","base-uri 'none'","frame-ancestors 'none'","frame-src 'none'","form-action 'none'","worker-src 'none'","media-src 'none'","manifest-src 'self'"].join('; ');
 assert.ok(csp.length<=1800,'candidate CSP exceeds diagnostic header limit');
 return {'content-security-policy':csp,'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','permissions-policy':'camera=(), microphone=(), geolocation=()'};
}
export function inspectScripts(parsed,origin){
 assert.ok(parsed&&parsed.baseCount===0&&parsed.eventAttributes===0&&Array.isArray(parsed.scripts)&&parsed.scripts.length<=128,'unexpected generated HTML script surface');
 const texts=[];
 for(const script of parsed.scripts){
  assert.ok(typeof script.type==='string'&&typeof script.text==='string'&&(script.src===null||typeof script.src==='string'),'invalid script metadata');
  const type=script.type.trim().toLowerCase();
  if(['application/json','application/ld+json'].includes(type)){
   assert.equal(script.src,null,'external data script not admitted');continue;
  }
  assert.ok(['','module','text/javascript','application/javascript','importmap'].includes(type),'unreviewed script type');
  if(script.src!==null){
   const url=new URL(script.src,origin);
   assert.equal(url.origin,origin,'external script source');
   assert.ok(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password,'invalid script source');
   assert.equal(script.text.trim(),'','unexpected inline content in external script');
  }else if(script.text.length)texts.push(script.text);
 }
 return texts;
}
export async function collectHeaders(rootPath){
 const root=resolve(rootPath);
 const html=inventory(root).rows.filter(row=>row.path.endsWith('.html'));
 assert.ok(html.length>0&&html.length<=20,'HTML inventory outside diagnostic bounds');
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:true});
 const origin='http://127.0.0.1:42199';
 const inspection=origin+'/__csp_inspection';
 const scripts=[];
 try{
  for(const row of html){
   assert.ok(row.bytes<=2*1024*1024,'HTML exceeds inspection limit');
   const bytes=readFileSync(join(root,row.path));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,'HTML changed during inspection');
   const ctx=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'});
   try{
    await ctx.route('**/*',route=>route.request().url()===inspection&&route.request().isNavigationRequest()
     ?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:bytes})
     :route.abort());
    const page=await ctx.newPage();
    await page.goto(inspection,{waitUntil:'domcontentloaded',timeout:15000});
    const parsed=await page.evaluate(()=>({
     prefetchCount:(function count(root){
      return Array.from(root.querySelectorAll('link')).filter(l=>l.relList.contains('prefetch')).length+
       Array.from(root.querySelectorAll('template')).reduce((n,t)=>n+count(t.content),0);
     })(document),
     baseCount:document.querySelectorAll('base').length,
     eventAttributes:Array.from(document.querySelectorAll('*')).reduce((n,e)=>n+Array.from(e.attributes).filter(a=>/^on/i.test(a.name)).length,0),
     scripts:Array.from(document.querySelectorAll('script')).map(s=>({type:s.getAttribute('type')??'',src:s.getAttribute('src'),text:s.textContent??''}))
    }));
    assert.equal(parsed.prefetchCount,0,'unexpected speculative prefetch hint in generated HTML');
    scripts.push(...inspectScripts(parsed,origin));
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
 return {headers:candidateHeaders(scripts),htmlFiles:html.length,inlineHashes:new Set(scripts).size};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3,'explicit detached header output path required');
 const result=await collectHeaders('.output/public');
 const body='/*\n'+Object.entries(result.headers).map(([key,value])=>'  '+key+': '+value).join('\n')+'\n';
 writeFileSync(process.argv[2],body,{flag:'wx'});
 console.log('STATIC_CSP_EVIDENCE '+JSON.stringify({htmlFiles:result.htmlFiles,inlineHashes:result.inlineHashes,headerSha256:createHash('sha256').update(body).digest('hex'),status:'diagnostic-not-approved'}));
}
