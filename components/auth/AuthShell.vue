<template>
  <section class="bg-surface">
    <div class="flex min-h-screen flex-col lg:grid lg:grid-cols-2">

      <!-- Left: brand panel — desktop only -->
      <aside
        class="relative hidden overflow-hidden bg-gradient-to-br from-brand-dark via-primary to-brand-light lg:flex lg:flex-col lg:items-start lg:justify-between lg:px-16 lg:py-20"
      >
        <!-- Decorative ambient blobs -->
        <div class="pointer-events-none absolute inset-0" aria-hidden="true">
          <div class="absolute -left-20 top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"></div>
          <div class="absolute -bottom-12 right-0 h-80 w-80 rounded-full bg-brand-light/20 blur-3xl"></div>
        </div>

        <div class="relative z-10 flex h-full w-full flex-col justify-between">
          <slot name="brand" />
        </div>
      </aside>

      <!-- Right: form panel -->
      <div class="flex flex-1 items-center justify-center px-5 py-10 lg:bg-surface lg:px-12 lg:py-16">
        <!--
          Mobile  (<640px):     no visual card — transparent, no border
          Tablet  (640–1024px): white card with rounded corners and shadow
          Desktop (≥1024px):    transparent again — grid column is the container
        -->
        <div
          class="w-full
                 sm:max-w-[480px] sm:rounded-2xl sm:bg-surface-card sm:px-8 sm:py-10 sm:shadow-card
                 lg:max-w-[420px] lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none"
        >
          <slot name="form" />
        </div>
      </div>

    </div>
  </section>
</template>
