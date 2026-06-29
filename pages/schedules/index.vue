<template>
  <div class="px-4 pb-24 pt-6 md:px-6 md:pb-8 lg:px-8">

    <!-- ── Header + Toolbar ── -->
    <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
      <div class="shrink-0">
        <h1 class="text-2xl font-bold text-on-surface">排程</h1>
        <p class="mt-0.5 text-sm text-on-surface-variant">管理您的病患預約與醫療排程</p>
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center lg:ml-auto">
        <UInput
          v-model="searchQuery"
          placeholder="搜尋藥品或病人..."
          icon="i-heroicons-magnifying-glass"
          class="sm:w-64"
        />
        <USelect v-model="filterPatient" :options="patientFilterOptions" class="sm:w-44" />
        <UButton class="hidden sm:flex" :to="ROUTE.schedule.new()">
          <template #leading><UIcon name="i-heroicons-plus" class="h-4 w-4" /></template>
          新增排程
        </UButton>
      </div>
    </div>

    <!-- ── Loading skeleton ── -->
    <template v-if="isLoading">
      <div v-for="i in 3" :key="i" class="mb-3 animate-pulse rounded-2xl bg-surface-card p-4 shadow-card">
        <div class="flex gap-4">
          <div class="h-10 w-10 shrink-0 rounded-xl bg-surface-variant" />
          <div class="flex-1 space-y-2.5">
            <div class="flex justify-between gap-4">
              <div class="h-4 w-1/3 rounded bg-surface-variant" />
              <div class="h-4 w-1/4 rounded bg-surface-variant" />
            </div>
            <div class="h-3 w-1/2 rounded bg-surface-variant" />
            <div class="h-3 w-2/5 rounded bg-surface-variant" />
          </div>
        </div>
      </div>
    </template>

    <!-- ── Empty state ── -->
    <div v-else-if="filteredSchedules.length === 0" class="flex flex-col items-center py-10 text-center">
      <div class="mb-6 flex h-40 w-40 items-center justify-center rounded-full bg-surface-variant">
        <UIcon name="i-heroicons-calendar-x-mark" class="h-20 w-20 text-outline" />
      </div>
      <h2 class="mb-2 text-xl font-bold text-on-surface">尚無排程紀錄</h2>
      <p class="mb-6 max-w-sm text-sm leading-relaxed text-on-surface-variant">
        您目前沒有任何已排定的醫療排程。<br />
        現在就為您的病患新增第一筆排程，開始輕鬆管理照護流程。
      </p>
      <UButton :to="ROUTE.schedule.new()">
        <template #leading><UIcon name="i-heroicons-plus" class="h-4 w-4" /></template>
        新增第一筆排程
      </UButton>

      <div class="mt-10 grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          v-for="hint in FEATURE_HINTS"
          :key="hint.title"
          class="flex flex-col items-center gap-2 rounded-2xl bg-surface-card p-5 shadow-card"
        >
          <div class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-container">
            <UIcon :name="hint.icon" class="h-5 w-5 text-brand" />
          </div>
          <p class="text-sm font-semibold text-on-surface">{{ hint.title }}</p>
          <p class="text-center text-xs leading-relaxed text-on-surface-variant">{{ hint.desc }}</p>
        </div>
      </div>
    </div>

    <!-- ── Schedule list ── -->
    <template v-else>
      <div class="space-y-3">
        <div
          v-for="s in pagedSchedules"
          :key="s.id"
          class="cursor-pointer rounded-2xl bg-surface-card p-4 shadow-card transition-shadow hover:shadow-md"
          @click="navigateToDetail(s.id)"
        >
          <div class="flex gap-4">
            <!-- Form icon -->
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="getFormMeta(s.medicationForm).bgClass"
            >
              <UIcon
                :name="getFormMeta(s.medicationForm).icon"
                class="h-5 w-5"
                :class="getFormMeta(s.medicationForm).textClass"
              />
            </div>

            <!-- Info -->
            <div class="min-w-0 flex-1">
              <!-- Row 1: name + times + edit icon -->
              <div class="flex items-start justify-between gap-3">
                <p class="font-bold text-on-surface">
                  {{ s.medicationName }}
                  <span v-if="s.medicationSubname" class="font-normal text-on-surface-variant">({{ s.medicationSubname }})</span>
                </p>
                <div class="flex shrink-0 items-center gap-2">
                  <p class="text-right text-sm font-semibold text-brand">
                    {{ s.timeSlots.map(t => formatTime(t)).join(', ') }}
                  </p>
                  <button
                    class="rounded-lg p-1 text-on-surface-variant transition-colors hover:bg-surface hover:text-on-surface"
                    @click.stop="navigateToEdit(s.id)"
                  >
                    <UIcon name="i-heroicons-pencil-square" class="h-4 w-4" />
                  </button>
                </div>
              </div>

              <!-- Row 2: form badge + patient + dosage -->
              <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    :class="`${getFormMeta(s.medicationForm).bgClass} ${getFormMeta(s.medicationForm).textClass}`"
                  >{{ s.medicationForm }}</span>
                  <span class="text-xs text-on-surface-variant">照護對象：{{ s.patientName }}</span>
                </div>
                <span class="text-xs text-on-surface-variant">{{ s.dosage }} {{ s.dosageUnit }}</span>
              </div>

              <!-- Row 3: frequency + end condition -->
              <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                <span class="flex items-center gap-1">
                  <UIcon name="i-heroicons-arrow-path" class="h-3.5 w-3.5" />
                  {{ formatRepeatRule(s) }}
                </span>
                <span class="flex items-center gap-1">
                  <UIcon name="i-heroicons-clock" class="h-3.5 w-3.5" />
                  {{ formatEndCondition(s) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="mt-5 flex items-center justify-between">
        <span class="text-sm text-on-surface-variant">
          顯示 {{ pageStart }}–{{ pageEnd }} 筆，共 {{ filteredSchedules.length }} 筆
        </span>
        <div class="flex items-center gap-1">
          <button
            class="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
            :class="currentPage === 1 ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface'"
            @click="prevPage"
          ><UIcon name="i-heroicons-chevron-left" class="h-4 w-4" /></button>

          <template v-for="(p, i) in pageNumbers" :key="i">
            <span v-if="p === '...'" class="flex h-8 w-8 items-center justify-center text-xs text-on-surface-variant">…</span>
            <button
              v-else
              class="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-colors"
              :class="p === currentPage ? 'bg-brand text-white' : 'text-on-surface hover:bg-surface'"
              @click="goToPage(p as number)"
            >{{ p }}</button>
          </template>

          <button
            class="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
            :class="currentPage === totalPages ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface'"
            @click="nextPage"
          ><UIcon name="i-heroicons-chevron-right" class="h-4 w-4" /></button>
        </div>
      </div>
    </template>

    <!-- Mobile FAB -->
    <NuxtLink
      :to="ROUTE.schedule.new()"
      class="fixed bottom-6 right-6 flex items-center gap-2 rounded-full bg-brand
             px-5 py-3 text-sm font-semibold text-white shadow-lg transition-transform
             hover:bg-brand-dark active:scale-95 sm:hidden"
    >
      <UIcon name="i-heroicons-plus" class="h-5 w-5" />
      新增排程
    </NuxtLink>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import {
  getFormMeta, formatTime, formatRepeatRule, formatEndCondition, INT_TO_WEEKDAY,
} from '~/utils/mockSchedules'
import type { Schedule, WeekDay } from '~/utils/mockSchedules'

useHead({ title: '排程 — Medi Check' })

const router      = useRouter()
const { request } = useApi()
const toast       = useToast()

const PAGE_SIZE = 3

const FEATURE_HINTS = [
  { icon: 'i-heroicons-sparkles',            title: '智慧排程提示', desc: '系統將根據醫囑自動為您整理待事項。' },
  { icon: 'i-heroicons-device-phone-mobile', title: '多平台同步',   desc: '所有變動都將即時同步至病患端 App。' },
  { icon: 'i-heroicons-lock-closed',         title: '隱私安全',     desc: '所有資料均經高強度加密，確保個資無虞。' },
]

interface ScheduleDetailResponse {
  id: string; patient_id: string; patient_name: string
  medication_id: string; medication_name: string; medication_dosage_form: string
  timezone: string; start_date: string; time_slots: string[]
  amount: number; dose_unit: string | null
  frequency_unit: string | null; interval: number | null
  weekdays: number[] | null; end_type: string | null
  until_date: string | null; occurrence_count: number | null
}

interface ListSchedulesResponse { page: number; total_size: number; list: ScheduleDetailResponse[] }
interface PatientOption { id: string; name: string }

const isLoading     = ref(false)
const searchQuery   = ref('')
const filterPatient = ref('')
const currentPage   = ref(1)
const schedules     = ref<Schedule[]>([])
const patients      = ref<PatientOption[]>([])

function mapApiSchedule(r: ScheduleDetailResponse): Schedule {
  const isRepeat = r.frequency_unit !== null
  if (!isRepeat) {
    return {
      id: r.id, patientId: r.patient_id, patientName: r.patient_name,
      medicationId: r.medication_id, medicationName: r.medication_name,
      medicationSubname: '', medicationForm: r.medication_dosage_form,
      startDate: r.start_date, timeSlots: r.time_slots,
      dosage: r.amount, dosageUnit: r.dose_unit ?? '',
      scheduleType: 'once',
    }
  }
  const endCondition: 'never' | 'date' | 'count' =
    !r.end_type || r.end_type === 'never' ? 'never' :
    r.end_type === 'until' ? 'date' : 'count'
  return {
    id: r.id, patientId: r.patient_id, patientName: r.patient_name,
    medicationId: r.medication_id, medicationName: r.medication_name,
    medicationSubname: '', medicationForm: r.medication_dosage_form,
    startDate: r.start_date, timeSlots: r.time_slots,
    dosage: r.amount, dosageUnit: r.dose_unit ?? '',
    scheduleType: 'repeat',
    repeatFrequency: r.frequency_unit === 'week' ? 'weekly' : 'daily',
    repeatInterval: r.interval ?? 1,
    repeatDays: (r.weekdays ?? []).map(n => INT_TO_WEEKDAY[n]).filter(Boolean) as WeekDay[],
    endCondition,
    endDate: endCondition === 'date' ? (r.until_date ?? '') : undefined,
    endCount: endCondition === 'count' ? (r.occurrence_count ?? 0) : undefined,
  }
}

const loadSchedules = async () => {
  isLoading.value = true
  try {
    const params: Record<string, unknown> = { page: 1, page_size: 100 }
    if (filterPatient.value) params.patient_ids = filterPatient.value
    const res = await request<ListSchedulesResponse>('/schedules', { params })
    if (res.success && res.data) schedules.value = res.data.list.map(mapApiSchedule)
  } catch (err) {
    toast.add({ title: '無法載入排程', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

const loadPatients = async () => {
  try {
    const res = await request<PatientOption[]>('/patients/options')
    if (res.success && res.data) patients.value = res.data
  } catch { /* non-fatal */ }
}

onMounted(() => { loadPatients(); loadSchedules() })

const patientFilterOptions = computed(() => [
  { label: '所有對象', value: '' },
  ...patients.value.map(p => ({ label: p.name, value: p.id })),
])

const filteredSchedules = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return schedules.value
  return schedules.value.filter(s =>
    s.medicationName.toLowerCase().includes(q) ||
    s.patientName.toLowerCase().includes(q)
  )
})

watch([searchQuery, filterPatient], () => { currentPage.value = 1 })
watch(filterPatient, loadSchedules)

const totalPages = computed(() => Math.max(1, Math.ceil(filteredSchedules.value.length / PAGE_SIZE)))
const pageStart  = computed(() => (currentPage.value - 1) * PAGE_SIZE + 1)
const pageEnd    = computed(() => Math.min(currentPage.value * PAGE_SIZE, filteredSchedules.value.length))

const pagedSchedules = computed(() =>
  filteredSchedules.value.slice((currentPage.value - 1) * PAGE_SIZE, currentPage.value * PAGE_SIZE)
)

const pageNumbers = computed((): (number | '...')[] => {
  const total = totalPages.value
  const cur   = currentPage.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  if (cur > 3) pages.push('...')
  for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) pages.push(p)
  if (cur < total - 2) pages.push('...')
  pages.push(total)
  return pages
})

const prevPage         = () => { if (currentPage.value > 1) currentPage.value-- }
const nextPage         = () => { if (currentPage.value < totalPages.value) currentPage.value++ }
const goToPage         = (p: number) => { currentPage.value = p }
const navigateToDetail = (id: string) => { router.push(ROUTE.schedule.detail(id)) }
const navigateToEdit   = (id: string) => { router.push(ROUTE.schedule.edit(id)) }
</script>
