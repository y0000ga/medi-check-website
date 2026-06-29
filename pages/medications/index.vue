<template>
  <div class="px-4 pb-24 pt-6 md:px-6 md:pb-8 lg:px-8">

    <!-- ── Page header ── -->
    <div class="mb-5 flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-on-surface">藥品</h1>
        <p class="mt-0.5 text-sm text-on-surface-variant">管理您的日常用藥紀錄與提醒</p>
      </div>
      <!-- Desktop/tablet add button -->
      <UButton class="hidden shrink-0 sm:flex" :to="ROUTE.medication.new()">
        <template #leading><UIcon name="i-heroicons-plus" class="h-4 w-4" /></template>
        新增藥品
      </UButton>
    </div>

    <!-- ── Toolbar ── -->
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
      <UInput
        v-model="searchQuery"
        class="flex-1"
        placeholder="搜尋藥品名稱..."
        icon="i-heroicons-magnifying-glass"
      />
      <USelect
        v-model="filterForm"
        :options="formFilterOptions"
        class="sm:w-36"
      />
    </div>

    <!-- ── Loading skeleton ── -->
    <template v-if="isLoading">
      <div
        v-for="i in 4"
        :key="i"
        class="mb-3 flex animate-pulse items-center gap-4 rounded-2xl bg-surface-card p-4"
      >
        <div class="h-12 w-12 shrink-0 rounded-full bg-surface-variant" />
        <div class="flex-1 space-y-2">
          <div class="h-4 w-1/2 rounded bg-surface-variant" />
          <div class="h-3 w-1/3 rounded bg-surface-variant" />
        </div>
        <div class="h-5 w-5 rounded bg-surface-variant" />
      </div>
    </template>

    <!-- ── No medications at all (empty state) ── -->
    <div
      v-else-if="medications.length === 0 && !hasFilters"
      class="flex flex-col items-center py-16 text-center"
    >
      <div class="mb-6 flex h-32 w-32 items-center justify-center rounded-full bg-surface-variant">
        <UIcon name="i-heroicons-archive-box" class="h-16 w-16 text-outline" />
      </div>
      <h2 class="mb-2 text-lg font-semibold text-on-surface">尚無藥品紀錄</h2>
      <p class="mb-8 max-w-xs text-sm leading-relaxed text-on-surface-variant">
        添加您正在服用的藥物，我們將協助您追蹤劑量並提醒服藥時間，守護您的健康。
      </p>
      <UButton :to="ROUTE.medication.new()">
        <template #leading><UIcon name="i-heroicons-plus" class="h-4 w-4" /></template>
        新增第一筆藥品
      </UButton>

      <!-- Feature hints -->
      <div class="mt-12 grid grid-cols-1 gap-4 text-left sm:grid-cols-3 sm:gap-6">
        <div v-for="hint in HINTS" :key="hint.label" class="flex flex-col items-center gap-2 text-center">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-container">
            <UIcon :name="hint.icon" class="h-5 w-5 text-brand" />
          </div>
          <p class="text-sm font-semibold text-on-surface">{{ hint.label }}</p>
          <p class="text-xs leading-relaxed text-on-surface-variant">{{ hint.desc }}</p>
        </div>
      </div>
    </div>

    <!-- ── Search no results ── -->
    <div
      v-else-if="filteredMeds.length === 0"
      class="flex flex-col items-center py-16 text-center"
    >
      <div class="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-surface-variant">
        <UIcon name="i-heroicons-magnifying-glass" class="h-12 w-12 text-outline" />
      </div>
      <h2 class="mb-2 text-lg font-semibold text-on-surface">找不到符合的藥品</h2>
      <p class="mb-6 text-sm text-on-surface-variant">嘗試修改搜尋關鍵字或更改篩選條件</p>
      <UButton variant="outline" @click="resetSearch">清除篩選</UButton>
    </div>

    <!-- ── Medication list ── -->
    <template v-else>
      <div class="flex flex-col gap-3">
        <NuxtLink
          v-for="med in pagedMeds"
          :key="med.id"
          :to="ROUTE.medication.detail(med.id)"
          class="flex items-center gap-4 rounded-2xl bg-surface-card p-4 transition-colors hover:bg-surface"
        >
          <!-- Form icon -->
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
            :class="getFormMeta(med.form).bgClass"
          >
            <UIcon
              :name="getFormMeta(med.form).icon"
              class="h-6 w-6"
              :class="getFormMeta(med.form).textClass"
            />
          </div>

          <!-- Info -->
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold text-on-surface">{{ med.name }}</p>
            <p class="truncate text-sm text-on-surface-variant">
              {{ med.form }} · {{ med.patientName }}
            </p>
          </div>

          <!-- Arrow -->
          <UIcon name="i-heroicons-chevron-right" class="h-5 w-5 shrink-0 text-on-surface-variant" />
        </NuxtLink>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="mt-6 flex items-center justify-center gap-1">
        <button
          class="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
          :class="currentPage === 1 ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface'"
          @click="prevPage"
        >
          <UIcon name="i-heroicons-chevron-left" class="h-4 w-4" />
        </button>

        <template v-for="p in pageRange" :key="p">
          <span
            v-if="p === '...'"
            class="flex h-9 w-9 items-center justify-center text-sm text-on-surface-variant"
          >…</span>
          <button
            v-else
            class="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium transition-colors"
            :class="p === currentPage ? 'bg-brand text-white' : 'text-on-surface hover:bg-surface'"
            @click="currentPage = p as number"
          >{{ p }}</button>
        </template>

        <button
          class="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
          :class="currentPage === totalPages ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface'"
          @click="nextPage"
        >
          <UIcon name="i-heroicons-chevron-right" class="h-4 w-4" />
        </button>
      </div>
    </template>

    <!-- ── Mobile FAB ── -->
    <NuxtLink
      :to="ROUTE.medication.new()"
      class="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center
             rounded-full bg-brand text-white shadow-lg transition-transform
             hover:scale-105 active:scale-95 sm:hidden"
      aria-label="新增藥品"
    >
      <UIcon name="i-heroicons-plus" class="h-6 w-6" />
    </NuxtLink>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { DOSAGE_FORMS, getFormMeta } from '~/utils/mockMedications'

interface MedicationListItem {
  id: string; name: string; dosage_form: string
  patient_id: string; patient_name: string; notes: string | null
}
interface MedicationListData {
  page: number; page_size: number; total_size: number; list: MedicationListItem[]
}
interface Medication {
  id: string; name: string; subname: string; form: string
  patientName: string; patientId: string; notes: string
}

useHead({ title: '藥品 — Medi Check' })

const HINTS = [
  { icon: 'i-heroicons-bell-alert',   label: '精準提醒', desc: '設定個人化鬧鐘，不再漏掉任何一劑藥物。' },
  { icon: 'i-heroicons-clock',         label: '用藥履歷', desc: '完整記錄服藥時間，提供醫師精確參考。' },
  { icon: 'i-heroicons-user-group',    label: '家人共享', desc: '隨時查看家中長輩或小孩的服藥進度。' },
]

const { request } = useApi()
const toast = useToast()

const PAGE_SIZE = 10

const searchQuery = ref('')
const filterForm  = ref('')
const currentPage = ref(1)
const isLoading   = ref(false)
const totalSize   = ref(0)
const medications = ref<Medication[]>([])

const toMed = (m: MedicationListItem): Medication => ({
  id: m.id, name: m.name, subname: '', form: m.dosage_form,
  patientName: m.patient_name, patientId: m.patient_id, notes: m.notes ?? '',
})

const loadMedications = async () => {
  isLoading.value = true
  try {
    const res = await request<MedicationListData>('/medications', {
      query: {
        ...(searchQuery.value ? { search: searchQuery.value } : {}),
        ...(filterForm.value  ? { dosage_form: filterForm.value } : {}),
        page: currentPage.value,
        page_size: PAGE_SIZE,
      },
    })
    if (res.success && res.data) {
      medications.value = res.data.list.map(toMed)
      totalSize.value   = res.data.total_size
    } else {
      medications.value = []; totalSize.value = 0
      toast.add({ title: '無法載入藥品', description: res.error?.message, color: 'red' })
    }
  } catch (err) {
    medications.value = []; totalSize.value = 0
    toast.add({ title: '無法載入藥品', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

onMounted(() => loadMedications())

let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { currentPage.value = 1; loadMedications() }, 400)
})
watch(filterForm, () => { currentPage.value = 1; loadMedications() })

const formFilterOptions = [
  { label: '所有劑型', value: '' },
  ...DOSAGE_FORMS.map(f => ({ label: f, value: f })),
]

const hasFilters   = computed(() => !!(searchQuery.value || filterForm.value))
const filteredMeds = computed(() => medications.value)
const pagedMeds    = computed(() => medications.value)
const totalPages   = computed(() => Math.max(1, Math.ceil(totalSize.value / PAGE_SIZE)))

const pageRange = computed((): (number | string)[] => {
  const n = totalPages.value
  if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1)
  const cur = currentPage.value
  const range: (number | string)[] = [1]
  if (cur > 3) range.push('...')
  for (let i = Math.max(2, cur - 1); i <= Math.min(n - 1, cur + 1); i++) range.push(i)
  if (cur < n - 2) range.push('...')
  range.push(n)
  return range
})

const prevPage = () => { if (currentPage.value > 1) { currentPage.value--; loadMedications() } }
const nextPage = () => { if (currentPage.value < totalPages.value) { currentPage.value++; loadMedications() } }

const resetSearch = () => {
  searchQuery.value = ''
  filterForm.value  = ''
  currentPage.value = 1
  loadMedications()
}
</script>
