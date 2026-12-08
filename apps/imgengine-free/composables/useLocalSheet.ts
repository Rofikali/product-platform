import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { createSheetSourceOwner, type SheetSource } from '../utils/local-sheet-source'
import { createSheetWorkerOwner } from '../utils/local-sheet-worker'
import { planPhotoSheet, type SheetSpec } from '../utils/local-sheet'

export interface SheetResult {
  readonly url: string
  readonly width: number
  readonly height: number
  readonly bytes: number
}

/** Reactive controller without a component lifecycle dependency, for testing.
 * The component must invalidate on every settings change and reset on unmount.
 */
export function createLocalSheetEditor() {
  const sourceOwner = createSheetSourceOwner()
  const workerOwner = createSheetWorkerOwner()
  const source = shallowRef<SheetSource>()
  const result = shallowRef<SheetResult>()
  const selecting = ref(false), rendering = ref(false), error = ref('')
  let selectedFile: File | undefined
  let selectionGeneration = 0, renderGeneration = 0

  function clearResult() {
    const previous = result.value
    result.value = undefined
    if (previous) URL.revokeObjectURL(previous.url)
  }
  function invalidate() {
    renderGeneration++
    workerOwner.cancel()
    rendering.value = false
    clearResult()
    error.value = ''
  }
  function reset() {
    selectionGeneration++
    invalidate()
    sourceOwner.reset()
    selectedFile = undefined
    source.value = undefined
    // A pending noninterruptible file read owns its slot until settlement.
  }
  async function select(file: File): Promise<boolean> {
    if (selecting.value) return false
    reset()
    const generation = selectionGeneration
    selecting.value = true
    try {
      const accepted = await sourceOwner.select(file)
      if (!accepted || generation !== selectionGeneration || !sourceOwner.source) return false
      selectedFile = file
      source.value = sourceOwner.source
      return true
    } catch {
      if (generation === selectionGeneration) error.value = 'Choose a valid still JPEG or PNG up to 4 MiB and 4 megapixels.'
      return false
    } finally {
      selecting.value = false
    }
  }
  async function render(spec: SheetSpec): Promise<boolean> {
    if (selecting.value || rendering.value || !selectedFile || !source.value) return false
    invalidate()
    const request = { ...spec }
    try { planPhotoSheet(request) } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Invalid sheet settings.'
      return false
    }
    const generation = renderGeneration
    rendering.value = true
    try {
      const output = await workerOwner.render(selectedFile, request)
      if (generation !== renderGeneration) return false
      const url = URL.createObjectURL(output.blob)
      result.value = Object.freeze({ url, width: output.width, height: output.height, bytes: output.blob.size })
      return true
    } catch {
      if (generation === renderGeneration) error.value = 'Local sheet processing could not finish. Try a smaller sheet or a supported browser.'
      return false
    } finally {
      if (generation === renderGeneration) rendering.value = false
    }
  }
  function cancel() {
    if (selecting.value) reset()
    else invalidate()
  }

  return {
    source: computed(() => source.value),
    result: computed(() => result.value),
    selecting: computed(() => selecting.value),
    rendering: computed(() => rendering.value),
    busy: computed(() => selecting.value || rendering.value),
    error: computed(() => error.value),
    select, render, invalidate, cancel, reset,
  }
}

export function useLocalSheet() {
  const editor = createLocalSheetEditor()
  onBeforeUnmount(editor.reset)
  return editor
}
