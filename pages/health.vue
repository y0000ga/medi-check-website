<template>
  <section class="page-shell">
    <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <h1 class="mb-3 text-2xl font-bold text-slate-900">Health check</h1>
      <p class="leading-7 text-slate-600">這頁可以作為之後的系統狀態頁、API 連線測試頁或後台監控頁。</p>
    </div>
  </section>
</template>

<script setup lang="ts">
useHead({
  title: 'Health Check',
})
</script>
