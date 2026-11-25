<script setup lang="ts">
import {ref} from 'vue'

const tick = ref<number>(0)
let interval: number | undefined

onMounted(() => {
  interval = window.setInterval(() => tick.value++, 500)
})
onBeforeUnmount(() => {
  window.clearInterval(interval)
  interval = undefined
})
</script>

<template>
  <UAlert title="" color="primary" variant="subtle" class="not-prose border"
          :ui="{ description: 'text-sm leading-6 text-toned' }" tabindex="0">
    <template #description>
      <p class="mb-2">Demo tick duration is a half second.</p>
      <div class="flex">
        <div class="flex flex-col rounded-md border border-primary">
          <div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">Current tick</div>
          <div class="px-2 py-1 bg-primary/10 text-right">{{ tick }}</div>
        </div>
      </div>
    </template>
  </UAlert>
</template>
