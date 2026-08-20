/**
 * @file dateHelper.js
 * @description Date formatting and calculation utilities.
 */

/**
 * Format a date to a readable string.
 * @param {Date|string} date - Date to format.
 * @param {string} [format='YYYY-MM-DD'] - Output format.
 * @returns {string} Formatted date string.
 */
const formatDate = (date, format = 'YYYY-MM-DD') => {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d)) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day);
};

/**
 * Format a date with time.
 * @param {Date|string} date - Date to format.
 * @returns {string} Formatted datetime string.
 */
const formatDateTime = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const dateStr = formatDate(d);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${dateStr} ${hours}:${minutes}`;
};

/**
 * Get the start and end of a month.
 * @param {number} year - Year.
 * @param {number} month - Month (1–12).
 * @returns {{ start: Date, end: Date }}
 */
const getMonthRange = (year, month) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);
  return { start, end };
};

/**
 * Calculate the number of business days between two dates.
 * @param {Date} startDate - Start date.
 * @param {Date} endDate - End date.
 * @param {string[]} [holidays=[]] - Array of holiday date strings (YYYY-MM-DD).
 * @returns {number} Number of working days.
 */
const countWorkingDays = (startDate, endDate, holidays = []) => {
  let count = 0;
  const current = new Date(startDate);
  const end = new Date(endDate);

  while (current <= end) {
    const day = current.getDay();
    const dateStr = formatDate(current);
    const isWeekend = day === 0 || day === 6;
    const isHoliday = holidays.includes(dateStr);
    if (!isWeekend && !isHoliday) count++;
    current.setDate(current.getDate() + 1);
  }
  return count;
};

/**
 * Get a human-readable relative time string.
 * @param {Date|string} date - The reference date.
 * @returns {string} E.g. "2 hours ago", "in 3 days".
 */
const timeAgo = (date) => {
  const now = Date.now();
  const then = new Date(date).getTime();
  const diff = now - then;
  const seconds = Math.abs(Math.floor(diff / 1000));
  const isFuture = diff < 0;
  const prefix = isFuture ? 'in ' : '';
  const suffix = isFuture ? '' : ' ago';

  if (seconds < 60) return `${prefix}${seconds}s${suffix}`;
  if (seconds < 3600) return `${prefix}${Math.floor(seconds / 60)}m${suffix}`;
  if (seconds < 86400) return `${prefix}${Math.floor(seconds / 3600)}h${suffix}`;
  if (seconds < 2592000) return `${prefix}${Math.floor(seconds / 86400)}d${suffix}`;
  if (seconds < 31536000) return `${prefix}${Math.floor(seconds / 2592000)} months${suffix}`;
  return `${prefix}${Math.floor(seconds / 31536000)}y${suffix}`;
};

/**
 * Check if a date is overdue (in the past).
 * @param {Date|string} date - The deadline date.
 * @returns {boolean}
 */
const isOverdue = (date) => {
  return new Date(date) < new Date();
};

/**
 * Get the current financial year start and end based on company settings.
 * @param {string} fiscalYearStart - Month name (e.g. 'april').
 * @returns {{ start: Date, end: Date }}
 */
const getFiscalYear = (fiscalYearStart = 'january') => {
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const startMonthIndex = months.indexOf(fiscalYearStart.toLowerCase());
  const now = new Date();
  let startYear = now.getFullYear();
  if (now.getMonth() < startMonthIndex) startYear -= 1;
  const start = new Date(startYear, startMonthIndex, 1);
  const end = new Date(startYear + 1, startMonthIndex, 0, 23, 59, 59);
  return { start, end };
};

module.exports = { formatDate, formatDateTime, getMonthRange, countWorkingDays, timeAgo, isOverdue, getFiscalYear };
