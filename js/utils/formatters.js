/**
 * WorkTime System — Utility: Formatters
 */

const Formatters = (() => {
  /**
   * Format a number as currency with commas. e.g., 12500000 → "12,500,000"
   */
  function money(value, showSign = false) {
    if (value === null || value === undefined || value === '') return '-';
    const num = Number(value);
    if (isNaN(num)) return '-';
    const formatted = Math.abs(num).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    if (showSign && num > 0) return '+' + formatted;
    if (num < 0) return '-' + formatted;
    return formatted;
  }

  /**
   * Format as currency with NTD prefix
   */
  function ntd(value) {
    if (value === null || value === undefined || value === '') return '-';
    return 'NT$ ' + money(value);
  }

  /**
   * Format percentage. e.g., 0.42 → "42%"
   */
  function percent(value, decimals = 0) {
    if (value === null || value === undefined || value === '') return '-';
    const num = Number(value);
    if (isNaN(num)) return '-';
    return (num * 100).toFixed(decimals) + '%';
  }

  /**
   * Format date string to localized display. e.g., "2025-02-01" → "2025/02/01"
   */
  function date(value) {
    if (!value) return '-';
    const d = new Date(value);
    if (isNaN(d.getTime())) return value;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}/${m}/${day}`;
  }

  /**
   * Short month names for the FY months (7,8,9,10,11,12,1,2,3,4,5,6)
   */
  function monthName(month) {
    const names = {
      1: '1月', 2: '2月', 3: '3月', 4: '4月', 5: '5月', 6: '6月',
      7: '7月', 8: '8月', 9: '9月', 10: '10月', 11: '11月', 12: '12月',
    };
    return names[month] || '';
  }

  /**
   * Get the ordered list of months in an FY (July to June)
   */
  function fyMonths() {
    return [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
  }

  /**
   * Truncate text to maxLen chars
   */
  function truncate(text, maxLen = 20) {
    if (!text) return '';
    return text.length > maxLen ? text.slice(0, maxLen) + '…' : text;
  }

  /**
   * Parse a money string back to number. e.g., "12,500,000" → 12500000
   */
  function parseMoney(str) {
    if (!str) return 0;
    return Number(String(str).replace(/[,\s$NT]/g, '')) || 0;
  }

  return {
    money,
    ntd,
    percent,
    date,
    monthName,
    fyMonths,
    truncate,
    parseMoney,
  };
})();
