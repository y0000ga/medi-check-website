<template>
  <div class="flex items-start">
    <template v-for="(step, i) in steps" :key="step">
      <div class="flex flex-col items-center">
        <div
          class="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all"
          :class="
            i < current
              ? 'bg-brand text-white'
              : i === current
              ? 'bg-brand text-white ring-4 ring-brand/20'
              : 'bg-surface-variant text-on-surface-variant'
          "
        >
          <UIcon v-if="i < current" name="i-heroicons-check" class="h-4 w-4" />
          <span v-else>{{ i + 1 }}</span>
        </div>
        <span
          class="mt-1.5 max-w-[72px] text-center text-xs leading-tight"
          :class="i === current ? 'font-semibold text-brand' : 'text-on-surface-variant'"
        >{{ step }}</span>
      </div>

      <!-- Connector: mt-4 vertically centers it with the h-8 circles -->
      <div
        v-if="i < steps.length - 1"
        class="mt-4 h-px flex-1 rounded-full transition-colors"
        :class="i < current ? 'bg-brand' : 'bg-outline-variant'"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  steps: string[]
  current: number   // 0-indexed active step
}>()
</script>
