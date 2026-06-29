import { MOCK_PATIENTS, MOCK_MEDICATIONS, getFormMeta } from './mockMedications'
export { MOCK_PATIENTS, MOCK_MEDICATIONS, getFormMeta }
export type { Patient, Medication } from './mockMedications'

export type WeekDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface Schedule {
  id: string
  patientId: string
  patientName: string
  medicationId: string
  medicationName: string
  medicationSubname: string
  medicationForm: string
  startDate: string
  timeSlots: string[]
  dosage: number
  dosageUnit: string
  scheduleType: 'once' | 'repeat'
  repeatFrequency?: 'daily' | 'weekly'
  repeatInterval?: number
  repeatDays?: WeekDay[]
  endCondition?: 'never' | 'date' | 'count'
  endDate?: string
  endCount?: number
}

export const DOSAGE_UNITS = [
  { label: '顆 (tablet)',    value: 'tablet' },
  { label: 'mg',             value: 'mg' },
  { label: 'ml',             value: 'ml' },
  { label: 'mcg',            value: 'mcg' },
  { label: 'g',              value: 'g' },
  { label: 'IU',             value: 'iu' },
  { label: '貼片 (patch)',   value: 'patch' },
  { label: '滴 (drop)',      value: 'drop' },
  { label: '噴 (spray)',     value: 'spray' },
  { label: '膠囊 (capsule)', value: 'capsule' },
  { label: '其他 (other)',   value: 'other' },
]

export const WEEKDAY_TO_INT: Record<WeekDay, number> = {
  mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6,
}

export const INT_TO_WEEKDAY: Record<number, WeekDay> = {
  0: 'mon', 1: 'tue', 2: 'wed', 3: 'thu', 4: 'fri', 5: 'sat', 6: 'sun',
}

export const WEEK_DAYS: { value: WeekDay; label: string }[] = [
  { value: 'mon', label: '一' },
  { value: 'tue', label: '二' },
  { value: 'wed', label: '三' },
  { value: 'thu', label: '四' },
  { value: 'fri', label: '五' },
  { value: 'sat', label: '六' },
  { value: 'sun', label: '日' },
]

// Mock data: 實際來源為 GET /schedules
export const MOCK_SCHEDULES: Schedule[] = [
  {
    id: 's1',
    patientId: 'p1', patientName: '王曉明',
    medicationId: 'm1', medicationName: '阿斯匹靈', medicationSubname: 'Aspirin', medicationForm: '錠劑',
    startDate: '2023-11-15', timeSlots: ['08:00', '20:00'], dosage: 1, dosageUnit: '顆',
    scheduleType: 'repeat', repeatFrequency: 'daily', repeatInterval: 1, endCondition: 'never',
  },
  {
    id: 's2',
    patientId: 'p2', patientName: '王奶奶',
    medicationId: 'm2', medicationName: '阿莫西林', medicationSubname: 'Amoxicillin', medicationForm: '膠囊',
    startDate: '2023-12-01', timeSlots: ['12:30'], dosage: 1, dosageUnit: '顆',
    scheduleType: 'repeat', repeatFrequency: 'weekly', repeatInterval: 1,
    repeatDays: ['mon', 'wed', 'fri'], endCondition: 'date', endDate: '2025-12-31',
  },
  {
    id: 's3',
    patientId: 'p1', patientName: '王曉明',
    medicationId: 'm3', medicationName: '止咳糖漿', medicationSubname: 'Cough Syrup', medicationForm: '液劑',
    startDate: '2024-01-10', timeSlots: ['09:00', '14:00', '21:00'], dosage: 5, dosageUnit: 'ml',
    scheduleType: 'repeat', repeatFrequency: 'daily', repeatInterval: 1, endCondition: 'date', endDate: '2024-05-20',
  },
  {
    id: 's4',
    patientId: 'p2', patientName: '王奶奶',
    medicationId: 'm4', medicationName: '維生素 D3', medicationSubname: 'Vitamin D3', medicationForm: '膠囊',
    startDate: '2024-02-01', timeSlots: ['08:00'], dosage: 1, dosageUnit: '顆',
    scheduleType: 'once',
  },
  {
    id: 's5',
    patientId: 'p1', patientName: '王曉明',
    medicationId: 'm1', medicationName: '阿斯匹靈', medicationSubname: 'Aspirin', medicationForm: '錠劑',
    startDate: '2024-03-15', timeSlots: ['07:00'], dosage: 100, dosageUnit: 'mg',
    scheduleType: 'repeat', repeatFrequency: 'weekly', repeatInterval: 2,
    repeatDays: ['mon', 'thu'], endCondition: 'count', endCount: 12,
  },
]

export const formatTime = (t: string): string => {
  const [hStr, mStr] = t.split(':')
  const h = parseInt(hStr, 10)
  const m = mStr ?? '00'
  const period = h < 12 ? 'AM' : 'PM'
  const h12   = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${h12}:${m} ${period}`
}

export const formatRepeatRule = (s: Schedule): string => {
  if (s.scheduleType === 'once') return '單次'
  if (!s.repeatFrequency) return '重複'
  if (s.repeatFrequency === 'daily') {
    const n = s.repeatInterval ?? 1
    return n === 1 ? '每日' : `每 ${n} 日`
  }
  const days = (s.repeatDays ?? [])
    .sort((a, b) => WEEK_DAYS.findIndex(w => w.value === a) - WEEK_DAYS.findIndex(w => w.value === b))
    .map(d => WEEK_DAYS.find(w => w.value === d)?.label ?? '')
    .join('、')
  const n = s.repeatInterval ?? 1
  const prefix = n === 1 ? '每週' : `每 ${n} 週`
  return days ? `${prefix} ${days}` : prefix
}

export const formatEndCondition = (s: Schedule): string => {
  if (s.scheduleType === 'once') return '—'
  if (!s.endCondition || s.endCondition === 'never') return '永不結束'
  if (s.endCondition === 'date') return `至 ${s.endDate}`
  if (s.endCondition === 'count') return `${s.endCount} 次後結束`
  return '—'
}
