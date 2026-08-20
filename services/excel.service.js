/**
 * @file excel.service.js
 * @description ExcelJS spreadsheet generation service for modular reports.
 */

const ExcelJS = require('exceljs');
const logger = require('../utils/logger');

/**
 * Generate an Excel workbook buffer from dataset configuration.
 * @param {object} params
 * @param {string} params.sheetName - Sheet tab name.
 * @param {Array<{header: string, key: string, width: number}>} params.columns - Headers mapping config.
 * @param {Array<object>} params.rows - Collection of record data matching keys.
 * @returns {Promise<Buffer>} ArrayBuffer representing compiled workbook.
 */
const generateWorkbook = async ({ sheetName = 'Sheet1', columns = [], rows = [] }) => {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'OpsPilot Command Center';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(sheetName, {
      views: [{ showGridLines: true }],
    });

    // Add columns
    sheet.columns = columns;

    // Styling headers
    const headerRow = sheet.getRow(1);
    headerRow.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' }, // Premium Indigo Theme
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 25;

    // Add rows
    sheet.addRows(rows);

    // Apply basic cell formatting
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip headers

      row.height = 20;
      row.eachCell((cell) => {
        cell.font = { name: 'Segoe UI', size: 10 };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        };
      });
    });

    // Auto-fit column widths slightly
    sheet.columns.forEach((column) => {
      let maxLen = 0;
      column.eachCell({ includeEmpty: true }, (cell) => {
        const val = cell.value ? String(cell.value) : '';
        if (val.length > maxLen) {
          maxLen = val.length;
        }
      });
      column.width = Math.max(column.width || 10, maxLen + 3);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  } catch (error) {
    logger.error(`Excel workbook generation failed: ${error.message}`);
    throw new Error('Excel workbook generation failed');
  }
};

module.exports = {
  generateWorkbook,
};
