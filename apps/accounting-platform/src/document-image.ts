// Local document images, generated from reviewed typed rows, not screenshots.
export type DocumentImageFormat='png'|'jpeg'
export type DocumentImageSheet=Readonly<{title:string;headings:readonly string[];widths:readonly number[];rows:readonly (readonly string[])[];notes:readonly string[]}>
export const A4_IMAGE_WIDTH=2480,A4_IMAGE_HEIGHT=3508
const MARGIN=100,LINE=54,FONT='Accounting Assamese, sans-serif'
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
export async function renderDocumentImages(sheet:DocumentImageSheet,format:DocumentImageFormat){
 if(!['png','jpeg'].includes(format)||sheet.headings.length<1||sheet.headings.length>12||sheet.widths.length!==sheet.headings.length||sheet.rows.length>300||sheet.notes.length>12||sheet.widths.some(x=>!Number.isFinite(x)||x<=0)||sheet.rows.some(row=>row.length!==sheet.headings.length))throw Error('DOCUMENT_IMAGE_SHAPE')
 if([sheet.title,...sheet.headings,...sheet.notes,...sheet.rows.flat()].some(s=>typeof s!=='string'||s.length>1000))throw Error('DOCUMENT_IMAGE_TEXT_LIMIT')
 await loadAssameseFont()
 const canvas=document.createElement('canvas');canvas.width=A4_IMAGE_WIDTH;canvas.height=A4_IMAGE_HEIGHT
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('DOCUMENT_IMAGE_CANVAS')
 const usable=canvas.width-2*MARGIN,sum=sheet.widths.reduce((a,b)=>a+b,0),widths=sheet.widths.map(w=>usable*w/sum)
 const out:Blob[]=[];let totalBytes=0
 let cursor=0,y=MARGIN
 const bodyFont='40px '+FONT,headerFont='40px '+FONT
 function paragraph(text:string,size:number){
   ctx!.font=size+'px '+FONT;ctx!.fillStyle='#111'
   const lines=wrap(ctx!,text,usable)
   for(const line of lines){ctx!.fillText(line,MARGIN,y+size);y+=size+14}
   y+=16
 }
 function gridRow(values:readonly string[],header:boolean,draw:boolean){
   ctx!.font=header?headerFont:bodyFont
   const cells=values.map((text,i)=>wrap(ctx!,text,widths[i]!-24))
   const height=Math.max(90,...cells.map(lines=>lines.length*LINE+30))
   if(draw){
     let x=MARGIN
     for(const [i,lines] of cells.entries()){
       const w=widths[i]!
       ctx!.fillStyle=header?'#e8e8e8':'#fff';ctx!.fillRect(x,y,w,height)
       ctx!.strokeStyle='#222';ctx!.lineWidth=2;ctx!.strokeRect(x,y,w,height)
       ctx!.fillStyle='#111';for(const [j,line] of lines.entries())ctx!.fillText(line,x+12,y+45+j*LINE)
       x+=w
     }
     y+=height
   }
   return height
 }
 try{
   do{
     if(out.length>=20)throw Error('DOCUMENT_IMAGE_PAGE_LIMIT')
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);y=MARGIN
     paragraph(sheet.title,66)
     for(const note of sheet.notes)paragraph(note,32)
     if(y+gridRow(sheet.headings,true,false)>canvas.height-MARGIN-80)throw Error('DOCUMENT_IMAGE_HEADER_TOO_TALL')
     gridRow(sheet.headings,true,true)
     const start=cursor
     while(cursor<sheet.rows.length){
       const row=sheet.rows[cursor]!,height=gridRow(row,false,false)
       if(y+height>canvas.height-MARGIN-80)break
       gridRow(row,false,true);cursor++
     }
     if(cursor===start&&cursor<sheet.rows.length)throw Error('DOCUMENT_IMAGE_ROW_TOO_TALL')
     ctx.font='32px '+FONT;ctx.fillStyle='#333';ctx.fillText('Training document · Page '+(out.length+1),MARGIN,canvas.height-MARGIN)
     const type=format==='png'?'image/png':'image/jpeg'
     const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('DOCUMENT_IMAGE_ENCODING')),type,format==='jpeg'?0.92:undefined))
     if(blob.type!==type||blob.size<16||blob.size>12*1024*1024)throw Error('DOCUMENT_IMAGE_OUTPUT_LIMIT')
     totalBytes+=blob.size;if(totalBytes>48*1024*1024)throw Error('DOCUMENT_IMAGE_BATCH_LIMIT')
     out.push(blob)
   }while(cursor<sheet.rows.length)
   return out
 }finally{canvas.width=canvas.height=0}
}
