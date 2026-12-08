import { createImagePdf } from '../utils/local-image-pdf-render'
import type { ImagePdfSpec } from '../utils/local-image-pdf'
let accepted=false
self.onmessage=async(event:MessageEvent<{files:Blob[],spec:ImagePdfSpec}>)=>{
  if(accepted)return
  accepted=true
  try{self.postMessage(await createImagePdf(event.data.files,event.data.spec))}
  catch{self.postMessage({error:true})}
}
