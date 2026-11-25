<script setup lang="ts">
import {computed, ref, useId} from 'vue'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const props = withDefaults(defineProps<{ cheese?: boolean }>(), { cheese: false })

const input = ref<number>(0),
    write = ref<number>(0),
    saved = ref<number>(0),
    output = computed(() => {
      const value = input.value
      if (write.value === 1) {
        saved.value = value
        if (props.cheese) {
          sessionStorage.setItem('cheese_memory', value.toString())
        }
      }
      return saved.value
    }),
    inputId = useId(),
    writeId = useId()

onMounted(() => {
  if (props.cheese) {
    const current = sessionStorage.getItem('cheese_memory');
    if (current) {
      saved.value = parseInt(current)
    }
  }
})
</script>

<template>
  <UAlert title="" color="primary" variant="subtle" class="not-prose border"
          :ui="{ description: 'text-sm leading-6 text-toned' }" tabindex="0">
    <template #description>
      <div class="flex flex-row">
        <div class="flex flex-row items-center">
          <label :for="inputId" class="block px-3 py-2 border-y border-s border-gray rounded-tl-lg bg-primary/20 w-16">Input</label>
          <IntegerInput :id="inputId" v-model="input" class="block px-3 py-2 border border-gray bg-black w-25" />
          <span class="block px-3 py-2 border-y border-gray bg-primary/20 w-16" >Output</span>
          <span class="block px-3 py-2 border border-gray bg-primary/10 rounded-r-lg w-25">{{ output }}</span>
        </div>
      </div>
      <div class="flex flex-row">
        <label :for="writeId" class="block px-3 py-2 border-b border-s border-gray rounded-bl-lg bg-primary/20 w-16">Write</label>
        <IntegerInput :id="writeId" v-model="write" class="block px-3 py-2 border-b border-x border-gray bg-black w-25 rounded-br-lg" />
      </div>
    </template>
  </UAlert>
</template>
