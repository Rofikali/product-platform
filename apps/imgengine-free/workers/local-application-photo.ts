import { createApplicationPhoto, type ApplicationPhotoSpec } from '../utils/local-application-photo'
let accepted = false
self.onmessage = async (event: MessageEvent<{ blob: Blob, spec: ApplicationPhotoSpec }>) => {
  if (accepted) return
  accepted = true
  try { self.postMessage(await createApplicationPhoto(event.data.blob, event.data.spec)) }
  catch { self.postMessage({ error: true }) }
}
