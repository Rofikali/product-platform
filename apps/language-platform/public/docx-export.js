// Deterministic, store-only Open XML package writer. Export only.
import {documentBlocks,PAGE_FONTS,PAGE_SIZES,pageSettings} from './documents.js';
export const DOCX_MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const MAX_DOCX_UNITS=65536,MAX_DOCX_PARAGRAPHS=4096,MAX_DOCX_BYTES=2*1024*1024;
const encoder=new TextEncoder();
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const TYPES=XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const RELS=XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;});
function checksum(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^table[(c^b)&255];return (c^0xffffffff)>>>0;}
function escapeText(s){return s.replace(/[&<>]/g,c=>c==='&'?'&amp;':c==='<'?'&lt;':'&gt;');}
export function docxSizeWarning(text,lines){
 if(text.length>MAX_DOCX_UNITS)return 'DOCX export supports up to 65,536 UTF-16 units.';
 if(lines>MAX_DOCX_PARAGRAPHS)return 'DOCX export supports up to 4,096 paragraphs.';
 return '';
}
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const rels='http://schemas.openxmlformats.org/package/2006/relationships';
function wordRun(text,style={},heading=false){
 const font=PAGE_FONTS[Object.hasOwn(PAGE_FONTS,style.font)?style.font:'sans'];
 const size=(PAGE_SIZES.includes(style.size)?style.size:heading?18:12)*2;
 const props='<w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'" w:cs="'+font+'"/>'+
  (style.bold||heading?'<w:b/><w:bCs/>':'')+(style.italic?'<w:i/><w:iCs/>':'')+
  '<w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/>'+(style.underline?'<w:u w:val="single"/>':'')+
  (style.highlight?'<w:highlight w:val="yellow"/>':'');
 const content=text.split('\t').map(part=>part?'<w:t xml:space="preserve">'+escapeText(part)+'</w:t>':'').join('<w:tab/>');
 return '<w:r><w:rPr>'+props+'</w:rPr>'+content+'</w:r>';
}
function styledXml(text,page){
 const {header,footer,numbers,margin}=page;
 pageSettings(null,{header,footer,numbers,margin});
 const pad=Math.round(margin*1440/25.4),width=11906-2*pad;
 const blocks=documentBlocks(text,page);
 let xml='',columns=0;
 const close=()=>{if(columns)xml+='</w:tbl>';columns=0;};
 for(const row of blocks){
  const tableRow=row.kind==='table';
  if(!tableRow||columns!==row.cells.length||row.breakBefore)close();
  const align=row.align==='justify'?'both':['left','center','right'].includes(row.align)?row.align:'left';
  const paragraph=parts=>{
   const properties=(row.breakBefore&&!tableRow?'<w:pageBreakBefore/>':'')+
    '<w:spacing w:after="0" w:line="348" w:lineRule="auto"/><w:jc w:val="'+align+'"/>'+
    (row.kind==='heading'?'<w:outlineLvl w:val="0"/>':'');
   return '<w:p><w:pPr>'+properties+'</w:pPr>'+(row.prefix?wordRun(row.prefix):'')+
    parts.map(p=>wordRun(p.text,p.style,row.kind==='heading')).join('')+'</w:p>';
  };
  if(!tableRow){xml+=paragraph(row.cells[0]);continue;}
  if(row.breakBefore)xml+='<w:p><w:pPr><w:pageBreakBefore/></w:pPr></w:p>';
  const cellWidth=Math.floor(width/row.cells.length);
  if(!columns){
   columns=row.cells.length;
   const borders=['top','left','bottom','right','insideH','insideV'].map(side=>'<w:'+side+' w:val="single" w:sz="5" w:color="586770"/>').join('');
   xml+='<w:tbl><w:tblPr><w:tblW w:w="'+width+'" w:type="dxa"/><w:tblBorders>'+borders+
    '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+
    ('<w:gridCol w:w="'+cellWidth+'"/>').repeat(columns)+'</w:tblGrid>';
  }
  xml+='<w:tr><w:trPr><w:cantSplit/></w:trPr>'+row.cells.map(cell=>'<w:tc><w:tcPr><w:tcW w:w="'+cellWidth+
   '" w:type="dxa"/></w:tcPr>'+paragraph(cell)+'</w:tc>').join('')+'</w:tr>';
 }
 close();
 const refs=(header?'<w:headerReference w:type="default" r:id="rHeader"/>':'')+
  (footer||numbers?'<w:footerReference w:type="default" r:id="rFooter"/>':'');
 const edge=['top','right','bottom','left'].map(d=>' w:'+d+'="'+pad+'"').join('');
 return XML+'<w:document xmlns:w="'+W+'" xmlns:r="'+office.slice(0,-1)+'"><w:body>'+xml+
  '<w:sectPr>'+refs+'<w:pgSz w:w="11906" w:h="16838"/><w:pgMar'+edge+
  ' w:header="340" w:footer="340" w:gutter="0"/></w:sectPr></w:body></w:document>';
}
function pageParts(page){
 const parts=[],links=[],types=[];
 const field=name=>'<w:fldSimple w:instr="'+name+'"><w:r><w:t>1</w:t></w:r></w:fldSimple>';
 function add(type,id,tag,body){
  const filename=type+'1.xml';
  links.push('<Relationship Id="'+id+'" Type="'+office+type+'" Target="'+filename+'"/>');
  types.push('<Override PartName="/word/'+filename+'" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.'+type+'+xml"/>');
  parts.push(['word/'+filename,XML+'<w:'+tag+' xmlns:w="'+W+'"><w:p>'+body+'</w:p></w:'+tag+'>']);
 }
 if(page?.header)add('header','rHeader','hdr',wordRun(page.header,{size:10}));
 if(page?.footer||page?.numbers)add('footer','rFooter','ftr',
  (page.footer?wordRun(page.footer,{size:10}):'')+
  (page.numbers?wordRun('   ',{size:10})+field('PAGE')+wordRun(' / ',{size:10})+field('NUMPAGES'):''));
 if(parts.length)parts.push(['word/_rels/document.xml.rels',XML+'<Relationships xmlns="'+rels+'">'+links.join('')+'</Relationships>']);
 return {parts,types:TYPES.replace('</Types>',types.join('')+'</Types>')};
}
export function documentXml(text,page=null){
 if(typeof text!=='string')throw new RangeError('DOCX export supports up to 65,536 UTF-16 units.');
 if(text.length>MAX_DOCX_UNITS)throw new RangeError(docxSizeWarning(text,0));
 if(/[\uD800-\uDFFF\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(text))throw new RangeError('DOCX export requires valid XML 1.0 text.');
 const lines=text.split(/\r\n|\r|\n/u);
 if(lines.length>MAX_DOCX_PARAGRAPHS)throw new RangeError(docxSizeWarning(text,lines.length));
 if(page)return styledXml(text.replace(/\r\n|\r/g,'\n'),page);
 const paragraphs=lines.map(line=>'<w:p><w:r>'+line.split('\t').map(s=>s?'<w:t xml:space="preserve">'+escapeText(s)+'</w:t>':'').join('<w:tab/>')+'</w:r></w:p>').join('');
 return XML+'<w:document xmlns:w="'+W+'"><w:body>'+paragraphs+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
}
export function exportDocx(text,page=null){
 const xml=documentXml(text,page),{types,parts}=pageParts(page);
 const members=[['[Content_Types].xml',types],['_rels/.rels',RELS],['word/document.xml',xml],...parts].map(([name,content])=>({name:encoder.encode(name),data:encoder.encode(content)}));
 let localSize=0,centralSize=0;
 for(const m of members){m.offset=localSize;m.crc=checksum(m.data);localSize+=30+m.name.length+m.data.length;centralSize+=46+m.name.length;}
 const size=localSize+centralSize+22;
 if(size>MAX_DOCX_BYTES)throw new RangeError('DOCX package exceeds 2 MiB.');
 const out=new Uint8Array(size),v=new DataView(out.buffer);
 const u16=(p,n)=>v.setUint16(p,n,true),u32=(p,n)=>v.setUint32(p,n,true);
 let p=0;
 for(const m of members){
  u32(p,0x04034b50);u16(p+4,20);u16(p+12,0x21);u32(p+14,m.crc);u32(p+18,m.data.length);u32(p+22,m.data.length);u16(p+26,m.name.length);
  out.set(m.name,p+30);out.set(m.data,p+30+m.name.length);p+=30+m.name.length+m.data.length;
 }
 for(const m of members){
  u32(p,0x02014b50);u16(p+4,20);u16(p+6,20);u16(p+14,0x21);u32(p+16,m.crc);u32(p+20,m.data.length);u32(p+24,m.data.length);u16(p+28,m.name.length);u32(p+42,m.offset);
  out.set(m.name,p+46);p+=46+m.name.length;
 }
 u32(p,0x06054b50);u16(p+8,members.length);u16(p+10,members.length);u32(p+12,centralSize);u32(p+16,localSize);
 return out;
}
