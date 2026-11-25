<script setup lang="ts">
import {ref, useId} from 'vue'
import IntegerInput from "~/components/utils/IntegerInput.vue";

const input = ref<number>(0),
    tick = ref<number>(0),
    inputId = useId()
let interval: number | undefined,
    previous = 0

function updateTick() {
  const current = input.value;
  if (current === 1 && previous === 0) {
    tick.value = 0
  } else {
    tick.value++;
  }
  previous = current
}

onMounted(() => {
  interval = window.setInterval(updateTick, 500)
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
      <p class="mb-2">Demo tick duration is a half second. Input is read each tick.</p>
      <div class="flex flex-row">
        <div class="flex flex-row items-center">
          <label :for="inputId" class="block px-3 py-2 border-y border-s border-gray rounded-l-lg bg-primary/20">Reset</label>
          <IntegerInput :id="inputId" v-model="input" class="block px-3 py-2 border border-gray bg-black w-25" />
          <span class="block px-3 py-2 border-y border-gray bg-primary/20" >Current tick</span>
          <span class="block px-3 py-2 border border-gray bg-primary/10 rounded-r-lg w-25">{{ tick }}</span>
        </div>
      </div>
    </template>
  </UAlert>
</template>
