<template>
  <div class="px-4 py-6 md:px-6 lg:px-8">

    <!-- ── Page header ── -->
    <div class="mb-5 flex items-center justify-between">
      <h1 class="text-2xl font-bold text-on-surface">服藥紀錄</h1>
      <span class="rounded-full bg-brand-container px-3 py-1 text-sm font-medium text-brand">
        {{ headerDate }}
      </span>
    </div>

    <!-- ── Week date picker ── -->
    <div class="mb-5 flex items-center gap-1.5">
      <button
        type="button"
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
               text-on-surface-variant transition-colors hover:bg-surface-variant"
        aria-label="上一週"
        @click="prevWeek"
      >
        <UIcon name="i-heroicons-chevron-left" class="h-4 w-4" />
      </button>

      <div class="grid flex-1 grid-cols-7 gap-1">
        <button
          v-for="day in weekDays"
          :key="day.toISOString()"
          type="button"
          class="flex flex-col items-center rounded-xl py-2 transition-colors"
          :class="isSameDay(day, selectedDate)
            ? 'bg-brand text-white'
            : 'text-on-surface-variant hover:bg-surface'"
          @click="selectedDate = day"
        >
          <span class="text-xs font-medium">{{ dayAbbr(day) }}</span>
          <span class="mt-0.5 text-sm font-bold leading-none">{{ day.getDate() }}</span>
          <!-- Today indicator (when today is not selected) -->
          <span
            v-if="isToday(day) && !isSameDay(day, selectedDate)"
            class="mt-1 h-1 w-1 rounded-full bg-brand"
          />
          <span v-else class="mt-1 h-1 w-1" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
               text-on-surface-variant transition-colors hover:bg-surface-variant"
        aria-label="下一週"
        @click="nextWeek"
      >
        <UIcon name="i-heroicons-chevron-right" class="h-4 w-4" />
      </button>
    </div>

    <!-- ── Filters ── -->
    <div class="mb-5">
      <!-- Mobile toggle (hidden on md+) -->
      <div class="flex items-center justify-between md:hidden">
        <button
          type="button"
          class="flex items-center gap-1.5 text-sm text-on-surface-variant"
          @click="filterOpen = !filterOpen"
        >
          <UIcon name="i-heroicons-funnel" class="h-4 w-4" />
          篩選條件
        </button>
        <button
          v-if="hasFilters"
          type="button"
          class="text-sm text-brand"
          @click="resetFilters"
        >重設</button>
      </div>

      <!-- Dropdowns: stacked on mobile (conditional), row on md+ (always) -->
      <div
        class="gap-4"
        :class="filterOpen
          ? 'mt-3 flex flex-col md:mt-0 md:flex-row'
          : 'hidden md:flex md:flex-row'"
      >
        <div class="flex flex-1 flex-col gap-1">
          <span class="text-xs font-medium text-on-surface-variant">對象</span>
          <USelect v-model="filterPatient" :options="patientOptions" size="sm" />
        </div>
        <div class="flex flex-1 flex-col gap-1">
          <span class="text-xs font-medium text-on-surface-variant">藥物類型</span>
          <USelect v-model="filterMed" :options="medOptions" size="sm" />
        </div>
        <div class="flex flex-1 flex-col gap-1">
          <span class="text-xs font-medium text-on-surface-variant">狀態</span>
          <USelect v-model="filterStatus" :options="statusOptions" size="sm" />
        </div>
      </div>
    </div>

    <!-- ── Content ── -->

    <!-- Loading skeleton -->
    <template v-if="isLoading">
      <div
        v-for="i in 3"
        :key="i"
        class="mb-3 animate-pulse overflow-hidden rounded-2xl border-l-4 border-outline-variant bg-surface-card p-4"
      >
        <div class="flex items-start gap-3">
          <div class="h-12 w-14 rounded-lg bg-surface-variant" />
          <div class="flex-1 space-y-2 py-1">
            <div class="h-4 w-3/4 rounded bg-surface-variant" />
            <div class="h-3 w-1/2 rounded bg-surface-variant" />
            <div class="h-3 w-1/3 rounded bg-surface-variant" />
          </div>
          <div class="h-5 w-14 rounded-full bg-surface-variant" />
        </div>
      </div>
    </template>

    <!-- Empty state -->
    <div v-else-if="filteredEvents.length === 0" class="flex flex-col items-center py-16 text-center">
      <div class="mb-6 flex h-32 w-32 items-center justify-center rounded-full bg-surface-variant">
        <UIcon name="i-heroicons-calendar-days" class="h-16 w-16 text-outline" />
      </div>
      <h2 class="mb-2 text-lg font-semibold text-on-surface">此日期沒有服藥事件</h2>
      <p class="mb-6 max-w-xs text-sm leading-relaxed text-on-surface-variant">
        今天還沒有設定任何用藥提醒，現在就新增您的第一份排程吧。
      </p>
      <UButton color="primary" :to="ROUTE.schedule.new()">
        <template #leading>
          <UIcon name="i-heroicons-plus" class="h-4 w-4" />
        </template>
        新增排程
      </UButton>
    </div>

    <!-- Event list -->
    <div v-else class="flex flex-col gap-3">
      <div
        v-for="event in filteredEvents"
        :key="event.id"
        class="overflow-hidden rounded-2xl border-l-4 bg-surface-card transition-opacity"
        :class="[
          event.status === 'pending' ? 'border-status-pending' :
          event.status === 'overdue' ? 'border-status-overdue' :
          'border-outline-variant',
          event.status === 'taken' ? 'opacity-70' : '',
        ]"
      >
        <!-- Main card row -->
        <div class="flex items-start gap-3 p-4">

          <!-- Time column -->
          <div class="shrink-0 min-w-[52px]">
            <p
              class="text-xl font-bold leading-none"
              :class="event.status === 'taken'   ? 'text-on-surface-variant' :
                      event.status === 'overdue'  ? 'text-status-overdue'    :
                      'text-status-pending'"
            >{{ event.time }}</p>
            <p class="mt-1 text-xs text-on-surface-variant">{{ getPeriod(event.time) }}</p>
          </div>

          <!-- Medication info -->
          <div class="min-w-0 flex-1">
            <p
              class="font-semibold leading-tight text-on-surface"
              :class="{ 'line-through text-on-surface-variant': event.status === 'taken' }"
            >
              {{ event.medicationName }}
              <span v-if="event.medicationSubname" class="font-normal text-sm text-on-surface-variant">
                （{{ event.medicationSubname }}）
              </span>
            </p>
            <p class="mt-1 text-sm text-on-surface-variant">{{ event.patientName }}</p>
            <p class="text-sm text-on-surface-variant">{{ event.form }} · {{ event.dosage }} {{ event.unit }}</p>
          </div>

          <!-- Status badge + desktop action -->
          <div class="shrink-0 flex flex-col items-end gap-2">
            <span
              class="rounded-full px-2.5 py-0.5 text-xs font-medium leading-5"
              :class="event.status === 'pending' ? 'bg-status-pending-bg text-status-pending' :
                      event.status === 'overdue'  ? 'bg-status-overdue-bg text-status-overdue'  :
                      'bg-status-taken-bg text-status-taken'"
            >
              {{ STATUS_LABEL[event.status] }}
            </span>

            <!-- Action: desktop only (sm+) -->
            <div class="hidden sm:block">
              <UButton
                v-if="event.status === 'pending'"
                size="sm" color="primary"
                @click="handleConfirm(event.id)"
              >確認服用</UButton>
              <UButton
                v-else-if="event.status === 'overdue'"
                size="sm" variant="outline" color="primary"
                @click="handleLateConfirm(event.id)"
              >補服確認</UButton>
              <span
                v-else
                class="flex items-center gap-0.5 text-xs text-on-surface-variant"
              >
                <UIcon name="i-heroicons-check-circle" class="h-3.5 w-3.5 text-status-taken" />
                {{ event.takenAt }}
              </span>
            </div>
          </div>
        </div>

        <!-- Mobile action row (hidden on sm+) -->
        <div
          v-if="event.status === 'pending' || event.status === 'overdue'"
          class="-mt-1 px-4 pb-4 sm:hidden"
        >
          <UButton
            v-if="event.status === 'pending'"
            block size="sm" color="primary"
            @click="handleConfirm(event.id)"
          >確認服用</UButton>
          <UButton
            v-else
            block size="sm" variant="outline" color="primary"
            @click="handleLateConfirm(event.id)"
          >補服確認</UButton>
        </div>
        <div v-else-if="event.status === 'taken'" class="-mt-1 px-4 pb-4 sm:hidden">
          <span class="flex items-center gap-1 text-xs text-on-surface-variant">
            <UIcon name="i-heroicons-check-circle" class="h-3.5 w-3.5 text-status-taken" />
            {{ event.takenAt }} 已服用
          </span>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

// ── Types ──────────────────────────────────────────────────────────────

interface MedicationEvent {
  id: string
  historyId?: string
  date: string
  time: string
  medicationName: string
  medicationSubname?: string
  patientName: string
  patientId: string
  medicationId: string
  form: string
  dosage: string
  unit: string
  status: 'pending' | 'taken' | 'overdue'
  takenAt?: string
}

interface ScheduleEventResponse {
  schedule_id: string
  patient_id: string
  patient_name: string
  medication_id: string
  medication_name: string
  medication_dosage_form: string
  scheduled_at: string
  amount: number
  dose_unit: string
  history: { id: string; status: 'pending' | 'taken' | 'missed'; intake_at: string | null } | null
}

// ── Date utilities ──────────────────────────────────────────────────────

const localDateStr = (d: Date): string => {
  const y  = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${da}`
}

const hhmm = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const ZH_DAY  = ['日', '一', '二', '三', '四', '五', '六']
const dayAbbr = (d: Date) => ZH_DAY[d.getDay()]
const isToday = (d: Date) => localDateStr(d) === localDateStr(new Date())
const isSameDay = (a: Date, b: Date) => localDateStr(a) === localDateStr(b)

const getWeekStart = (date: Date): Date => {
  const d   = new Date(date)
  const dow = d.getDay()
  d.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow))
  d.setHours(0, 0, 0, 0)
  return d
}

// ── API helpers ─────────────────────────────────────────────────────────

const deriveStatus = (ev: ScheduleEventResponse): MedicationEvent['status'] => {
  if (!ev.history) return new Date(ev.scheduled_at) < new Date() ? 'overdue' : 'pending'
  if (ev.history.status === 'taken')  return 'taken'
  if (ev.history.status === 'missed') return 'overdue'
  return 'pending'
}

const mapEvent = (ev: ScheduleEventResponse): MedicationEvent => ({
  id:             ev.schedule_id,
  historyId:      ev.history?.id,
  date:           localDateStr(new Date(ev.scheduled_at)),
  time:           hhmm(ev.scheduled_at),
  medicationName: ev.medication_name,
  patientName:    ev.patient_name,
  patientId:      ev.patient_id,
  medicationId:   ev.medication_id,
  form:           ev.medication_dosage_form,
  dosage:         String(ev.amount),
  unit:           ev.dose_unit,
  status:         deriveStatus(ev),
  takenAt:        ev.history?.intake_at ? hhmm(ev.history.intake_at) : undefined,
})

// ── Reactive state ──────────────────────────────────────────────────────

const { request } = useApi()
const toast       = useToast()
const router      = useRouter()

const selectedDate  = ref(new Date())
const isLoading     = ref(false)
const filterOpen    = ref(false)
const filterPatient = ref('')
const filterMed     = ref('')
const filterStatus  = ref('')
const events        = ref<MedicationEvent[]>([])

const STATUS_LABEL: Record<MedicationEvent['status'], string> = {
  pending: '待服用',
  taken:   '已服用',
  overdue: '已逾時',
}

useHead({ title: '服藥紀錄 — Medi Check' })

// ── Data loading ────────────────────────────────────────────────────────

const loadWeekEvents = async () => {
  isLoading.value = true
  try {
    const weekStart = getWeekStart(selectedDate.value)
    const weekEnd   = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    const res = await request<ScheduleEventResponse[]>('/schedule-matches', {
      query: { from_date: localDateStr(weekStart), to_date: localDateStr(weekEnd) },
    })
    events.value = res.success && res.data ? res.data.map(mapEvent) : []
    if (!res.success) toast.add({ title: '無法載入', description: res.error?.message, color: 'red' })
  } catch (err) {
    events.value = []
    toast.add({ title: '無法載入', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

const weekStartStr = computed(() => localDateStr(getWeekStart(selectedDate.value)))
watch(weekStartStr, () => loadWeekEvents())
onMounted(() => loadWeekEvents())

// ── Week navigation ─────────────────────────────────────────────────────

const weekDays = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(getWeekStart(selectedDate.value))
    d.setDate(d.getDate() + i)
    return d
  })
)

const prevWeek = () => {
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() - 7)
  selectedDate.value = d
}

const nextWeek = () => {
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() + 7)
  selectedDate.value = d
}

const headerDate = computed(() => {
  const d = selectedDate.value
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
})

// ── Filter options ──────────────────────────────────────────────────────

const patientOptions = computed(() => {
  const seen = new Set<string>()
  const opts = [{ label: '所有對象', value: '' }]
  for (const ev of events.value) {
    if (!seen.has(ev.patientId)) {
      seen.add(ev.patientId)
      opts.push({ label: ev.patientName, value: ev.patientId })
    }
  }
  return opts
})

const medOptions = computed(() => {
  const seen = new Set<string>()
  const opts = [{ label: '所有藥物', value: '' }]
  for (const ev of events.value) {
    if (!seen.has(ev.medicationId)) {
      seen.add(ev.medicationId)
      opts.push({ label: ev.medicationName, value: ev.medicationId })
    }
  }
  return opts
})

const statusOptions = [
  { label: '所有狀態', value: '' },
  { label: '待服用',   value: 'pending' },
  { label: '已服用',   value: 'taken' },
  { label: '已逾時',   value: 'overdue' },
]

const hasFilters = computed(() =>
  !!(filterPatient.value || filterMed.value || filterStatus.value)
)

const resetFilters = () => {
  filterPatient.value = ''
  filterMed.value     = ''
  filterStatus.value  = ''
}

// ── Filtered events ─────────────────────────────────────────────────────

const filteredEvents = computed(() => {
  const ds = localDateStr(selectedDate.value)
  return events.value
    .filter(e => e.date === ds)
    .filter(e => !filterPatient.value || e.patientId    === filterPatient.value)
    .filter(e => !filterMed.value     || e.medicationId === filterMed.value)
    .filter(e => !filterStatus.value  || e.status       === filterStatus.value)
    .sort((a, b) => a.time.localeCompare(b.time))
})

// ── Helpers ─────────────────────────────────────────────────────────────

const getPeriod = (time: string) =>
  parseInt(time.split(':')[0], 10) < 12 ? '上午' : '下午'

// ── Actions ─────────────────────────────────────────────────────────────

const handleConfirm = async (id: string) => {
  const ev = events.value.find(e => e.id === id)
  if (!ev) return
  const now = new Date()
  try {
    const res = await request<{ id: string }>('/histories/quick-check', {
      method: 'POST',
      body: { schedule_id: id, intake_at: now.toISOString() },
    })
    if (!res.success || !res.data) {
      toast.add({ title: '確認失敗', description: res.error?.message, color: 'red' })
      return
    }
    ev.status    = 'taken'
    ev.historyId = res.data.id
    ev.takenAt   = hhmm(now.toISOString())
    toast.add({ title: '已確認服用', color: 'green' })
  } catch (err) {
    toast.add({ title: '確認失敗', description: extractApiError(err), color: 'red' })
  }
}

const handleLateConfirm = async (id: string) => {
  const ev = events.value.find(e => e.id === id)
  if (!ev) return
  // If history exists, open edit page so user can set the correct intake time
  if (ev.historyId) {
    await router.push(ROUTE.history.edit(ev.historyId))
    return
  }
  // No history yet: create one, then navigate to edit for time correction
  try {
    const res = await request<{ id: string }>('/histories/quick-check', {
      method: 'POST',
      body: { schedule_id: id, intake_at: new Date().toISOString() },
    })
    if (res.success && res.data) {
      await router.push(ROUTE.history.edit(res.data.id))
    } else {
      toast.add({ title: '操作失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err) {
    toast.add({ title: '操作失敗', description: extractApiError(err), color: 'red' })
  }
}
</script>
