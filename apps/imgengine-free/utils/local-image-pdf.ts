import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS } from './local-resize'
export const PDF_MAX_IMAGES = 8
export const PDF_MAX_INPUT_BYTES = 16 * 1024 * 1024
export const PDF_MAX_TOTAL_PIXELS = 16_000_000
export const PDF_MAX_JPEG_BYTES = 20 * 1024 * 1024
export const PDF_MAX_OUTPUT_BYTES = 24 * 1024 * 1024
export type ImagePdfSpec = { paper: 'a4'|'letter', orientation: 'portrait'|'landscape', margin: number }
export type ImagePdfResult = { blob: Blob, pages: number }

export function pdfPage(spec: ImagePdfSpec) {
  if (!spec || !['a4','letter'].includes(spec.paper) || !['portrait','landscape'].includes(spec.orientation)
    || !Number.isSafeInteger(spec.margin) || spec.margin < 0 || spec.margin > 72) throw Error('Choose a supported paper, orientation and margin from 0 to 72 points.')
  const [w,h] = spec.paper === 'a4' ? [595.28,841.89] : [612,792]
  return spec.orientation === 'portrait' ? {width:w!,height:h!} : {width:h!,height:w!}
}
export function parseImagePdf(paper: string, orientation: string, margin: string): ImagePdfSpec {
  if (!/^\d{1,2}$/.test(margin)) throw Error('Enter a whole-number margin in points.')
  const spec = {paper,orientation,margin:Number(margin)} as ImagePdfSpec
  pdfPage(spec)
  return Object.freeze(spec)
}
export function pdfFit(width:number,height:number,spec:ImagePdfSpec) {
  if (![width,height].every(v=>Number.isSafeInteger(v)&&v>0&&v<=8192)||width*height>MAX_LOCAL_PIXELS) throw Error('Invalid image dimensions.')
  const page=pdfPage(spec)
  const scale=Math.min((page.width-2*spec.margin)/width,(page.height-2*spec.margin)/height)
  const w=width*scale,h=height*scale
  return {x:(page.width-w)/2,y:(page.height-h)/2,width:w,height:h}
}
export function validatePdfInputs(files: readonly Blob[]) {
  if (!Array.isArray(files) || !files.length || files.length>PDF_MAX_IMAGES) throw Error('Choose 1–8 images.')
  let bytes=0
  for(const file of files) {
    if (!(file instanceof Blob)||!file.size||file.size>MAX_LOCAL_BYTES) throw Error('Each image must be at most 4 MiB.')
    bytes+=file.size
  }
  if(bytes>PDF_MAX_INPUT_BYTES) throw Error('Combined input must be at most 16 MiB.')
}
export function validImagePdfResult(value: unknown, pages: number): value is ImagePdfResult {
  if (!value || typeof value !== 'object' || !('blob' in value) || !('pages' in value)) return false
  return value.pages===pages && value.blob instanceof Blob && value.blob.type==='application/pdf'
    && value.blob.size>=8 && value.blob.size<=PDF_MAX_OUTPUT_BYTES
}
