import assert from 'node:assert/strict';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
const expected=new Map([
 ['pdf-lib@1.17.1','MIT'],
 ['@pdf-lib/standard-fonts@1.0.0','MIT'],
 ['@pdf-lib/upng@1.0.1','MIT'],
 ['pako@1.0.11','(MIT AND Zlib)'],
 ['tslib@1.14.1','0BSD']
]);
const fonts=['Courier','Courier-Bold','Courier-BoldOblique','Courier-Oblique','Helvetica','Helvetica-Bold','Helvetica-BoldOblique','Helvetica-Oblique','Symbol','Times-Bold','Times-BoldItalic','Times-Italic','Times-Roman','ZapfDingbats'].sort();
const heading='## PDF worker dependency: ';
const marker='Font metrics and upstream attribution';
export function mainViteSection(bytes){
 const text=bytes.toString('utf8');assert.deepEqual(Buffer.from(text),bytes);
 const first=text.indexOf('\n'+heading);
 return Buffer.from(first<0?text:text.slice(0,first));
}
export function parsePdfWorkerReport(bytes,adobeBytes){
 assert.ok(bytes.length>0&&bytes.length<=4*1024*1024&&adobeBytes.length>0&&adobeBytes.length<=1024*1024);
 const text=bytes.toString('utf8');assert.deepEqual(Buffer.from(text),bytes);
 const start=text.indexOf('\n'+heading);assert.ok(start>=0,'missing PDF worker notice section');
 const suffix=text.slice(start+1),parts=suffix.split('\n'+marker+'\n');
 assert.equal(parts.length,2,'missing or repeated font attribution section');
 const worker=parts[0],font=parts[1].trim();assert.ok(font.length>0);
 const headings=[...worker.matchAll(/^## PDF worker dependency: ((?:@[a-z0-9._-]+\/)?[a-z0-9._-]+)@([0-9][a-z0-9.+-]{0,127}) \((.+)\)$/gm)];
 assert.equal(headings.length,expected.size);assert.equal(headings[0].index,0);
 const seen=new Set();
 const rows=headings.map((m,i)=>{
  const name=m[1],version=m[2],identifier=m[3],id=name+'@'+version;
  assert.ok(expected.has(id)&&!seen.has(id),'unrecognized or duplicate PDF worker identity '+id);seen.add(id);
  assert.equal(identifier,expected.get(id),'PDF worker license expression drift');
  const body=worker.slice(m.index+m[0].length,headings[i+1]?.index??worker.length).trim();
  assert.ok(body.length>0&&Buffer.byteLength(body)<=1024*1024,'missing or oversized worker notice');
  return {name,version,identifier,noticeTextPresent:true,noticeTextSha256:digest(Buffer.from(body))};
 }).sort((a,b)=>(a.name+'@'+a.version).localeCompare(b.name+'@'+b.version,'en'));
 const observed=[...font.matchAll(/^([A-Za-z][A-Za-z-]*):[ \t]+\S.*$/gm)].map(m=>m[1]).filter(n=>fonts.includes(n)).sort();
 assert.deepEqual(observed,fonts,'font metric attribution inventory drift');
 assert.equal(gitBlobId(adobeBytes),'6dada97b1f761948b988eefd0de6a6ad743eb3c4','Adobe Core14 attribution source changed');
 return {rows,fontMetricNames:fonts,fontAttributionSha256:digest(Buffer.from(font)),adobeNoticeSha256:digest(adobeBytes),adobeNoticePath:'_nuxt/Adobe-Core14-MustRead.html.txt'};
}
