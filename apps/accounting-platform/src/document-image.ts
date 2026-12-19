// Local document images, generated from reviewed typed rows, not screenshots.
export type DocumentImageFormat='png'|'jpeg'
export type DocumentImageSheet=Readonly<{title:string;headings:readonly string[];widths:readonly number[];rows:readonly (readonly string[])[];notes:readonly string[];datedEntryInk?:'blue';layout?:'annual';footerRows?:number}>
export const A4_IMAGE_WIDTH=2480,A4_IMAGE_HEIGHT=3508
const MARGIN=100,FONT='Accounting Assamese, sans-serif'
// Annual bank draft: 3 status notes + parent hash + 8 raster hashes + one cash boundary evidence note.
const MAX_DOCUMENT_NOTES=13
let fontReady:Promise<void>|undefined
function loadAssameseFont(){
 if(!fontReady)fontReady=(async()=>{
   const face=new FontFace('Accounting Assamese','url(/document-fonts/noto-sans-bengali.woff2)',{weight:'400',style:'normal'})
   document.fonts.add(await face.load())
 })().catch(e=>{fontReady=undefined;throw e})
 return fontReady
}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){
 const result:string[]=[]
 // Grapheme boundaries preserve Assamese conjuncts and combining characters.
 const segments=new Intl.Segmenter('as',{granularity:'grapheme'})
 for(const paragraph of text.split(/\r?\n/)){
   let line=''
   for(const {segment} of segments.segment(paragraph)){
     if(ctx.measureText(segment).width>max)throw Error('DOCUMENT_IMAGE_CELL_WIDTH')
     if(line&&ctx.measureText(line+segment).width>max){result.push(line);line=segment}
     else line+=segment
   }
   result.push(line)
 }
 return result
}
export function renderDocumentImages(sheet:DocumentImageSheet,format:DocumentImageFormat,current:()=>boolean=()=>true){
 return renderSheet(sheet,format,current,0)
}
async function renderSheet(sheet:DocumentImageSheet,format:DocumentImageFormat,current:()=>boolean,previousPages:number){
 if((sheet.layout!==undefined&&sheet.layout!=='annual')||(sheet.datedEntryInk!==undefined&&sheet.datedEntryInk!=='blue')||!['png','jpeg'].includes(format)||sheet.headings.length<1||sheet.headings.length>12||sheet.widths.length!==sheet.headings.length||sheet.rows.length>300||sheet.notes.length>MAX_DOCUMENT_NOTES||sheet.widths.some(x=>!Number.isFinite(x)||x<=0)||sheet.rows.some(row=>row.length!==sheet.headings.length))throw Error('DOCUMENT_IMAGE_SHAPE')
 if([sheet.title,...sheet.headings,...sheet.notes,...sheet.rows.flat()].some(s=>typeof s!=='string'||s.length>1000))throw Error('DOCUMENT_IMAGE_TEXT_LIMIT')
 const footerRows=sheet.footerRows??0
 if(sheet.layout==='annual'&&(sheet.headings.length!==9||sheet.rows.length!==19||![0,1,2,3].includes(footerRows)))throw Error('DOCUMENT_REGISTER_SHAPE')
 if(sheet.layout!=='annual'&&footerRows!==0)throw Error('DOCUMENT_REGISTER_SHAPE')
 await loadAssameseFont()
 const canvas=document.createElement('canvas');canvas.width=A4_IMAGE_WIDTH;canvas.height=A4_IMAGE_HEIGHT
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('DOCUMENT_IMAGE_CANVAS')
 const usable=canvas.width-2*MARGIN,sum=sheet.widths.reduce((a,b)=>a+b,0),widths=sheet.widths.map(w=>usable*w/sum)
 const out:Blob[]=[];let totalBytes=0
 let cursor=0,y=MARGIN
 // Keep all 19 rows and all provenance on ordinary annual forms. Measure
 // wrapped lines first and allow physical continuation for longer entries.
 const annual=sheet.layout==='annual',lineHeight=annual?48:54
 const bodyFont=(annual?'36px ':'40px ')+FONT,headerFont=bodyFont
 function paragraph(text:string,size:number,center=false){
   ctx!.font=size+'px '+FONT;ctx!.fillStyle='#111'
   const lines=wrap(ctx!,text,usable)
   for(const line of lines){ctx!.fillText(line,center?(canvas.width-ctx!.measureText(line).width)/2:MARGIN,y+size);y+=size+(annual?9:14)}
   y+=annual?4:16
 }
 // Seven headings, with two physical money columns under each of Cash
 // and Bank. Draw from the same widths as the body to avoid any drift.
 function registerHeader(){
   ctx!.font='32px '+FONT
   const grouped=[4,6].map(i=>{
     const match=/^(.+) (টকা|\(Rs\))$/.exec(sheet.headings[i]!)
     if(!match)throw Error('DOCUMENT_REGISTER_HEADER')
     return {i,group:wrap(ctx!,match[1]!,widths[i]!+widths[i+1]!-24),
       left:wrap(ctx!,match[2]!,widths[i]!-24),right:wrap(ctx!,sheet.headings[i+1]!,widths[i+1]!-24)}
   })
   const simple=sheet.headings.map((h,i)=>i<4||i===8?wrap(ctx!,h,widths[i]!-24):[])
   const top=42*Math.max(...grouped.map(g=>g.group.length))+18
   const height=Math.max(top+42*Math.max(...grouped.map(g=>Math.max(g.left.length,g.right.length)))+18,42*Math.max(...simple.map(lines=>lines.length))+24)
   if(y+height>canvas.height-MARGIN-80)throw Error('DOCUMENT_IMAGE_HEADER_TOO_TALL')
   const cell=(x:number,t:number,w:number,h:number,lines:string[])=>{
     ctx!.strokeStyle='#000';ctx!.lineWidth=2;ctx!.strokeRect(x,t,w,h)
     ctx!.fillStyle='#111'
     for(const [j,line] of lines.entries())ctx!.fillText(line,x+(w-ctx!.measureText(line).width)/2,t+(h-lines.length*42)/2+33+j*42)
   }
   let x=MARGIN
   for(const [i,lines] of simple.entries()){
     const w=widths[i]!,pair=grouped.find(g=>g.i===i)
     if(pair){
       const next=widths[i+1]!
       cell(x,y,w+next,top,pair.group)
       cell(x,y+top,w,height-top,pair.left)
       cell(x+w,y+top,next,height-top,pair.right)
     }else if(lines.length)cell(x,y,w,height,lines)
     x+=w
   }
   y+=height
 }
 function gridRow(values:readonly string[],header:boolean,draw:boolean,extra=0){
   ctx!.font=header?headerFont:bodyFont
   const cells=values.map((text,i)=>wrap(ctx!,text,widths[i]!-24))
   const height=extra+Math.max(annual?84:90,...cells.map(lines=>lines.length*lineHeight+30))
   if(draw){
     let x=MARGIN
     for(const [i,lines] of cells.entries()){
       const w=widths[i]!
       ctx!.fillStyle=header?'#e8e8e8':'#fff';ctx!.fillRect(x,y,w,height)
       ctx!.strokeStyle=annual?'#000':'#222';ctx!.lineWidth=2;ctx!.strokeRect(x,y,w,height)
       ctx!.fillStyle=!header&&sheet.datedEntryInk==='blue'&&/^[0-9০-৯]{2}\/[0-9০-৯]{2}\/[0-9০-৯]{2}$/.test(values[0]??'')?'#153a83':'#111'
       for(const [j,line] of lines.entries()){
         const start=annual&&i>=4?x+w-12-ctx!.measureText(line).width:x+12
         ctx!.fillText(line,start,y+45+Math.floor(extra/2)+j*lineHeight)
       }
       x+=w
     }
     y+=height
   }
   return height
 }
 try{
   do{
     if(!current())throw Error('DOCUMENT_PDF_CANCELLED')
     if(out.length>=20)throw Error('DOCUMENT_IMAGE_PAGE_LIMIT')
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);y=MARGIN
     paragraph(sheet.title,annual?52:66,annual)
     for(const note of sheet.notes)paragraph(note,annual?29:32)
     const bottom=canvas.height-MARGIN-80
     if(annual)registerHeader()
     else{
       if(y+gridRow(sheet.headings,true,false)>bottom)throw Error('DOCUMENT_IMAGE_HEADER_TOO_TALL')
       gridRow(sheet.headings,true,true)
     }
     const start=cursor
     // Distribute available space over the ruled form. If text wraps beyond
     // one page, keep its natural height and repeat the header on overflow.
     const heights=annual?sheet.rows.map(row=>gridRow(row,false,false)):[]
     const extra=annual&&cursor===0?Math.max(0,Math.floor((bottom-y-heights.reduce((a,b)=>a+b,0))/heights.length)):0
     while(cursor<sheet.rows.length){
       const row=sheet.rows[cursor]!,height=heights[cursor]??gridRow(row,false,false)
       if(cursor===sheet.rows.length-footerRows&&y+heights.slice(cursor).reduce((a,b)=>a+b+extra,0)>bottom)break
       if(y+height+extra>bottom)break
       gridRow(row,false,true,extra);cursor++
     }
     if(cursor===start&&cursor<sheet.rows.length)throw Error('DOCUMENT_IMAGE_ROW_TOO_TALL')
     ctx.font='32px '+FONT;ctx.fillStyle='#333';ctx.fillText('Training document · Page '+(previousPages+out.length+1),MARGIN,canvas.height-MARGIN)
     const type=format==='png'?'image/png':'image/jpeg'
     const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('DOCUMENT_IMAGE_ENCODING')),type,format==='jpeg'?0.92:undefined))
     if(blob.type!==type||blob.size<16||blob.size>12*1024*1024)throw Error('DOCUMENT_IMAGE_OUTPUT_LIMIT')
     totalBytes+=blob.size;if(totalBytes>48*1024*1024)throw Error('DOCUMENT_IMAGE_BATCH_LIMIT')
     out.push(blob)
   }while(cursor<sheet.rows.length)
   return out
 }finally{canvas.width=canvas.height=0}
}


// Minimal raster PDF container for trusted JPEGs generated by the local
// document renderer. No user-provided PDF syntax, text interpolation or links.
export const ACCOUNTING_PDF_EXPORT_PAGE_LIMIT=180
export const ACCOUNTING_PDF_EXPORT_BYTE_LIMIT=64*1024*1024
export async function renderDocumentPdf(sheets:readonly DocumentImageSheet[],current:()=>boolean=()=>true,progress?:(completed:number,total:number)=>void){
 if(!sheets.length||sheets.length>ACCOUNTING_PDF_EXPORT_PAGE_LIMIT)throw Error('DOCUMENT_PDF_PAGE_LIMIT')
 const images:Blob[]=[];let bytes=0
 for(const [index,sheet] of sheets.entries()){
   if(!current())throw Error('DOCUMENT_PDF_CANCELLED')
   // A sheet can wrap onto several A4 pages. Count the pages already encoded.
   const rendered=await renderSheet(sheet,'jpeg',current,images.length)
   if(!current())throw Error('DOCUMENT_PDF_CANCELLED')
   for(const image of rendered){
     bytes+=image.size
     if(image.type!=='image/jpeg'||images.length>=ACCOUNTING_PDF_EXPORT_PAGE_LIMIT||bytes>ACCOUNTING_PDF_EXPORT_BYTE_LIMIT-1024*1024)throw Error('DOCUMENT_PDF_OUTPUT_LIMIT')
     images.push(image)
   }
   progress?.(index+1,sheets.length)
 }
 const parts:(string|Blob)[]=[],offsets=[0];let position=0
 const append=(part:string|Blob)=>{parts.push(part);position+=typeof part==='string'?part.length:part.size}
 const object=(id:number,body:string|readonly (string|Blob)[])=>{
   if(id!==offsets.length)throw Error('DOCUMENT_PDF_OBJECT_ORDER')
   offsets.push(position);append(id+' 0 obj\n')
   if(typeof body==='string')append(body);else for(const part of body)append(part)
   append('\nendobj\n')
 }
 append('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 for(const [i,image] of images.entries()){
   const page=3+i*3,stream=page+1,picture=page+2
   object(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+picture+' 0 R >> >> /Contents '+stream+' 0 R >>')
   const drawing='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n'
   object(stream,'<< /Length '+drawing.length+' >>\nstream\n'+drawing+'endstream')
   object(picture,['<< /Type /XObject /Subtype /Image /Width '+A4_IMAGE_WIDTH+' /Height '+A4_IMAGE_HEIGHT+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.size+' >>\nstream\n',image,'\nendstream'])
 }
 const xref=position
 append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const offset of offsets.slice(1))append(String(offset).padStart(10,'0')+' 00000 n \n')
 append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
 if(position>ACCOUNTING_PDF_EXPORT_BYTE_LIMIT||!current())throw Error('DOCUMENT_PDF_OUTPUT_LIMIT')
 const blob=new Blob(parts,{type:'application/pdf'})
 if(blob.size!==position)throw Error('DOCUMENT_PDF_OFFSET')
 return {blob,pageCount:images.length}
}
