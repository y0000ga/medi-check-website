<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">

    <!-- Header -->
    <div class="mb-5">
      <p class="mb-0.5 text-sm font-semibold uppercase tracking-widest text-brand">Medication Logs</p>
      <h1 class="text-2xl font-bold text-on-surface">服藥紀錄</h1>
      <p class="text-sm text-on-surface-variant">追蹤並管理您的健康進度</p>
    </div>

    <!-- Stats row — scoped to selected date only, before secondary filters -->
    <div class="mb-4 grid grid-cols-3 gap-3">
      <div class="rounded-2xl bg-surface-card p-4 text-center shadow-card">
        <p class="text-2xl font-bold text-on-surface">{{ statsTotal }}</p>
        <p class="mt-0.5 text-xs text-on-surface-variant">全部</p>
      </div>
      <div class="rounded-2xl bg-surface-card p-4 text-center shadow-card">
        <p class="text-2xl font-bold text-status-taken">{{ statsTaken }}</p>
        <p class="mt-0.5 text-xs text-on-surface-variant">已服用</p>
      </div>
      <div class="rounded-2xl bg-surface-card p-4 text-center shadow-card">
        <p class="text-2xl font-bold text-status-overdue">{{ statsOverdue }}</p>
        <p class="mt-0.5 text-xs text-on-surface-variant">已逾時</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="mb-4 rounded-2xl bg-surface-card p-4 shadow-card">
      <div class="flex flex-col gap-3 md:flex-row md:items-end">

        <UFormGroup label="選擇日期" class="md:w-44">
          <UInput v-model="filterDate" type="date" />
        </UFormGroup>

        <UFormGroup label="服用者" class="md:flex-1">
          <USelect
            v-model="filterPatient"
            :options="patientOptions"
            @update:model-value="onPatientChange"
          />
        </UFormGroup>

        <UFormGroup label="藥物類型" class="md:flex-1">
          <USelect v-model="filterMedication" :options="medicationOptions" />
        </UFormGroup>

        <UFormGroup label="服藥狀態" class="md:flex-1">
          <USelect v-model="filterStatus" :options="STATUS_OPTIONS" />
        </UFormGroup>

        <UButton
          icon="i-heroicons-arrow-path"
          variant="outline"
          color="gray"
          title="重設篩選"
          class="md:self-end"
          @click="resetFilters"
        />

      </div>
    </div>

    <!-- Loading skeleton -->
    <template v-if="isLoading">
      <div class="space-y-3">
        <div
          v-for="i in 3"
          :key="i"
          class="flex h-[104px] animate-pulse overflow-hidden rounded-2xl bg-surface-card shadow-card"
        >
          <div class="w-1.5 bg-outline-variant" />
          <div class="flex flex-1 items-start gap-3 p-4">
            <div class="h-8 w-14 rounded-lg bg-outline-variant" />
            <div class="flex-1 space-y-2 pt-1">
              <div class="h-4 w-1/2 rounded bg-outline-variant" />
              <div class="h-3 w-1/3 rounded bg-outline-variant" />
              <div class="h-3 w-2/5 rounded bg-outline-variant" />
              <div class="h-5 w-16 rounded-full bg-outline-variant" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Empty state -->
    <template v-else-if="filteredRecords.length === 0">
      <div class="flex flex-col items-center justify-center py-16 text-center">
        <div class="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-container">
          <UIcon name="i-heroicons-calendar-days" class="h-10 w-10 text-brand" />
        </div>
        <h2 class="mb-2 text-lg font-bold text-on-surface">此日期沒有服藥紀錄</h2>
        <p class="max-w-xs text-sm text-on-surface-variant">
          此日期尚無服藥紀錄。請嘗試選擇其他日期，或確認已建立對應的排程。
        </p>
      </div>
    </template>

    <!-- Record list -->
    <template v-else>
      <div class="space-y-3">
        <div
          v-for="h in paginatedRecords"
          :key="h.id"
          class="flex cursor-pointer overflow-hidden rounded-2xl bg-surface-card
                 shadow-card transition-shadow hover:shadow-md"
          @click="goToDetail(h.id)"
        >
          <!-- Status accent bar -->
          <div class="w-1.5 shrink-0" :class="STATUS_BAR_CLASS[h.status]" />

          <!-- Card body -->
          <div class="flex flex-1 items-start gap-3 p-4">

            <!-- Time display column -->
            <div class="w-14 shrink-0 text-center">
              <p class="text-xl font-bold leading-tight text-on-surface">
                {{ getDisplayTime(h).hm }}
              </p>
              <p
                v-if="getDisplayTime(h).period"
                class="text-xs text-on-surface-variant"
              >{{ getDisplayTime(h).period }}</p>
            </div>

            <!-- Info column -->
            <div class="min-w-0 flex-1">
              <div class="flex items-start gap-2">
                <div class="min-w-0 flex-1">
                  <p class="truncate font-bold text-on-surface">{{ h.medicationName }}</p>
                  <p v-if="h.medicationSubname" class="text-xs text-on-surface-variant">
                    ({{ h.medicationSubname }})
                  </p>
                </div>
                <button
                  type="button"
                  class="shrink-0 p-0.5 transition-opacity hover:opacity-70"
                  @click.stop="goToEdit(h.id)"
                >
                  <UIcon name="i-heroicons-pencil-square" class="h-5 w-5 text-on-surface-variant" />
                </button>
              </div>

              <p class="mt-1 text-xs text-on-surface-variant">
                {{ h.patientName }} · {{ h.medicationForm }}
              </p>

              <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-on-surface-variant">
                <span class="flex items-center gap-1">
                  <UIcon name="i-heroicons-clock" class="h-3 w-3" />
                  {{ formatTimeFull(h.scheduledAt) }}
                </span>
                <span class="flex items-center gap-1">
                  <UIcon name="i-heroicons-beaker" class="h-3 w-3" />
                  {{ h.dosage }} {{ h.dosageUnit }}
                </span>
              </div>

              <div class="mt-2">
                <span
                  class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="STATUS_BADGE_CLASS[h.status]"
                >{{ STATUS_LABEL[h.status] }}</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="mt-6 flex items-center justify-center gap-1">
        <UButton
          icon="i-heroicons-chevron-left"
          variant="ghost"
          color="gray"
          size="sm"
          :disabled="currentPage === 1"
          @click="currentPage--"
        />

        <template v-for="p in paginationPages" :key="String(p)">
          <span v-if="p === '...'" class="px-2 text-on-surface-variant">…</span>
          <UButton
            v-else
            size="sm"
            :variant="currentPage === p ? 'solid' : 'ghost'"
            :color="currentPage === p ? 'primary' : 'gray'"
            class="min-w-[2rem]"
            @click="currentPage = p as number"
          >{{ p }}</UButton>
        </template>

        <UButton
          icon="i-heroicons-chevron-right"
          variant="ghost"
          color="gray"
          size="sm"
          :disabled="currentPage === totalPages"
          @click="currentPage++"
        />
      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import {
  STATUS_LABEL,
  STATUS_BADGE_CLASS,
  STATUS_BAR_CLASS,
  getDisplayTime,
  formatTimeFull,
} from '~/utils/mockHistories'
import type { HistoryRecord, HistoryStatus } from '~/utils/mockHistories'

useHead({ title: '服藥紀錄 — Medi Check' })

const router      = useRouter()
const { request } = useApi()
const toast       = useToast()

// ── API types ─────────────────────────────────────────────────────────────────
interface ApiPatientSnapshot    { id: string; name: string }
interface ApiMedicationSnapshot { id: string | null; name: string; dosage_form: string | null }
interface ApiScheduleSnapshot   { id: string | null; scheduled_at: string; amount: number; dose_unit: string | null }

interface HistoryListItemResponse {
  id: string
  intake_at: string | null
  status: 'pending' | 'taken' | 'missed'
  taken_amount: number | null
  patient_snapshot: ApiPatientSnapshot
  medication_snapshot: ApiMedicationSnapshot
  schedule_snapshot: ApiScheduleSnapshot
}

interface ListHistoriesResponse {
  page: number; total_size: number; intaken_size: number; missed_size: number
  list: HistoryListItemResponse[]
}

function mapApiHistory(r: HistoryListItemResponse): HistoryRecord {
  const status: HistoryStatus = r.status === 'missed' ? 'overdue' : r.status
  return {
    id:                r.id,
    patientId:         r.patient_snapshot.id,
    patientName:       r.patient_snapshot.name,
    medicationId:      r.medication_snapshot.id ?? '',
    medicationName:    r.medication_snapshot.name,
    medicationSubname: '',
    medicationForm:    r.medication_snapshot.dosage_form ?? '',
    scheduledAt:       r.schedule_snapshot.scheduled_at,
    takenAt:           r.intake_at ?? null,
    dosage:            r.taken_amount ?? r.schedule_snapshot.amount,
    dosageUnit:        r.schedule_snapshot.dose_unit ?? '',
    status,
  }
}

// ── Filters ───────────────────────────────────────────────────────────────────
const today            = new Date().toISOString().slice(0, 10)
const filterDate       = ref(today)
const filterPatient    = ref('')
const filterMedication = ref('')
const filterStatus     = ref('')

const STATUS_OPTIONS = [
  { label: '全部狀態', value: '' },
  { label: '已服用',   value: 'taken' },
  { label: '已逾時',   value: 'overdue' },
  { label: '待確認',   value: 'pending' },
]

// ── Data ──────────────────────────────────────────────────────────────────────
const isLoading = ref(false)
const histories = ref<HistoryRecord[]>([])

const loadHistories = async () => {
  isLoading.value = true
  histories.value = []
  try {
    const res = await request<ListHistoriesResponse>('/histories', {
      params: { from_date: filterDate.value, to_date: filterDate.value, page_size: 100, page: 1 },
    })
    if (res.success && res.data) histories.value = res.data.list.map(mapApiHistory)
    else toast.add({ title: '無法載入服藥紀錄', description: res.error?.message, color: 'red' })
  } catch (err) {
    toast.add({ title: '無法載入服藥紀錄', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

onMounted(loadHistories)

// Reload when date changes; reset secondary filters
watch(filterDate, () => {
  filterPatient.value    = ''
  filterMedication.value = ''
  filterStatus.value     = ''
  currentPage.value      = 1
  loadHistories()
})

// ── Stats (scoped to the full day, before secondary filters) ──────────────────
const statsTotal   = computed(() => histories.value.length)
const statsTaken   = computed(() => histories.value.filter(h => h.status === 'taken').length)
const statsOverdue = computed(() => histories.value.filter(h => h.status === 'overdue').length)

// ── Patient options derived from the day's records ────────────────────────────
const patientOptions = computed(() => {
  const seen = new Set<string>()
  const opts = [{ label: '所有對象', value: '' }]
  for (const h of histories.value) {
    if (!seen.has(h.patientId)) {
      seen.add(h.patientId)
      opts.push({ label: h.patientName, value: h.patientId })
    }
  }
  return opts
})

// ── Medication options scoped to the selected patient ─────────────────────────
const medicationOptions = computed(() => {
  const pool = filterPatient.value
    ? histories.value.filter(h => h.patientId === filterPatient.value)
    : histories.value
  const seen = new Set<string>()
  const opts = [{ label: '全部藥物', value: '' }]
  for (const h of pool) {
    if (!seen.has(h.medicationId)) {
      seen.add(h.medicationId)
      opts.push({ label: h.medicationName, value: h.medicationId })
    }
  }
  return opts
})

const onPatientChange = () => { filterMedication.value = '' }

const resetFilters = () => {
  filterDate.value       = today
  filterPatient.value    = ''
  filterMedication.value = ''
  filterStatus.value     = ''
}

const filteredRecords = computed(() =>
  histories.value.filter(h => {
    if (filterPatient.value    && h.patientId    !== filterPatient.value)    return false
    if (filterMedication.value && h.medicationId !== filterMedication.value) return false
    if (filterStatus.value     && h.status       !== filterStatus.value)     return false
    return true
  })
)

// ── Pagination ─────────────────────────────────────────────────────────────────
const PAGE_SIZE   = 5
const currentPage = ref(1)

watch(filteredRecords, () => { currentPage.value = 1 })

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredRecords.value.length / PAGE_SIZE))
)

const paginatedRecords = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filteredRecords.value.slice(start, start + PAGE_SIZE)
})

const paginationPages = computed((): (number | '...')[] => {
  const total = totalPages.value
  const cur   = currentPage.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  if (cur > 3)         pages.push('...')
  for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) pages.push(p)
  if (cur < total - 2) pages.push('...')
  pages.push(total)
  return pages
})

// ── Navigation ────────────────────────────────────────────────────────────────
const goToDetail = (id: string) => router.push(ROUTE.history.detail(id))
const goToEdit   = (id: string) => router.push(ROUTE.history.edit(id))
</script>
