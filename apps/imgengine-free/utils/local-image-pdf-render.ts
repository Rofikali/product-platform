import { PDFDocument } from 'pdf-lib'
import { inspectPreview } from './crop-preview'
import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS } from './local-resize'
import { pdfFit,pdfPage,validatePdfInputs,PDF_MAX_TOTAL_PIXELS,PDF_MAX_JPEG_BYTES,PDF_MAX_OUTPUT_BYTES,type ImagePdfSpec,type ImagePdfResult } from './local-image-pdf'

/** Creation only: never load or parse arbitrary user PDF documents. Sequential
 * fresh browser JPEG encoding prevents copying source metadata or attachments.
 * The parent owns cancellation by terminating this dedicated worker.
 */
export async function createImagePdf(files: readonly Blob[], spec: ImagePdfSpec): Promise<ImagePdfResult> {
  validatePdfInputs(files)
  const request={...spec}, pageSize=pdfPage(request)
  // Validate all input headers and cumulative raster budget before decoding.
  const sources: {blob:Blob,width:number,height:number}[]=[]
  let pixels=0
  for(const file of files) {
    const bytes=new Uint8Array(await file.arrayBuffer())
    if (!bytes.length||bytes.length>MAX_LOCAL_BYTES) throw Error('Invalid input bytes.')
    const metadata:Array<[number,number]>=[]
    const size=inspectPreview(bytes,metadata)
    pixels+=size.width*size.height
    if(size.width*size.height>MAX_LOCAL_PIXELS||pixels>PDF_MAX_TOTAL_PIXELS) throw Error('Combined images exceed 16 megapixels.')
    const parts:Uint8Array<ArrayBuffer>[]=[]
    let start=0
    for(const [left,right] of metadata) {parts.push(bytes.subarray(start,left));start=right}
    parts.push(bytes.subarray(start))
    sources.push({...size,blob:new Blob(parts,{type:bytes[0]===0xff?'image/jpeg':'image/png'})})
  }
  const doc=await PDFDocument.create({updateMetadata:false})
  let jpegBytes=0
  for(const source of sources) {
    let bitmap:ImageBitmap|undefined,canvas:OffscreenCanvas|undefined
    try {
      bitmap=await createImageBitmap(source.blob,{imageOrientation:'none'})
      if(bitmap.width!==source.width||bitmap.height!==source.height) throw Error('Image dimensions changed.')
      canvas=new OffscreenCanvas(source.width,source.height)
      const ctx=canvas.getContext('2d',{alpha:false})
      if(!ctx) throw Error('Canvas unavailable.')
      ctx.fillStyle='#fff';ctx.fillRect(0,0,source.width,source.height);ctx.drawImage(bitmap,0,0)
      const jpeg=await canvas.convertToBlob({type:'image/jpeg',quality:.85})
      jpegBytes+=jpeg.size
      if(jpeg.type!=='image/jpeg'||!jpeg.size||jpegBytes>PDF_MAX_JPEG_BYTES) throw Error('PDF image budget exceeded.')
      const encoded=new Uint8Array(await jpeg.arrayBuffer()),size=inspectPreview(encoded)
      if(encoded[0]!==0xff||encoded[1]!==0xd8||size.width!==source.width||size.height!==source.height) throw Error('Invalid encoded JPEG.')
      const image=await doc.embedJpg(encoded)
      const page=doc.addPage([pageSize.width,pageSize.height])
      page.drawImage(image,pdfFit(source.width,source.height,request))
    } finally {try{bitmap?.close()}finally{if(canvas)canvas.width=canvas.height=0}}
  }
  const bytes=await doc.save({useObjectStreams:false,addDefaultPage:false})
  if(bytes.length<8||bytes.length>PDF_MAX_OUTPUT_BYTES||String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-'||doc.getPageCount()!==files.length) throw Error('Invalid PDF output.')
  return {blob:new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),pages:files.length}
}
