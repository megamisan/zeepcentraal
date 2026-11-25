<script setup lang="ts">
import {ref, useId} from 'vue'
import IntegerInput from "~/components/utils/IntegerInput.vue";

const initial = ref<number>(0),
    start = ref<number>(0),
    end = ref<number>(0),
    timer = ref<number>(0),
    initialId = useId(),
    startId = useId()
let interval: number | undefined,
    previous = 0

function updateTimer() {
  const current = start.value;
  if (timer.value > 0) {
    timer.value--;
    if (timer.value === 0) {
      end.value = 1
    }
  } else {
    end.value = 0
  }
  if (current === 1 && previous === 0) {
    timer.value = initial.value
  }
  previous = current
}

onMounted(() => {
  interval = window.setInterval(updateTimer, 500)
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
      <p class="mb-2">Demo tick duration is a half second. Start is read each tick.</p>
      <div class="flex flex-col">
        <div class="flex flex-row items-center">
          <label :for="initialId" class="block px-3 py-2 border-y border-s border-gray rounded-tl-lg bg-primary/20 w-18">Initial</label>
          <IntegerInput :id="initialId" :min="0" v-model="initial" class="block px-3 py-2 border border-gray bg-black w-25" />
          <label :for="startId" class="block px-3 py-2 border-y border-gray bg-primary/20 w-15">Start</label>
          <IntegerInput :id="startId" v-model="start" class="block px-3 py-2 border border-gray rounded-tr-lg bg-black w-25" />
        </div>
        <div class="flex flex-row items-center">
          <span class="block px-3 py-2 border-b border-s border-gray rounded-bl-lg bg-primary/20 w-18">Internal</span>
          <span class="block px-3 py-2 border-x border-b border-gray bg-primary/10 w-25">{{ timer }}</span>
          <span class="block px-3 py-2 border-b border-gray bg-primary/20 w-15">End</span>
          <span class="block px-3 py-2 border-x border-b border-gray bg-primary/10 rounded-br-lg w-25">{{ end }}</span>
        </div>
      </div>
    </template>
  </UAlert>
</template>
