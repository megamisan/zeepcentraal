<script setup lang="ts">
import {ref} from 'vue'

type Point = { x: number, y: number, velocity: number }

const count = ref<number>(0),
    points = ref<Point[]>([]),
    width = 192,
    height = 72,
    min = width / 2 - height / 2,
    max = width / 2 + height / 2
let animating: boolean = false

function handleClick(ev: MouseEvent): void {
  if (!animating) {
    animating = true
    requestAnimationFrame(updatePoints)
  }
  if (points.value.length < 20) {
    points.value.push({x: 0, y: ev.offsetY, velocity: Math.random() * .9 + .1})
  }
}

function updatePoints(): void {
  let i = 0;
  let inTrigger = 0
  while (i < points.value.length) {
    const point = points.value[i]
    if (!point) {
      throw new Error('Array expected to not be sparse.')
    }
    point.x += point.velocity;
    if (point.x > width) {
      points.value.splice(i, 1);
    } else {
      if (point.x >= min && point.x < max) {
        inTrigger += 1
      }
      ++i
    }
  }
  count.value = inTrigger
  if (points.value.length) {
    requestAnimationFrame(updatePoints)
  } else {
    animating = false
  }
}

function makeTransform(point: Point) {
  return `translate(${point.x},${point.y})`
}
</script>

<template>
  <UAlert title="" color="primary" variant="subtle" class="not-prose border"
          :ui="{ description: 'text-sm leading-6 text-toned' }" tabindex="0">
    <template #description>
      <p class="text-muted">Click on the drawing to generate an object to pass through the trigger. Its speed will
        be randomized.</p>
      <div class="flex flex-row items-start select-none mt-3">
        <svg xmlns="http://www.w3.org/2000/svg" :viewBox="'0 0 ' + width + ' '+ height" :width="width" :height="height"
             class="border bg-default" aria-hidden="true"
             @click.prevent="handleClick" @dblclick.prevent="() => {}">
          <rect :width="height" :height="height" :x="min" fill="darkgreen"/>
          <g :transform="'translate(' + (width / 2) + ' ' + (height / 2) + ') scale(' + (height / 48) + ')'">
            <path
                d="M0-10A10 10 0 1 1-10 0H-6A6 6 0 1 0 0-6zM-4.811-15.259A16 16 0 1 1-15.259-4.811L-11.897-1.566A12 12 0 1 0-1.566-11.897"
                fill="green"/>
            <path d="M-10 -14h2l5 5v4l3 3a2 2 0 1 1-2 2l-3-3h-4l-5-5v-2h4v-4z" stroke="green" stroke-width="4"
                  fill="none"/>
          </g>
          <circle cx="0" cy="0" r="2" fill="white" v-for="point in points" :transform="makeTransform(point)"/>
        </svg>
        <div class="mx-3 flex flex-col rounded-md border border-primary">
          <div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">Object count</div>
          <div class="px-2 py-1 bg-primary/10 text-right">{{ count }}</div>
        </div>
      </div>
    </template>
  </UAlert>
</template>
