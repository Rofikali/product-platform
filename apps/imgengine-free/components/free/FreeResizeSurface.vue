<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSurfaceDrag } from '~/composables/useSurfaceDrag'
import type { RasterSize } from '~/utils/local-crop'
import { stretchSize } from '~/utils/visual-edit'
import FreeDragHandles from './FreeDragHandles.vue'

const props = defineProps<{
  source: RasterSize & { url: string }, size: RasterSize, locked: boolean, disabled: boolean
}>()
const emit = defineEmits<{ change: [size: RasterSize] }>()
const board = ref<HTMLElement>()
const space = ref(240)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => { if (entry) space.value = Math.max(1, entry.contentRect.width - 44) })
  observer.observe(board.value!)
})
onBeforeUnmount(() => observer?.disconnect())
const height = computed(() => Math.min(360, Math.max(172, space.value * 0.68)))
const scale = computed(() => Math.min(
  space.value / Math.max(props.source.width * 1.18, props.size.width),
  height.value / Math.max(props.source.height * 1.18, props.size.height)
))
const { down, cancel } = useSurfaceDrag((_rect, edge) => {
  if (!edge || props.disabled) return
  const start = props.size, factor = scale.value
  return (dx, dy) => {
    if (!props.disabled) emit('change', stretchSize(start, props.source, edge, dx / factor, dy / factor, props.locked))
  }
})
watch(() => [props.source, props.disabled, props.locked], cancel)
function key(event: KeyboardEvent) {
  if (props.disabled) return
  const sign = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : 0
  if (!sign) return
  event.preventDefault()
  const step = sign * (event.shiftKey ? 10 : 1)
  const axis = ['ArrowLeft', 'ArrowRight'].includes(event.key) ? 'e' : 's'
  emit('change', stretchSize(props.size, props.source, axis, step, step, props.locked))
}
</script>

<template>
  <div class="size-panel">
    <div class="dimensions"><strong>Output preview</strong><span>{{ size.width }} × {{ size.height }} px</span></div>
    <div ref="board" class="size-board" :style="{ height: (height + 44) + 'px' }">
      <div class="size-box" tabindex="0" role="group" aria-label="Resize preview" aria-describedby="resize-gesture"
        :style="{ width: Math.max(1, size.width * scale) + 'px', height: Math.max(1, size.height * scale) + 'px' }"
        @pointerdown="down" @keydown="key">
        <img :src="source.url" draggable="false" alt="Local source image">
        <FreeDragHandles v-if="!disabled" resize />
      </div>
    </div>
    <p id="resize-gesture" class="help">Drag a purple handle or enter pixels. Arrow keys adjust width or height. Hold Shift for 10 pixels. The preview scales to fit.</p>
  </div>
</template>
<style scoped>
.size-panel { margin-top: 1rem; display: grid; gap: .8rem; grid-template-columns: minmax(0, 1fr); }
.dimensions { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; font-size: .94rem; }
.dimensions span { font-variant-numeric: tabular-nums; font-weight: 650; }
.size-board { position: relative; border-radius: 14px; background: repeating-conic-gradient(#d9d9e3 0 25%, #f4f5fa 0 50%) 0 0 / 24px 24px; }
.size-box { position: absolute; left: 22px; top: 22px; user-select: none; outline: 2px solid #6744e7; }
.size-box img { width: 100%; height: 100%; display: block; pointer-events: none; }
.size-box:focus-visible { outline: 3px solid #321599; outline-offset: 3px; }
</style>
