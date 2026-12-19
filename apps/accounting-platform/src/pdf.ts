import {BANK_PDF_PAGE_LIMIT,BANK_PDF_TOTAL_PIXELS,BANK_PDF_TOTAL_PNG_BYTES,validateAccountingPdfBatch,sampleAccountingPdfRaster,type AccountingPdfPage,type FinacleDigitalPage,type FinaclePdfTextRun} from './config'

export type PdfPageTiming=Readonly<{page:number;pixels:number;pngBytes:number;textMs:number;renderMs:number;sampleMs:number;encodeMs:number;hashMs:number}>
const elapsed=(start:number)=>Math.max(0,Math.round(performance.now()-start))
const maxBytes=12*1024*1024,maxSide=4096,maxPixels=8_000_000
// Encoded scanner images may exceed the normalized OCR raster dimensions.
// Bound source decoding separately (16M pixels, up to ~64 MB RGBA per image).
const maxEmbeddedImagePixels=16_000_000
const hex=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
export function isAccountingPdf(file:File){
 return file.type==='application/pdf'||(/\.pdf$/i.test(file.name)&&['','application/octet-stream'].includes(file.type))
}
// Only the exact pinned static renderer/worker are shipped. There is no PDF
// viewer, URL loader, attachment, form, action, annotation or scripting UI.
export async function renderAccountingPdf(file:File,signal:AbortSignal,readBankText=false,onPage?:(page:number,total:number)=>void){
 if(!isAccountingPdf(file)||file.size<8||file.size>maxBytes)throw Error('PDF_INPUT_LIMIT')
 if(signal.aborted)throw Error('PDF_CANCELLED')
 const started=performance.now(),timings:PdfPageTiming[]=[]
 const bytes=await file.arrayBuffer()
 if(signal.aborted)throw Error('PDF_CANCELLED')
 if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('PDF_SIGNATURE')
 const parentSha256=await hex(bytes)
 if(signal.aborted)throw Error('PDF_CANCELLED')
 const moduleUrl=new URL('/pdf/pdf.mjs',location.origin).href
 const pdf:typeof import('pdfjs-dist')=await import(/* @vite-ignore */ moduleUrl)
 if(pdf.version!=='6.5.438')throw Error('PDF_RENDERER_VERSION')
 if(signal.aborted)throw Error('PDF_CANCELLED')
 pdf.GlobalWorkerOptions.workerSrc=new URL('/pdf/pdf.worker.mjs',location.origin).href
 const task=pdf.getDocument({data:new Uint8Array(bytes),disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,maxImageSize:maxEmbeddedImagePixels,canvasMaxAreaInBytes:32_000_000,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,disableWorkerRendering:true,isEvalSupported:false} as Parameters<typeof pdf.getDocument>[0])
 let timer:ReturnType<typeof setTimeout>|undefined,abort:()=>void=()=>{},rejectPassword:(reason:Error)=>void=()=>{}
 const deadline=new Promise<never>((_,reject)=>{
   timer=setTimeout(()=>reject(Error('PDF_TIMEOUT')),readBankText?60000:30000)
   abort=()=>reject(Error('PDF_CANCELLED'));signal.addEventListener('abort',abort,{once:true})
   rejectPassword=reject
 })
 task.onPassword=()=>rejectPassword(Error('PDF_PASSWORD_UNSUPPORTED'))
 const bounded=<T>(p:Promise<T>)=>Promise.race([p,deadline])
 let canvas:HTMLCanvasElement|undefined,render:{promise:Promise<unknown>;cancel:()=>void}|undefined
 try{
   if(signal.aborted)abort()
   const doc=await bounded(task.promise)
   if(!Number.isSafeInteger(doc.numPages)||doc.numPages<1||doc.numPages>(readBankText?BANK_PDF_PAGE_LIMIT:2))throw Error('PDF_PAGE_LIMIT')
   const files:File[]=[],pages:AccountingPdfPage[]=[],digital:(FinacleDigitalPage|null)[]=[]
   let totalPixels=0,totalPngBytes=0
   for(let index=1;index<=doc.numPages;index++){
     if(signal.aborted)throw Error('PDF_CANCELLED')
     onPage?.(index,doc.numPages)
     const page=await bounded(doc.getPage(index)),base=page.getViewport({scale:1})
     if(!Number.isFinite(base.width)||!Number.isFinite(base.height)||base.width<=0||base.height<=0)throw Error('PDF_RASTER_LIMIT')
     // Target OCR resolution without crossing existing image constraints.
     const scale=Math.min(2048/Math.max(base.width,base.height),4095/base.width,4095/base.height,Math.sqrt(7_990_000/(base.width*base.height)))
     const viewport=page.getViewport({scale}),width=Math.ceil(viewport.width),height=Math.ceil(viewport.height)
     if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>maxSide||height>maxSide||width*height>maxPixels)throw Error('PDF_RASTER_LIMIT')
     totalPixels+=width*height
     if(readBankText&&totalPixels>BANK_PDF_TOTAL_PIXELS)throw Error('PDF_BATCH_RASTER_LIMIT')
     const textStart=performance.now()
     if(readBankText){
       let candidate:FinacleDigitalPage|null=null
       try{
         if(page.rotate%360!==0)throw Error('PDF_TEXT_ROTATION')
         const content=await bounded(page.getTextContent())
         if(content.items.length>4000)throw Error('PDF_TEXT_LIMIT')
         const runs:FinaclePdfTextRun[]=[]
         for(const item of content.items){
           if(!('str' in item)||!item.str.trim())continue
           if(item.str.length>120||item.dir!=='ltr'||/[\u0000-\u001f\u007f\ufffd]/u.test(item.str)||!item.transform.every(Number.isFinite))throw Error('PDF_TEXT_RUN')
           const t=pdf.Util.transform(viewport.transform,item.transform)
           // Upright, horizontal text only. No inferred per-character width or
           // guessed splitting of a multi-column text run.
           if(t[0]<=0||Math.abs(t[1])>.01||Math.abs(t[2])>.01||!Number.isFinite(item.width)||!Number.isFinite(item.height)||item.width<=0||item.height<=0)throw Error('PDF_TEXT_GEOMETRY')
           const left=Math.floor(t[4]),top=Math.floor(t[5]-item.height*scale),right=Math.ceil(t[4]+item.width*scale),bottom=Math.ceil(t[5])
           if(left<0||top<0||right>width||bottom>height||right<=left||bottom<=top)throw Error('PDF_TEXT_BOUNDS')
           runs.push({left,top,width:right-left,height:bottom-top,text:item.str.trim()})
           if(runs.length>2000)throw Error('PDF_TEXT_LIMIT')
         }
         if(runs.length>=8)candidate={width,height,runs}
       }catch(e){if(signal.aborted||(e instanceof Error&&e.message==='PDF_TIMEOUT'))throw e}
       if(signal.aborted)throw Error('PDF_CANCELLED')
       digital.push(candidate)
     }
     const textMs=readBankText?elapsed(textStart):0,renderStart=performance.now()
     canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
     render=page.render({canvas,viewport,annotationMode:pdf.AnnotationMode.DISABLE})
     await bounded(render.promise)
     const renderMs=elapsed(renderStart),sampleStart=performance.now()
     // Reject blank or very sparse rendered pages before OCR. A skipped large
     // scan can otherwise leave only a scanner footer and a misleading success.
     // This is a conservative content check, not proof that all PDF objects
     // rendered or all text is legible.
     const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('PDF_RASTER_CANVAS')
     const sample=sampleAccountingPdfRaster(width,height,(top,rows)=>ctx.getImageData(0,top,width,rows).data)
     if(!sample.hasContent)throw Error('PDF_RASTER_SPARSE: page '+index+' appears blank or incomplete; export a legible PNG/JPEG locally and retry.')
     const sampleMs=elapsed(sampleStart),encodeStart=performance.now()
     const target=canvas
     const blob=await bounded(new Promise<Blob>((ok,fail)=>target.toBlob(b=>b?ok(b):fail(Error('PDF_PNG')),'image/png')))
     if(blob.size<8||blob.size>maxBytes)throw Error('PDF_PNG_LIMIT')
     totalPngBytes+=blob.size
     if(readBankText&&totalPngBytes>BANK_PDF_TOTAL_PNG_BYTES)throw Error('PDF_BATCH_PNG_LIMIT')
     const encodeMs=elapsed(encodeStart),hashStart=performance.now()
     const pngSha256=await bounded(hex(await blob.arrayBuffer()))
     timings.push(Object.freeze({page:index,pixels:width*height,pngBytes:blob.size,textMs,renderMs,sampleMs,encodeMs,hashMs:elapsed(hashStart)}))
     pages.push({parentSha256,pageCount:doc.numPages,pageIndex:index,pngSha256,width,height})
     files.push(new File([blob],'PDF page '+index+'.png',{type:'image/png'}))
     render=undefined;page.cleanup();canvas.width=canvas.height=0;canvas=undefined
   }
   return {parentSha256,pages:validateAccountingPdfBatch(parentSha256,pages,readBankText?'bank':'asrlm'),files,digital,performance:Object.freeze({elapsedMs:elapsed(started),inputBytes:file.size,pages:Object.freeze(timings)})}
 }finally{
   clearTimeout(timer);signal.removeEventListener('abort',abort)
   if(render)render.cancel()
   if(canvas)canvas.width=canvas.height=0
   await task.destroy()
 }
}
