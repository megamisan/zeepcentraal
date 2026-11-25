<script setup lang="ts">
import {ref, useId} from 'vue'
import IntegerInput from "~/components/utils/IntegerInput.vue";

const increment = ref<number>(0),
    decrement = ref<number>(0),
    reset = ref<number>(0),
    output = ref<number>(0),
    incrementId = useId(),
    decrementId = useId(),
    resetId = useId()

watch(() => increment.value, (current, previous) => {
  if (current === 1 && previous === 0) {
    if (output.value === 10) {
      output.value = 0
    } else {
      output.value++
    }
  }
})
watch(() => decrement.value, (current, previous) => {
  if (current === 1 && previous === 0) {
    if (output.value === -10) {
      output.value = 0
    } else {
      output.value--
    }
  }
})
watch(() => reset.value, (current, previous) => {
  if (current === 1 && previous === 0) {
    output.value = 0
  }
})
</script>

<template>
  <UAlert title="" color="primary" variant="subtle" class="not-prose border"
          :ui="{ description: 'text-sm leading-6 text-toned' }" tabindex="0">
    <template #description>
      <p class="mb-2">For this demo, minimum and maximum thresholds are set to -10 and 10 respectively.</p>
      <div class="flex flex-col">
        <div class="flex flex-row items-center">
          <label :for="incrementId" class="block px-3 py-2 border-y border-s border-gray rounded-tl-lg bg-primary/20 w-22">Increment</label>
          <IntegerInput :id="incrementId" v-model="increment" class="block px-3 py-2 border border-gray bg-black w-25" />
          <span class="block px-3 py-2 border-y border-gray bg-primary/20" >Counter</span>
          <span class="block px-3 py-2 border border-gray bg-primary/10 rounded-r-lg w-25">{{ output }}</span>
        </div>
        <div class="flex flex-row">
          <label :for="decrementId" class="block px-3 py-2 border-s border-gray bg-primary/20 w-22">Decrement</label>
          <IntegerInput :id="decrementId" v-model="decrement" class="block px-3 py-2 border-x border-gray bg-black w-25" />
        </div>
        <div class="flex flex-row">
          <label :for="resetId" class="block px-3 py-2 border-y border-s border-gray rounded-bl-lg bg-primary/20 w-22">Reset</label>
          <IntegerInput :id="resetId" v-model="reset" class="block px-3 py-2 border border-gray rounded-br-lg bg-black w-25" />
        </div>
      </div>
    </template>
  </UAlert>
</template>
