/**
 * @file pdf.service.js
 * @description PDFKit document compilation service.
 */

const PDFDocument = require('pdfkit');
const logger = require('../utils/logger');

/**
 * Compile a standard invoice or report PDF.
 * @param {object} params
 * @param {string} params.title - Document title banner.
 * @param {object} params.metadata - Key-value pair configuration for sidebar meta.
 * @param {Array<Array<string>>} params.tableHeaders - Headers for data table.
 * @param {Array<Array<string>>} params.tableRows - Grid values for data table.
 * @returns {Promise<Buffer>} The generated PDF as a buffer.
 */
const generatePDF = async ({ title, metadata = {}, tableHeaders = [], tableRows = [] }) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // ── Header Banner ────────────────────────────────────────────────────
      doc.fillColor('#4F46E5')
         .rect(0, 0, 595.28, 120) // Full width of A4 is 595.28 pt
         .fill();

      doc.fillColor('#FFFFFF')
         .fontSize(24)
         .font('Helvetica-Bold')
         .text('OpsPilot Command Center', 50, 40);

      doc.fontSize(12)
         .font('Helvetica')
         .text(title, 50, 75);

      // ── Metadata Panel ───────────────────────────────────────────────────
      let y = 150;
      doc.fillColor('#1F2937');
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .text('Document Metadata', 50, y);
      y += 20;

      doc.fontSize(10).font('Helvetica');
      Object.entries(metadata).forEach(([key, val]) => {
        doc.fillColor('#4B5563').text(`${key}:`, 50, y);
        doc.fillColor('#1F2937').text(String(val), 150, y);
        y += 15;
      });

      // ── Grid / Table Drawing ─────────────────────────────────────────────
      y += 25;
      if (tableHeaders.length > 0) {
        doc.fillColor('#1F2937')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text('Records Table', 50, y);
        y += 25;

        // Headers
        doc.fontSize(10).font('Helvetica-Bold');
        const colWidth = 495 / tableHeaders.length; // Max printable width is 495
        tableHeaders.forEach((header, index) => {
          doc.text(header, 50 + index * colWidth, y, { width: colWidth, align: 'left' });
        });

        doc.moveTo(50, y + 15)
           .lineTo(545, y + 15)
           .strokeColor('#E5E7EB')
           .lineWidth(1)
           .stroke();
        y += 25;

        // Rows
        doc.font('Helvetica');
        tableRows.forEach((row) => {
          row.forEach((cell, index) => {
            doc.text(String(cell), 50 + index * colWidth, y, { width: colWidth, align: 'left' });
          });
          y += 20;

          // Page wrap check
          if (y > 750) {
            doc.addPage();
            y = 50;
          }
        });
      }

      // Footer
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.fillColor('#9CA3AF')
           .fontSize(8)
           .text(`Page ${i + 1} of ${pages.count}`, 50, 800, { align: 'center' });
      }

      doc.end();
    } catch (error) {
      logger.error(`PDF generation failed: ${error.message}`);
      reject(error);
    }
  });
};

module.exports = {
  generatePDF,
};
