import { createSheetPng } from '../utils/local-sheet-png'
import type { SheetSpec } from '../utils/local-sheet'

// One request per dedicated worker. The caller terminates on every outcome.
let accepted = false
self.onmessage = async (event: MessageEvent<{ blob: Blob, spec: SheetSpec }>) => {
  if (accepted) return
  accepted = true
  try {
    if (!(event.data?.blob instanceof Blob)) throw Error()
    const result = await createSheetPng(event.data.blob, event.data.spec, new AbortController().signal)
    self.postMessage(result)
  } catch {
    self.postMessage({ error: true })
  }
}
