<template>
  <Header class="sticky top-0 z-10 border-b border-slate-200/70 bg-slate-50/80 backdrop-blur-xl">
    <div class="mx-auto flex w-[min(1120px,calc(100%-2rem))] items-center justify-between py-2">
      <NuxtLink :to="ROUTE.main()" class="flex items-center gap-3">
        <span class="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 font-extrabold text-white shadow-soft">
          MC
        </span>
        <span class="flex flex-col leading-tight">
          <strong class="text-sm text-slate-900">Medi Check</strong>
          <small class="text-slate-500">Frontend</small>
        </span>
      </NuxtLink>

      <NavigationMenu
        class="hidden md:block"
        :items="desktopItems"
        orientation="horizontal"
        color="neutral"
        variant="link"
      />

      <div class="hidden md:flex">
        <Button color="error" variant="soft" @click="handleLogout">
          Logout
        </Button>
      </div>

      <DropdownMenu :items="mobileItems" class="md:hidden">
        <Button color="neutral" variant="ghost" icon="i-lucide-menu" aria-label="Open menu" />
      </DropdownMenu>
    </div>
  </Header>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

const router = useRouter()

const handleLogout = async () => {
  await router.push('/login')
}

const desktopItems = [
  { label: 'Main', to: ROUTE.main() },
  { label: 'Histories', to: ROUTE.history.list() },
  { label: 'Medications', to: ROUTE.medication.list() },
  { label: 'Patients', to: ROUTE.patient.list() },
  { label: 'Schedules', to: ROUTE.schedule.list() },
  { label: 'Settings', to: ROUTE.setting.main() },
]

const mobileItems = [
  ...desktopItems,
  { label: 'Logout', color: 'error', variant: 'soft', onSelect: handleLogout },
]
</script>
