import { getFormMeta } from './mockMedications'
export { getFormMeta }
export type { Patient, Medication } from './mockMedications'

export type HistoryStatus = 'taken' | 'overdue' | 'pending'

export interface HistoryRecord {
  id: string
  patientId: string
  patientName: string
  medicationId: string
  medicationName: string
  medicationSubname: string
  medicationForm: string
  scheduledAt: string   // "YYYY-MM-DDTHH:MM"
  takenAt: string | null
  dosage: number
  dosageUnit: string
  status: HistoryStatus
  notes?: string
}

export const STATUS_LABEL: Record<HistoryStatus, string> = {
  taken:   '已服用',
  overdue: '已逾時',
  pending: '待確認',
}

export const STATUS_BADGE_CLASS: Record<HistoryStatus, string> = {
  taken:   'bg-status-taken-bg text-status-taken',
  overdue: 'bg-status-overdue-bg text-status-overdue',
  pending: 'bg-status-pending-bg text-status-pending',
}

export const STATUS_BAR_CLASS: Record<HistoryStatus, string> = {
  taken:   'bg-status-taken',
  overdue: 'bg-status-overdue',
  pending: 'bg-status-pending',
}

const parseTimePart = (timePart: string): { hm: string; period: string } => {
  const [hStr = '0', mStr = '00'] = timePart.split(':')
  const h = parseInt(hStr, 10)
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
  return {
    hm:     `${h12}:${mStr.slice(0, 2).padStart(2, '0')}`,
    period: h < 12 ? 'AM' : 'PM',
  }
}

export const getDisplayTime = (h: HistoryRecord): { hm: string; period: string } => {
  if (h.status === 'overdue') return { hm: '--:--', period: '' }
  const dtStr = h.status === 'taken' && h.takenAt ? h.takenAt : h.scheduledAt
  return parseTimePart(dtStr.split('T')[1] ?? '00:00')
}

export const formatTimeFull = (dtStr: string): string => {
  const { hm, period } = parseTimePart(dtStr.split('T')[1] ?? '')
  return period ? `${hm} ${period}` : hm
}

// Mock data — 實際來源為 GET /histories (schedule-matches with result)
// 使用 2023-10-24 作為展示日期；預設篩選為今日 → 顯示空白狀態
export const MOCK_HISTORIES: HistoryRecord[] = [
  {
    id: 'h1', patientId: 'p1', patientName: '王曉明',
    medicationId: 'm1', medicationName: '阿斯匹靈', medicationSubname: 'Aspirin', medicationForm: '錠劑',
    scheduledAt: '2023-10-24T08:00', takenAt: '2023-10-24T08:05',
    dosage: 1, dosageUnit: '顆', status: 'taken', notes: '隨餐服用，感覺良好。',
  },
  {
    id: 'h2', patientId: 'p2', patientName: '王奶奶',
    medicationId: 'm2', medicationName: '阿莫西林', medicationSubname: 'Amoxicillin', medicationForm: '膠囊',
    scheduledAt: '2023-10-24T12:30', takenAt: '2023-10-24T12:35',
    dosage: 1, dosageUnit: '顆', status: 'taken',
  },
  {
    id: 'h3', patientId: 'p1', patientName: '王曉明',
    medicationId: 'm1', medicationName: '阿斯匹靈', medicationSubname: 'Aspirin', medicationForm: '錠劑',
    scheduledAt: '2023-10-24T20:00', takenAt: null,
    dosage: 1, dosageUnit: '顆', status: 'overdue',
  },
  {
    id: 'h4', patientId: 'p1', patientName: '王曉明',
    medicationId: 'm3', medicationName: '止咳糖漿', medicationSubname: 'Cough Syrup', medicationForm: '液劑',
    scheduledAt: '2023-10-24T18:00', takenAt: null,
    dosage: 5, dosageUnit: 'ml', status: 'pending',
  },
  {
    id: 'h5', patientId: 'p2', patientName: '王奶奶',
    medicationId: 'm4', medicationName: '維生素 D3', medicationSubname: 'Vitamin D3', medicationForm: '膠囊',
    scheduledAt: '2023-10-24T08:00', takenAt: '2023-10-24T08:02',
    dosage: 1, dosageUnit: '顆', status: 'taken',
  },
  {
    id: 'h6', patientId: 'p1', patientName: '王曉明',
    medicationId: 'm3', medicationName: '止咳糖漿', medicationSubname: 'Cough Syrup', medicationForm: '液劑',
    scheduledAt: '2023-10-25T09:00', takenAt: '2023-10-25T09:10',
    dosage: 5, dosageUnit: 'ml', status: 'taken',
  },
]
