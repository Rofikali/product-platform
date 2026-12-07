import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {chromium} from 'playwright';
const root=process.argv[2];
const paths={'/':['fixtures/design-system/preview.html','text/html'],'/styles.css':['packages/design-system/styles.css','text/css'],'/tokens.css':['packages/design-system/tokens.css','text/css']};
const server=createServer((req,res)=>{
 const entry=paths[req.url];
 if(!entry){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':entry[1],'Content-Security-Policy':"default-src 'none'; style-src 'self'; frame-ancestors 'none'"}).end(readFileSync(join(root,entry[0])));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1000,height:800},colorScheme:'light'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 const theme=async (value,scheme)=>{await page.emulateMedia({colorScheme:scheme});await page.locator('main').evaluate((e,v)=>e.dataset.theme=v,value);};
 const palette=()=>page.evaluate(()=>{
  const css=s=>getComputedStyle(document.querySelector(s));
  const lum=s=>{const a=s.match(/\d+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2];};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  return {scheme:css('main').colorScheme,bg:css('main').backgroundColor,ratios:[ratio(css('main').color,css('main').backgroundColor),ratio(css('#muted').color,css('#first').backgroundColor),ratio(css('#primary').color,css('#primary').backgroundColor),ratio(css('#title').color,css('#title').backgroundColor),ratio(css('#error').color,css('#first').backgroundColor),ratio(css('.pp-link').color,css('#first').backgroundColor)],focusRatio:ratio(css('main').getPropertyValue('--pp-focus').trim()==='#1d4ed8'?'rgb(29,78,216)':'rgb(147,197,253)',css('#first').backgroundColor),outside:css('#outside button').getPropertyValue('--pp-accent').trim()};
 });
 for(const [value,scheme,expected] of [['light','dark','light'],['dark','light','dark'],['auto','dark','dark'],['auto','light','light']]){
  await theme(value,scheme);const result=await palette();
  assert.equal(result.scheme,expected);
  assert.ok(result.ratios.every(x=>x>=4.5),JSON.stringify(result));
  assert.ok(result.focusRatio>=3);
  assert.equal(result.outside,'');
 }
 await theme('light','light');
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'title');
 assert.equal(await page.locator('#title').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'primary');
 assert.ok(await page.locator('#primary').evaluate(e=>e.getBoundingClientRect().height>=44&&getComputedStyle(e).outlineWidth==='3px'));
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'View options');
 assert.equal(await page.getByRole('button',{name:'Unavailable'}).isDisabled(),true);
 assert.equal(await page.getByRole('textbox',{name:'Document title'}).count(),1);
 assert.equal(await page.locator('#title').getAttribute('aria-describedby'),'error');
 assert.ok(await page.locator('#second').evaluate(e=>e.getBoundingClientRect().top===document.querySelector('#first').getBoundingClientRect().top),'desktop columns');
 for(const dir of ['ltr','rtl']){
  await page.setViewportSize({width:320,height:800});
  await page.locator('main').evaluate((e,d)=>e.dir=d,dir);
  const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,stack:document.querySelector('#second').getBoundingClientRect().top>document.querySelector('#first').getBoundingClientRect().top}));
  assert.deepEqual(layout,{overflow:false,stack:true});
 }
 await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});
 await page.locator('#title').focus();
 assert.equal(await page.locator('#title').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
 assert.deepEqual(errors,[]);
 console.log('Shared CSS: four theme combinations, contrast, keyboard focus, disabled control, scoped styles, mobile LTR/RTL and forced-colors checks passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
