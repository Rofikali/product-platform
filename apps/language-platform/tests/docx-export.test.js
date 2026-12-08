import test from 'node:test';import assert from 'node:assert/strict';import {crc32} from 'node:zlib';import {exportDocx,documentXml,DOCX_MIME,MAX_DOCX_UNITS,MAX_DOCX_PARAGRAPHS,MAX_DOCX_BYTES} from '../public/docx-export.js';
// Independent central-directory reader and platform CRC oracle.
function readPackage(bytes){
 const b=Buffer.from(bytes),end=b.length-22;assert.equal(b.readUInt32LE(end),0x06054b50);assert.equal(b.readUInt16LE(end+20),0);
 const count=b.readUInt16LE(end+10),offset=b.readUInt32LE(end+16);assert.equal(count,3);assert.equal(b.readUInt16LE(end+8),count);assert.equal(offset+b.readUInt32LE(end+12),end);
 const entries=new Map();let p=offset,localEnd=0;
 for(let i=0;i<count;i++){
  assert.equal(b.readUInt32LE(p),0x02014b50);assert.equal(b.readUInt16LE(p+8),0);assert.equal(b.readUInt16LE(p+10),0);
  const n=b.readUInt16LE(p+28),size=b.readUInt32LE(p+24),local=b.readUInt32LE(p+42),name=b.toString('utf8',p+46,p+46+n);
  assert.equal(b.readUInt32LE(p+20),size);assert.equal(local,localEnd);assert.equal(b.readUInt32LE(local),0x04034b50);assert.equal(b.readUInt16LE(local+6),0);assert.equal(b.readUInt16LE(local+8),0);assert.equal(b.readUInt32LE(local+18),size);assert.equal(b.readUInt32LE(local+22),size);assert.equal(b.readUInt16LE(local+26),n);assert.equal(b.readUInt16LE(local+28),0);
  assert.equal(b.toString('utf8',local+30,local+30+n),name);
  const data=b.subarray(local+30+n,local+30+n+size),crc=crc32(data);
  assert.equal(b.readUInt32LE(p+16),crc);assert.equal(b.readUInt32LE(local+14),crc);assert.ok(!entries.has(name));entries.set(name,data.toString('utf8'));
  localEnd=local+30+n+size;p+=46+n;
 }
 assert.equal(localEnd,offset);assert.equal(p,end);return entries;
}
test('minimal fixed three-part package, relationships, MIME and independent CRC',()=>{const files=readPackage(exportDocx('অসমীয়া'));assert.deepEqual([...files.keys()],['[Content_Types].xml','_rels/.rels','word/document.xml']);assert.match(files.get('[Content_Types].xml'),/PartName="\/word\/document.xml"/);assert.match(files.get('_rels/.rels'),/Target="word\/document.xml"/);assert.ok(files.get('word/document.xml').includes('অসমীয়া'));assert.equal(DOCX_MIME,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');});
test('escape user markup, preserve whitespace, tabs, blank lines and supplementary characters',()=>{const xml=readPackage(exportDocx(' ৰৱ & <w:r> 😀 \tক\r\n\nend ')).get('word/document.xml');assert.ok(xml.includes(' ৰৱ &amp; &lt;w:r&gt; 😀 </w:t><w:tab/><w:t xml:space="preserve">ক'));assert.equal((xml.match(/<w:p>/g)||[]).length,3);assert.ok(xml.includes('<w:p><w:r></w:r></w:p>'));assert.ok(xml.includes('>end </w:t>'));assert.ok(xml.includes('w:w="11906" w:h="16838"'));});
test('no injected external relationship, macro, arbitrary name or extra part; deterministic output',()=>{const t='</w:t><Relationship TargetMode="External" Target="https://example.test"/>';const a=exportDocx(t),b=exportDocx(t);assert.deepEqual(a,b);const files=readPackage(a);assert.ok(!files.get('word/document.xml').includes('<Relationship'));assert.ok(!files.get('_rels/.rels').includes('TargetMode'));assert.equal(files.size,3);});
test('input and paragraph limits; valid empty and exact boundary',()=>{assert.throws(()=>exportDocx('a'.repeat(MAX_DOCX_UNITS+1)));assert.throws(()=>exportDocx('\n'.repeat(MAX_DOCX_PARAGRAPHS)));assert.ok(exportDocx('a'.repeat(MAX_DOCX_UNITS)).length<MAX_DOCX_BYTES);assert.ok(exportDocx('\n'.repeat(MAX_DOCX_PARAGRAPHS-1)).length<MAX_DOCX_BYTES);assert.ok(documentXml('').includes('<w:p>'));});
test('reject invalid XML characters and split pairs, accept canonical variants without normalization',()=>{for(const s of [null,{},'\u0000','\u000b','\u001f','\ufffe','\uffff','\ud800','\udc00'])assert.throws(()=>exportDocx(s));for(const s of ['é','e\u0301','😀','ৰৱ','\u200d','\t'])assert.equal(readPackage(exportDocx(s)).size,3);assert.notEqual(documentXml('é'),documentXml('e\u0301'));});
test('escaped high-expansion fixture remains bounded and intact',()=>{const s='&'.repeat(MAX_DOCX_UNITS);const b=exportDocx(s);assert.ok(b.length<MAX_DOCX_BYTES);assert.equal((readPackage(b).get('word/document.xml').match(/&amp;/g)||[]).length,MAX_DOCX_UNITS);});
