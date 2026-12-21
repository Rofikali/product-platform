<script setup lang="ts">
import { edges } from '~/utils/visual-edit'
defineProps<{ resize?: boolean, square?: boolean }>()
</script>
<template>
  <span aria-hidden="true" class="handles">
    <span v-for="edge in edges" v-show="(!resize || ['e','s','se'].includes(edge)) && (!square || edge.length === 2)"
      :key="edge" :data-edge="edge"
      :style="{ left: edge.includes('w') ? '0' : edge.includes('e') ? '100%' : '50%', top: edge.includes('n') ? '0' : edge.includes('s') ? '100%' : '50%', cursor: edge + '-resize' }" />
  </span>
</template>
<style scoped>
.handles { position: absolute; inset: 0; pointer-events: none; }
[data-edge] { position: absolute; width: 32px; height: 32px; transform: translate(-50%, -50%); display: grid; place-items: center; pointer-events: auto; touch-action: none; }
[data-edge]::before { content: ''; width: 12px; height: 12px; border: 2px solid #fff; background: #6739df; box-shadow: 0 0 0 1px #231251a8, 0 2px 5px #0003; border-radius: 5px; }
[data-edge]:hover::before { background: #311392; }
@media (pointer: coarse) { [data-edge] { width: 40px; height: 40px; } }
</style>
