/**
 * @file report.controller.js
 * @description Generates business reports in PDF and Excel formats using native services.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendError } = require('../utils/apiResponse');
const { generatePDF } = require('../services/pdf.service');
const { generateWorkbook } = require('../services/excel.service');

// Models
const Employee = require('../models/Employee');
const Project  = require('../models/Project');
const Invoice  = require('../models/Invoice');
const Expense  = require('../models/Expense');

/**
 * Helper to stream buffers as downloadable attachments.
 */
function sendBuffer(res, buffer, filename, format) {
  if (format === 'excel') {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
  } else {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
  }
  res.send(buffer);
}

// ── Generate Monthly Business Overview Report ─────────────────────────────────
exports.generateMonthlyReport = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const format = req.query.format === 'excel' ? 'excel' : 'pdf';

  const [employeeCount, activeProjects, invoices, expenses] = await Promise.all([
    Employee.countDocuments({ company: cid, status: 'active' }),
    Project.countDocuments({ company: cid, status: { $in: ['active', 'in_progress'] } }),
    Invoice.find({ company: cid, status: 'paid' }).select('totalAmount paidDate'),
    Expense.find({ company: cid }).select('amount date category'),
  ]);

  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
  const totalExpense = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  const netProfit = totalRevenue - totalExpense;

  if (format === 'excel') {
    const columns = [
      { header: 'Metric', key: 'metric', width: 25 },
      { header: 'Value', key: 'value', width: 20 },
    ];
    const rows = [
      { metric: 'Active Employees', value: employeeCount },
      { metric: 'Active Projects', value: activeProjects },
      { metric: 'Total Revenue ($)', value: totalRevenue },
      { metric: 'Total Expenses ($)', value: totalExpense },
      { metric: 'Net Profit ($)', value: netProfit },
    ];
    const buffer = await generateWorkbook({ sheetName: 'Monthly Overview', columns, rows });
    return sendBuffer(res, buffer, 'monthly-overview', 'excel');
  }

  // PDF format
  const tableHeaders = ['Metric', 'Current Value'];
  const tableRows = [
    ['Active Team Members', String(employeeCount)],
    ['Active Projects', String(activeProjects)],
    ['Total Income (Revenue)', `$${totalRevenue.toLocaleString()}`],
    ['Total Spend (Expenses)', `$${totalExpense.toLocaleString()}`],
    ['Net Profit Margin', `$${netProfit.toLocaleString()}`],
  ];

  const buffer = await generatePDF({
    title: 'Monthly Operations Overview',
    metadata: {
      'Generated At': new Date().toLocaleDateString(),
      'Company Reference': String(cid),
      'System Operator': req.user?.fullName || 'Administrator'
    },
    tableHeaders,
    tableRows,
  });

  sendBuffer(res, buffer, 'monthly-overview', 'pdf');
});

// ── Generate Project Specific Report ──────────────────────────────────────────
exports.generateProjectReport = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const project = await Project.findOne({ _id: req.params.id, company: cid })
    .populate('manager', 'fullName')
    .populate('team', 'fullName');

  if (!project) return sendError(res, 404, 'Project not found');

  const format = req.query.format === 'excel' ? 'excel' : 'pdf';

  if (format === 'excel') {
    const columns = [
      { header: 'Project Attribute', key: 'key', width: 25 },
      { header: 'Details', key: 'value', width: 35 }
    ];
    const rows = [
      { key: 'Project Name', value: project.name },
      { key: 'Status', value: project.status },
      { key: 'Budget', value: `$${(project.budget || 0).toLocaleString()}` },
      { key: 'Progress', value: `${project.progress || 0}%` },
      { key: 'Manager', value: project.manager?.fullName || 'N/A' },
      { key: 'Team Count', value: project.team?.length || 0 }
    ];
    const buffer = await generateWorkbook({ sheetName: 'Project Detail', columns, rows });
    return sendBuffer(res, buffer, `project-report-${project.name.replace(/\s+/g, '-')}`, 'excel');
  }

  const tableHeaders = ['Team Member', 'Project Attribute', 'Metrics'];
  const tableRows = project.team.map((t, idx) => [
    t.fullName,
    idx === 0 ? 'Project Budget' : idx === 1 ? 'Project Progress' : 'Project Status',
    idx === 0 ? `$${(project.budget || 0).toLocaleString()}` : idx === 1 ? `${project.progress || 0}%` : project.status
  ]);

  if (tableRows.length === 0) {
    tableRows.push(['No assigned members', 'Project Progress', `${project.progress || 0}%`]);
  }

  const buffer = await generatePDF({
    title: `Project Status: ${project.name}`,
    metadata: {
      'Project ID': String(project._id),
      'Project Manager': project.manager?.fullName || 'N/A',
      'Start Date': project.startDate ? new Date(project.startDate).toLocaleDateString() : 'N/A',
      'Expected Delivery': project.endDate ? new Date(project.endDate).toLocaleDateString() : 'N/A',
      'Overall Progress': `${project.progress || 0}%`
    },
    tableHeaders,
    tableRows,
  });

  sendBuffer(res, buffer, `project-report-${project.name.replace(/\s+/g, '-')}`, 'pdf');
});

// ── Generate Employee HR Report ───────────────────────────────────────────────
exports.generateEmployeeReport = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const emp = await Employee.findOne({ _id: req.params.id, company: cid })
    .populate('user', 'fullName email phone')
    .populate('department', 'name');

  if (!emp) return sendError(res, 404, 'Employee record not found');

  const format = req.query.format === 'excel' ? 'excel' : 'pdf';

  if (format === 'excel') {
    const columns = [
      { header: 'Profile Field', key: 'key', width: 25 },
      { header: 'Details', key: 'value', width: 35 }
    ];
    const rows = [
      { key: 'Full Name', value: emp.user?.fullName },
      { key: 'Employee ID', value: emp.employeeId },
      { key: 'Designation', value: emp.designation },
      { key: 'Department', value: emp.department?.name || 'N/A' },
      { key: 'Joining Date', value: emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : 'N/A' },
      { key: 'Employment Type', value: emp.employmentType },
      { key: 'Status', value: emp.status },
    ];
    const buffer = await generateWorkbook({ sheetName: 'Employee Profile', columns, rows });
    return sendBuffer(res, buffer, `employee-report-${emp.employeeId}`, 'excel');
  }

  const tableHeaders = ['Leave Type', 'Allocated Balance', 'Pending/Approved Status'];
  const tableRows = Object.entries(emp.leaveBalance || {}).map(([key, val]) => [
    key.toUpperCase(),
    String(val),
    'Active Balance'
  ]);

  const buffer = await generatePDF({
    title: `Staff Brief: ${emp.user?.fullName || 'Employee'}`,
    metadata: {
      'Employee Code': emp.employeeId,
      'Designation': emp.designation,
      'Department': emp.department?.name || 'N/A',
      'Joining Date': emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : 'N/A',
      'Employment Basis': emp.employmentType,
      'Contract Status': emp.status
    },
    tableHeaders,
    tableRows,
  });

  sendBuffer(res, buffer, `employee-report-${emp.employeeId}`, 'pdf');
});

// ── Generate Employee Directory Roster Report ──────────────────────────────────
exports.generateEmployeeRosterReport = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const emps = await Employee.find({ company: cid })
    .populate('user', 'fullName email phone')
    .populate('department', 'name');

  const format = req.query.format === 'excel' ? 'excel' : 'pdf';

  if (format === 'excel') {
    const columns = [
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Designation', key: 'designation', width: 20 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Status', key: 'status', width: 15 }
    ];
    const rows = emps.map(e => ({
      employeeId: e.employeeId,
      name: e.user?.fullName || 'N/A',
      email: e.user?.email || 'N/A',
      designation: e.designation,
      department: e.department?.name || 'N/A',
      status: e.status
    }));
    const buffer = await generateWorkbook({ sheetName: 'Staff Directory', columns, rows });
    return sendBuffer(res, buffer, 'employee-roster', 'excel');
  }

  const tableHeaders = ['ID', 'Name', 'Designation', 'Department', 'Status'];
  const tableRows = emps.map(e => [
    e.employeeId,
    e.user?.fullName || 'N/A',
    e.designation,
    e.department?.name || 'N/A',
    e.status
  ]);

  const buffer = await generatePDF({
    title: 'Staff Directory Roster',
    metadata: {
      'Generated Date': new Date().toLocaleDateString(),
      'Total Count': `${emps.length} records`
    },
    tableHeaders,
    tableRows,
  });

  sendBuffer(res, buffer, 'employee-roster', 'pdf');
});

// ── Generate General Finance Report ───────────────────────────────────────────
exports.generateFinanceReport = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const format = req.query.format === 'excel' ? 'excel' : 'pdf';

  const [invoices, expenses] = await Promise.all([
    Invoice.find({ company: cid }).sort('-issueDate'),
    Expense.find({ company: cid }).sort('-date').populate('submittedBy', 'fullName'),
  ]);

  if (format === 'excel') {
    const columns = [
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Reference', key: 'ref', width: 20 },
      { header: 'Entity/Submitter', key: 'entity', width: 25 },
      { header: 'Amount ($)', key: 'amount', width: 15 },
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
    ];
    const rows = [
      ...invoices.map(i => ({
        type: 'Invoice',
        ref: i.invoiceNumber,
        entity: i.client?.name || 'Client',
        amount: i.totalAmount,
        date: i.issueDate ? new Date(i.issueDate).toLocaleDateString() : 'N/A',
        status: i.status
      })),
      ...expenses.map(e => ({
        type: 'Expense',
        ref: e.receiptNumber || 'N/A',
        entity: e.submittedBy?.fullName || 'Employee',
        amount: e.amount,
        date: e.date ? new Date(e.date).toLocaleDateString() : 'N/A',
        status: e.status
      }))
    ];
    const buffer = await generateWorkbook({ sheetName: 'Financial Ledger', columns, rows });
    return sendBuffer(res, buffer, 'finance-ledger', 'excel');
  }

  const tableHeaders = ['Transaction', 'Reference', 'Value Amount', 'Date', 'Status'];
  const tableRows = [
    ...invoices.map(i => [
      'Invoice (Inward)',
      i.invoiceNumber,
      `$${i.totalAmount.toLocaleString()}`,
      i.issueDate ? new Date(i.issueDate).toLocaleDateString() : 'N/A',
      i.status
    ]),
    ...expenses.map(e => [
      'Expense (Outward)',
      e.receiptNumber || 'N/A',
      `$${e.amount.toLocaleString()}`,
      e.date ? new Date(e.date).toLocaleDateString() : 'N/A',
      e.status
    ])
  ];

  const totalInflow  = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.totalAmount, 0);
  const totalOutflow = expenses.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.amount, 0);

  const buffer = await generatePDF({
    title: 'Financial Ledger Statement',
    metadata: {
      'Statement Period': 'All History',
      'Total Paid Invoices': `$${totalInflow.toLocaleString()}`,
      'Total Approved Expenses': `$${totalOutflow.toLocaleString()}`,
      'Net Operating Position': `$${(totalInflow - totalOutflow).toLocaleString()}`
    },
    tableHeaders,
    tableRows,
  });

  sendBuffer(res, buffer, 'finance-ledger', 'pdf');
});
