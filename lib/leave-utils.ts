import { differenceInCalendarDays, getQuarter, getYear, isWithinInterval, parseISO } from 'date-fns'

export interface Leave {
  id: string
  startDate: Date | string
  endDate: Date | string
  status: string
}

export function calculateLeaveDays(startDate: Date | string, endDate: Date | string): number {
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate
  return differenceInCalendarDays(end, start) + 1 // +1 to include both start and end dates
}

export function getQuarterFromDate(date: Date | string): number {
  const d = typeof date === 'string' ? parseISO(date) : date
  return getQuarter(d)
}

export function isInQ4(date: Date | string): boolean {
  return getQuarterFromDate(date) === 4
}

export function isLeaveInQ4(startDate: Date | string, endDate: Date | string): boolean {
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate
  
  // Check if any part of the leave falls in Q4
  return isInQ4(start) || isInQ4(end)
}

export function calculateQuarterlyDays(
  leaves: Leave[],
  quarter: number,
  year: number,
  excludeLeaveId?: string
): number {
  const approvedLeaves = leaves.filter(
    (leave) => leave.status === 'approved' && leave.id !== excludeLeaveId
  )

  let totalDays = 0

  for (const leave of approvedLeaves) {
    const startDate = typeof leave.startDate === 'string' ? parseISO(leave.startDate) : leave.startDate
    const endDate = typeof leave.endDate === 'string' ? parseISO(leave.endDate) : leave.endDate

    if (getYear(startDate) !== year && getYear(endDate) !== year) {
      continue
    }

    const leaveStartQuarter = getQuarterFromDate(startDate)
    const leaveEndQuarter = getQuarterFromDate(endDate)

    if (leaveStartQuarter === quarter || leaveEndQuarter === quarter) {
      // If leave spans multiple quarters, only count days in the target quarter
      const quarterStart = new Date(year, (quarter - 1) * 3, 1)
      const quarterEnd = new Date(year, quarter * 3, 0, 23, 59, 59)

      const overlapStart = startDate < quarterStart ? quarterStart : startDate
      const overlapEnd = endDate > quarterEnd ? quarterEnd : endDate

      if (overlapStart <= overlapEnd) {
        totalDays += calculateLeaveDays(overlapStart, overlapEnd)
      }
    }
  }

  return totalDays
}

export function calculateYearlyDays(
  leaves: Leave[],
  year: number,
  excludeLeaveId?: string
): number {
  const approvedLeaves = leaves.filter(
    (leave) => leave.status === 'approved' && leave.id !== excludeLeaveId
  )

  let totalDays = 0

  for (const leave of approvedLeaves) {
    const startDate = typeof leave.startDate === 'string' ? parseISO(leave.startDate) : leave.startDate
    const endDate = typeof leave.endDate === 'string' ? parseISO(leave.endDate) : leave.endDate

    const leaveStartYear = getYear(startDate)
    const leaveEndYear = getYear(endDate)

    if (leaveStartYear === year || leaveEndYear === year) {
      const yearStart = new Date(year, 0, 1)
      const yearEnd = new Date(year, 11, 31, 23, 59, 59)

      const overlapStart = startDate < yearStart ? yearStart : startDate
      const overlapEnd = endDate > yearEnd ? yearEnd : endDate

      if (overlapStart <= overlapEnd) {
        totalDays += calculateLeaveDays(overlapStart, overlapEnd)
      }
    }
  }

  return totalDays
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
}

export function validateLeave(
  startDate: Date | string,
  endDate: Date | string,
  userLeaves: Leave[],
  leaveId?: string
): ValidationResult {
  const errors: string[] = []
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate

  // Check if Q4
  if (isLeaveInQ4(start, end)) {
    errors.push('Leave cannot be taken in Q4 (October-December)')
  }

  // Calculate days for this leave
  const leaveDays = calculateLeaveDays(start, end)
  const year = getYear(start)
  const startQuarter = getQuarterFromDate(start)
  const endQuarter = getQuarterFromDate(end)

  // Check quarterly limit
  const quarterToCheck = startQuarter
  const currentQuarterDays = calculateQuarterlyDays(userLeaves, quarterToCheck, year, leaveId)
  
  if (currentQuarterDays + leaveDays > 7) {
    errors.push(`Quarterly limit exceeded. You have ${currentQuarterDays} days in Q${quarterToCheck} and can only take ${7 - currentQuarterDays} more days`)
  }

  // If leave spans multiple quarters, check the end quarter too
  if (startQuarter !== endQuarter) {
    const endQuarterDays = calculateQuarterlyDays(userLeaves, endQuarter, year, leaveId)
    const daysInEndQuarter = calculateLeaveDays(
      new Date(year, (endQuarter - 1) * 3, 1),
      end
    )
    if (endQuarterDays + daysInEndQuarter > 7) {
      errors.push(`Quarterly limit exceeded in Q${endQuarter}. You have ${endQuarterDays} days and can only take ${7 - endQuarterDays} more days`)
    }
  }

  // Check yearly limit
  const currentYearDays = calculateYearlyDays(userLeaves, year, leaveId)
  if (currentYearDays + leaveDays > 20) {
    errors.push(`Annual limit exceeded. You have used ${currentYearDays} days and can only take ${20 - currentYearDays} more days in ${year}`)
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
