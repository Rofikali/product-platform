<script setup lang="ts">
import type { BackgroundImage, DesignElement } from "~/utils/document";
import { getElementSelectionLabel } from "~/utils/element-accessibility";
import { localFontStack } from "~/utils/local-typography";
import { editorTextLayouts, editorTextStyles } from "~/utils/editor-typography-document";
import { computed } from "vue";
import { nativeLayoutAttributes } from "~/utils/native-text-layout";

const props = defineProps<{
  elements: DesignElement[];
  selectedId: string | null;
  pageWidth: number;
  pageHeight: number;
  pageBackground: string;
  backgroundImage?: BackgroundImage;
}>();
const styledDocument = computed(() => editorTextStyles(props.elements) !== undefined || editorTextLayouts(props.elements) !== undefined);

const emit = defineEmits<{
  select: [id: string];
  elementPointerDown: [event: PointerEvent, element: DesignElement];
  elementPointerMove: [event: PointerEvent];
  elementPointerEnd: [event: PointerEvent];
  resizePointerDown: [event: PointerEvent, element: DesignElement];
}>();
</script>

<template>
  <section class="canvas-area" aria-label="Design canvas">
    <div class="canvas-heading">
      <div>
        <h2>Untitled design</h2>
        <p>{{ pageWidth }} × {{ pageHeight }} logical units</p>
      </div>
      <span>{{ elements.length }} elements</span>
    </div>
    <div class="canvas-scroller">
      <div
        class="design-page"
        :style="{ width: pageWidth + 'px', height: pageHeight + 'px', backgroundColor: pageBackground }"
        role="group"
        aria-label="Editable design page"
      >
        <img
          v-if="backgroundImage"
          class="page-background-image"
          :src="backgroundImage.data_url"
          :style="{ objectFit: backgroundImage.fit }"
          alt=""
          aria-hidden="true"
          draggable="false"
        />
        <button
          v-for="element in elements"
          :key="element.id"
          :data-element-id="element.id"
          class="design-element"
          :class="{ selected: selectedId === element.id, rectangle: element.type === 'rect', frame: element.type === 'frame', grid: element.type === 'grid', table: element.type === 'table' }"
          :style="{
            left: element.x + 'px',
            top: element.y + 'px',
            width: element.width + 'px',
            height: element.height + 'px',
            color: element.type === 'text' ? element.color : undefined,
            backgroundColor: element.type === 'rect' ? element.color : element.type === 'frame' ? (element.fillColor ?? 'transparent') : 'transparent',
            fontSize: element.type === 'text' ? element.fontSize + 'px' : undefined,
            fontFamily: element.type === 'text' && styledDocument ? localFontStack(element.textStyle?.font_family) : undefined,
            fontWeight: element.type === 'text' && element.textStyle?.font_weight === 'bold' ? 'bold' : undefined,
            fontStyle: element.type === 'text' && element.textStyle?.font_style === 'italic' ? 'italic' : undefined,
            border: element.type === 'frame' || element.type === 'grid' ? element.strokeWidth + 'px solid ' + element.strokeColor : undefined,
            backgroundImage: element.type === 'grid' ? 'linear-gradient(to bottom, ' + element.strokeColor + ' ' + element.strokeWidth + 'px, transparent ' + element.strokeWidth + 'px), linear-gradient(to right, ' + element.strokeColor + ' ' + element.strokeWidth + 'px, transparent ' + element.strokeWidth + 'px)' : undefined,
            backgroundSize: element.type === 'grid' ? '100% ' + (100 / element.rows) + '%, ' + (100 / element.columns) + '% 100%' : undefined,
          }"
          type="button"
          :aria-label="getElementSelectionLabel(element)"
          :aria-pressed="selectedId === element.id"
          @pointerdown="emit('elementPointerDown', $event, element)"
          @pointermove="emit('elementPointerMove', $event)"
          @pointerup="emit('elementPointerEnd', $event)"
          @pointercancel="emit('elementPointerEnd', $event)"
          @click="emit('select', element.id)"
        >
          <span v-if="element.type === 'text'" :style="element.textLayout && (element.textLayout.alignment !== 'left' || element.textLayout.lineHeight !== 1.25 || element.textLayout.letterSpacing !== 0)
            ? { ...nativeLayoutAttributes(element.textLayout).css, width: '100%', minWidth: '0' } : undefined">{{ element.text }}</span>
          <div
            v-else-if="element.type === 'table'"
            class="table-preview"
            :style="{ gridTemplateColumns: 'repeat(' + element.columns + ', minmax(0, 1fr))', gridTemplateRows: 'repeat(' + element.rows + ', minmax(0, 1fr))' }"
            aria-hidden="true"
          >
            <span
              v-for="(cell, cellIndex) in element.cells.flat()"
              :key="cellIndex"
              :style="{ backgroundColor: Math.floor(cellIndex / element.columns) < element.headerRows ? element.headerFill : element.cellFill, border: element.strokeWidth + 'px solid ' + element.strokeColor, color: element.textColor, fontSize: element.fontSize + 'px', padding: element.cellPadding + 'px' }"
            >{{ cell }}</span>
          </div>
          <span v-if="selectedId === element.id" class="resize-handle" aria-hidden="true" @pointerdown="emit('resizePointerDown', $event, element)" />
        </button>
      </div>
    </div>
    <p class="canvas-note">Designs auto-save in this browser. Download JSON for a portable copy. JSON import and export use the selected validation profile: TypeScript for the static build, or Rust/WASM when available in the legacy build.</p>
  </section>
</template>

<style scoped>
.canvas-area { min-width: 0; border: 1px solid #e1e6ef; border-radius: 14px; background: white; padding: 18px; overflow: hidden; }
.canvas-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.canvas-heading h2 { margin: 0 0 4px; }
.canvas-heading p, .canvas-heading > span { margin: 0; color: #596780; font-size: 12px; }
.canvas-scroller { overflow: auto; padding: 10px 0 16px; background: #f3f5f9; border-radius: 10px; }
.design-page { position: relative; margin: 0 auto; overflow: hidden; background: white; box-shadow: 0 4px 20px #18274414; }
.page-background-image { position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; pointer-events: none; user-select: none; }
.design-element { position: absolute; z-index: 1; display: flex; align-items: flex-start; justify-content: flex-start; padding: 2px; border: 1px solid transparent; border-radius: 2px; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.25; touch-action: none; cursor: grab; user-select: none; }
.design-element:active { cursor: grabbing; }
.design-element.selected { border: 1px dashed #234bd6; outline: 1px solid #234bd6; }
.resize-handle { position: absolute; right: -1px; bottom: -1px; width: 12px; height: 12px; border: 2px solid white; border-radius: 2px; background: #234bd6; box-shadow: 0 0 0 1px #234bd6; cursor: nwse-resize; touch-action: none; }
.design-element.rectangle { border-radius: 0; }
.design-element.table { padding: 0; overflow: hidden; }
.table-preview { display: grid; width: 100%; height: 100%; overflow: hidden; }
.table-preview > span { min-width: 0; min-height: 0; overflow: hidden; white-space: pre-wrap; overflow-wrap: anywhere; }
.canvas-note { margin: 12px 0 0; color: #596780; font-size: 12px; line-height: 1.5; }
</style>
