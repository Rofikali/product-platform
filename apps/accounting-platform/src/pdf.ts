import {validateAccountingPdfBatch,type AccountingPdfPage} from './config'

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
export async function renderAccountingPdf(file:File,signal:AbortSignal){
 if(!isAccountingPdf(file)||file.size<8||file.size>maxBytes)throw Error('PDF_INPUT_LIMIT')
 if(signal.aborted)throw Error('PDF_CANCELLED')
 const bytes=await file.arrayBuffer()
 if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('PDF_SIGNATURE')
 const parentSha256=await hex(bytes)
 const moduleUrl=new URL('/pdf/pdf.mjs',location.origin).href
 const pdf:typeof import('pdfjs-dist')=await import(/* @vite-ignore */ moduleUrl)
 if(pdf.version!=='6.5.438')throw Error('PDF_RENDERER_VERSION')
 if(signal.aborted)throw Error('PDF_CANCELLED')
 pdf.GlobalWorkerOptions.workerSrc=new URL('/pdf/pdf.worker.mjs',location.origin).href
 const task=pdf.getDocument({data:new Uint8Array(bytes),disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,maxImageSize:maxEmbeddedImagePixels,canvasMaxAreaInBytes:32_000_000,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,disableWorkerRendering:true,isEvalSupported:false} as Parameters<typeof pdf.getDocument>[0])
 let timer:ReturnType<typeof setTimeout>|undefined,abort:()=>void=()=>{},rejectPassword:(reason:Error)=>void=()=>{}
 const deadline=new Promise<never>((_,reject)=>{
   timer=setTimeout(()=>reject(Error('PDF_TIMEOUT')),30000)
   abort=()=>reject(Error('PDF_CANCELLED'));signal.addEventListener('abort',abort,{once:true})
   rejectPassword=reject
 })
 task.onPassword=()=>rejectPassword(Error('PDF_PASSWORD_UNSUPPORTED'))
 const bounded=<T>(p:Promise<T>)=>Promise.race([p,deadline])
 let canvas:HTMLCanvasElement|undefined,render:{promise:Promise<unknown>;cancel:()=>void}|undefined
 try{
   if(signal.aborted)abort()
   const doc=await bounded(task.promise)
   if(![1,2].includes(doc.numPages))throw Error('PDF_PAGE_LIMIT')
   const files:File[]=[],pages:AccountingPdfPage[]=[]
   for(let index=1;index<=doc.numPages;index++){
     const page=await bounded(doc.getPage(index)),base=page.getViewport({scale:1})
     if(!Number.isFinite(base.width)||!Number.isFinite(base.height)||base.width<=0||base.height<=0)throw Error('PDF_RASTER_LIMIT')
     // Target OCR resolution without crossing existing image constraints.
     const scale=Math.min(2048/Math.max(base.width,base.height),4095/base.width,4095/base.height,Math.sqrt(7_990_000/(base.width*base.height)))
     const viewport=page.getViewport({scale}),width=Math.ceil(viewport.width),height=Math.ceil(viewport.height)
     if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>maxSide||height>maxSide||width*height>maxPixels)throw Error('PDF_RASTER_LIMIT')
     canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
     render=page.render({canvas,viewport,annotationMode:pdf.AnnotationMode.DISABLE})
     await bounded(render.promise)
     // Reject blank or very sparse rendered pages before OCR. A skipped large
     // scan can otherwise leave only a scanner footer and a misleading success.
     // This is a conservative content check, not proof that all PDF objects
     // rendered or all text is legible.
     const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('PDF_RASTER_CANVAS')
     const pixels=ctx.getImageData(0,0,width,height).data
     const bands=Array<number>(16).fill(0),end=Math.floor(height*.93)
     for(let y=0;y<end;y+=4)for(let x=0;x<width;x+=4){
       const offset=(y*width+x)*4
       if(pixels[offset+3]!>=200&&Math.min(pixels[offset]!,pixels[offset+1]!,pixels[offset+2]!)<180)bands[Math.floor(y*16/height)]!++
     }
     if(bands.filter(n=>n>=8).length<2||bands.reduce((n,b)=>n+b,0)<32)throw Error('PDF_RASTER_SPARSE: page '+index+' appears blank or incomplete; export a legible PNG/JPEG locally and retry.')
     const target=canvas
     const blob=await bounded(new Promise<Blob>((ok,fail)=>target.toBlob(b=>b?ok(b):fail(Error('PDF_PNG')),'image/png')))
     if(blob.size<8||blob.size>maxBytes)throw Error('PDF_PNG_LIMIT')
     const pngSha256=await bounded(hex(await blob.arrayBuffer()))
     pages.push({parentSha256,pageCount:doc.numPages as 1|2,pageIndex:index as 1|2,pngSha256,width,height})
     files.push(new File([blob],'PDF page '+index+'.png',{type:'image/png'}))
     render=undefined;page.cleanup();canvas.width=canvas.height=0;canvas=undefined
   }
   return {parentSha256,pages:validateAccountingPdfBatch(parentSha256,pages),files}
 }finally{
   clearTimeout(timer);signal.removeEventListener('abort',abort)
   if(render)render.cancel()
   if(canvas)canvas.width=canvas.height=0
   await task.destroy()
 }
}
