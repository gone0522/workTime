/**
 * WorkTime System — Utility: Calculations
 * All business logic formulas consolidated here for testability.
 */

const Calculations = (() => {

  /**
   * Calculate billing fee for a time entry.
   * 公費 = billing_rate × hours × r_rate
   */
  function billingFee(billingRatePerHour, hours, rRate) {
    return billingRatePerHour * hours * rRate;
  }

  /**
   * Calculate U-Rate (utilization rate) for a member in a given month.
   * U-rate = totalBillableHours / (workDayHours - leaveHours)
   */
  function uRate(totalBillableHours, workDayHours, leaveHours) {
    const available = workDayHours - leaveHours;
    if (available <= 0) return 0;
    return totalBillableHours / available;
  }

  /**
   * Sum signed revenue by source category from engagements.
   * Returns { fyCarryover, fyNew, fyOpportunity, total }
   */
  function revenueBySource(engagements, statusFilter = 'Open') {
    let fyCarryover = 0;
    let fyNew = 0;
    let fyOpportunity = 0;

    engagements.forEach(e => {
      if (statusFilter && e.status !== statusFilter) return;
      fyCarryover += Number(e.fyCarryover) || 0;
      fyNew += Number(e.fyNew) || 0;
      fyOpportunity += Number(e.fyOpportunity) || 0;
    });

    return {
      fyCarryover,
      fyNew,
      fyOpportunity,
      total: fyCarryover + fyNew + fyOpportunity,
    };
  }

  /**
   * Calculate FY allocation: current year usable + reserved for next year.
   * Verifies: fyUsableCurrent + fyReservedNext = total signed
   */
  function fyAllocation(engagements) {
    let usableCurrent = 0;
    let reservedNext = 0;

    engagements.forEach(e => {
      usableCurrent += Number(e.fyUsableCurrent) || 0;
      reservedNext += Number(e.fyReservedNext) || 0;
    });

    const revenue = revenueBySource(engagements);
    const isBalanced = Math.abs((usableCurrent + reservedNext) - revenue.total) < 1;

    return {
      usableCurrent,
      reservedNext,
      total: revenue.total,
      isBalanced,
    };
  }

  /**
   * Calculate cumulative values from a monthly map.
   * monthlyMap: { 7: 3200000, 8: 3200000, ... }
   * Returns: { 7: 3200000, 8: 6400000, ... }
   */
  function cumulativeMonthly(monthlyMap) {
    const months = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
    const result = {};
    let running = 0;

    months.forEach(m => {
      running += Number(monthlyMap[m]) || 0;
      result[m] = running;
    });

    return result;
  }

  /**
   * Calculate average monthly billing for a project based on its duration.
   * totalAmount / numberOfMonths
   */
  function averageMonthlyBilling(totalAmount, startDate, endDate) {
    if (!startDate || !endDate || !totalAmount) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
    if (months <= 0) return 0;
    return totalAmount / months;
  }

  /**
   * Get the project months that fall within the current FY.
   * Returns an array of month numbers (1-12).
   */
  function projectMonthsInFY(startDate, endDate, fyStartYear) {
    // FY starts July of fyStartYear - 1, ends June of fyStartYear
    // e.g., FY26 = 2025-07-01 to 2026-06-30
    const fyStart = new Date(fyStartYear - 1, 6, 1); // July 1 of previous year
    const fyEnd = new Date(fyStartYear, 5, 30);       // June 30

    const projStart = new Date(startDate);
    const projEnd = new Date(endDate);

    const effectiveStart = projStart > fyStart ? projStart : fyStart;
    const effectiveEnd = projEnd < fyEnd ? projEnd : fyEnd;

    const months = [];
    const cursor = new Date(effectiveStart.getFullYear(), effectiveStart.getMonth(), 1);
    while (cursor <= effectiveEnd) {
      months.push(cursor.getMonth() + 1);
      cursor.setMonth(cursor.getMonth() + 1);
    }

    return months;
  }

  /**
   * Sum time entries for a member-month and compute billing fee.
   */
  function memberMonthlyBilling(timeEntries, billingRate, rRate) {
    const totalHours = timeEntries.reduce((sum, te) => sum + (Number(te.hours) || 0), 0);
    return {
      totalHours,
      fee: billingFee(billingRate, totalHours, rRate),
    };
  }

  /**
   * Calculate engagement-level monthly actual from time entries.
   * Groups by member, calculates fee per member, sums up.
   */
  function engagementMonthlyActual(timeEntries, billingRatesMap, rRate) {
    let totalFee = 0;
    let totalHours = 0;

    timeEntries.forEach(te => {
      const rate = billingRatesMap[te.memberId] || 0;
      totalHours += Number(te.hours) || 0;
      totalFee += billingFee(rate, Number(te.hours) || 0, rRate);
    });

    return { totalHours, totalFee };
  }

  return {
    billingFee,
    uRate,
    revenueBySource,
    fyAllocation,
    cumulativeMonthly,
    averageMonthlyBilling,
    projectMonthsInFY,
    memberMonthlyBilling,
    engagementMonthlyActual,
  };
})();
