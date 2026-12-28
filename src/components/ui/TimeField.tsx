import { useEffect, useRef, useState } from 'react'

interface TimeFieldProps {
  id: string
  value: string // formato 24h "HH:MM"
  onChange: (value24h: string) => void
  onBlur?: () => void
}

function parse24h(value: string): { hour12: string; minute: string; period: 'AM' | 'PM' } {
  const [hStr, mStr] = (value || '08:00').split(':')
  const h = Math.min(23, Math.max(0, Number(hStr) || 0))
  const m = Math.min(59, Math.max(0, Number(mStr) || 0))
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM'
  const hour12Num = h % 12 === 0 ? 12 : h % 12
  return {
    hour12: String(hour12Num).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    period,
  }
}

function to24h(hour12Str: string, minuteStr: string, period: 'AM' | 'PM'): string {
  const rawHour = Number(hour12Str)
  const clampedHour12 = Number.isNaN(rawHour) ? 12 : Math.min(12, Math.max(1, rawHour))
  const rawMin = Number(minuteStr)
  const clampedMin = Number.isNaN(rawMin) ? 0 : Math.min(59, Math.max(0, rawMin))

  let hour24 = clampedHour12 % 12
  if (period === 'PM') hour24 += 12

  return `${String(hour24).padStart(2, '0')}:${String(clampedMin).padStart(2, '0')}`
}

export function TimeField({ id, value, onChange, onBlur }: TimeFieldProps) {
  const parsed = parse24h(value)
  const [hourText, setHourText] = useState(parsed.hour12)
  const [minuteText, setMinuteText] = useState(parsed.minute)
  const [period, setPeriod] = useState<'AM' | 'PM'>(parsed.period)

  const minuteRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const next = parse24h(value)
    setHourText(next.hour12)
    setMinuteText(next.minute)
    setPeriod(next.period)
  }, [value])

  const commit = (h: string, m: string, p: 'AM' | 'PM') => {
    onChange(to24h(h, m, p))
  }

  const handleHourChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2)
    setHourText(digits)
    if (digits.length === 2) {
      const num = Math.min(12, Math.max(1, Number(digits)))
      const padded = String(num).padStart(2, '0')
      setHourText(padded)
      commit(padded, minuteText, period)
      minuteRef.current?.focus()
      minuteRef.current?.select()
    } else if (digits.length === 1 && Number(digits) >= 2) {
      commit(digits, minuteText, period)
    }
  }

  const handleHourBlur = () => {
    const num = Math.min(12, Math.max(1, Number(hourText) || 8))
    const padded = String(num).padStart(2, '0')
    setHourText(padded)
    commit(padded, minuteText, period)
    onBlur?.()
  }

  const handleMinuteChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2)
    setMinuteText(digits)
    if (digits.length === 2) {
      const num = Math.min(59, Math.max(0, Number(digits)))
      const padded = String(num).padStart(2, '0')
      setMinuteText(padded)
      commit(hourText, padded, period)
    }
  }

  const handleMinuteBlur = () => {
    const num = Math.min(59, Math.max(0, Number(minuteText) || 0))
    const padded = String(num).padStart(2, '0')
    setMinuteText(padded)
    commit(hourText, padded, period)
    onBlur?.()
  }

  const handlePeriodToggle = (nextPeriod: 'AM' | 'PM') => {
    setPeriod(nextPeriod)
    commit(hourText, minuteText, nextPeriod)
  }

  return (
    <div className="flex items-center justify-between gap-1 rounded-xl border border-[#E5E7EB] bg-white px-2 py-1.5 focus-within:border-[#3D7B80] focus-within:ring-2 focus-within:ring-[#3D7B80]/20">
      <div className="flex items-center">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={hourText}
          onChange={(e) => handleHourChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={handleHourBlur}
          aria-label="Hora"
          className="w-7 bg-transparent text-center text-sm font-medium text-gray-900 focus:outline-none"
        />
        <span className="select-none text-sm font-semibold text-gray-400">:</span>
        <input
          ref={minuteRef}
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={minuteText}
          onChange={(e) => handleMinuteChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={handleMinuteBlur}
          aria-label="Minutos"
          className="w-7 bg-transparent text-center text-sm font-medium text-gray-900 focus:outline-none"
        />
      </div>

      <div className="flex rounded-lg bg-[#F4F6F8] p-0.5 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => handlePeriodToggle('AM')}
          className={`rounded-md px-1.5 py-1 transition ${
            period === 'AM'
              ? 'bg-[#3D7B80] text-white shadow-xs'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          AM
        </button>
        <button
          type="button"
          onClick={() => handlePeriodToggle('PM')}
          className={`rounded-md px-1.5 py-1 transition ${
            period === 'PM'
              ? 'bg-[#3D7B80] text-white shadow-xs'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          PM
        </button>
      </div>
    </div>
  )
}
