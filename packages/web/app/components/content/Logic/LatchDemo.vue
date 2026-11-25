<script setup lang="ts">
import {ref, useId} from 'vue'
import IntegerInput from "~/components/utils/IntegerInput.vue";

const input = ref<number>(0),
    output = ref<number>(0),
    inputId = useId()

watch(() => input.value, (current, previous) => {
  if (current === 1 && previous === 0) {
    output.value = 1 - output.value
  }
})
</script>

<template>
  <UAlert title="" color="primary" variant="subtle" class="not-prose border"
          :ui="{ description: 'text-sm leading-6 text-toned' }" tabindex="0">
    <template #description>
      <div class="flex flex-col">
        <div class="flex flex-row items-center">
          <label :for="inputId" class="block px-3 py-2 border-y border-s border-gray rounded-l-lg bg-primary/20">Input</label>
          <IntegerInput :id="inputId" v-model="input" class="block px-3 py-2 border border-gray bg-black w-25" />
          <span class="block px-3 py-2 border-y border-gray bg-primary/20" >Output</span>
          <span class="block px-3 py-2 border border-gray bg-primary/10 rounded-r-lg w-25">{{ output }}</span>
        </div>
      </div>
    </template>
  </UAlert>
</template>
