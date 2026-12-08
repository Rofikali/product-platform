import { pdfPage,validatePdfInputs,validImagePdfResult,type ImagePdfSpec,type ImagePdfResult } from './local-image-pdf'
export function createImagePdfWorker(createWorker=()=>new Worker(new URL('../workers/local-image-pdf.ts',import.meta.url),{type:'module'})){
  let active:(()=>void)|undefined
  async function render(files:readonly Blob[],spec:ImagePdfSpec):Promise<ImagePdfResult>{
    if(active)throw Error('A PDF is already processing.')
    validatePdfInputs(files);pdfPage(spec)
    const request={files:[...files],spec:{...spec}},worker=createWorker()
    return new Promise((resolve,reject)=>{
      let settled=false
      const finish=(result?:ImagePdfResult)=>{
        if(settled)return
        settled=true;clearTimeout(timer)
        worker.onmessage=worker.onerror=worker.onmessageerror=null
        try{worker.terminate()}finally{
          active=undefined
          if(result)resolve(result)
          else reject(Error('Cannot create PDF within the supported image and output limits. Try fewer or smaller images.'))
        }
      }
      const timer=setTimeout(()=>finish(),60_000)
      active=()=>finish()
      worker.onmessage=event=>finish(validImagePdfResult(event.data,request.files.length)?event.data:undefined)
      worker.onerror=worker.onmessageerror=()=>finish()
      try{worker.postMessage(request)}catch{finish()}
    })
  }
  return {render,cancel(){active?.()},get busy(){return !!active}}
}
