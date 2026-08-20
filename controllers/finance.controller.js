/**
 * @file finance.controller.js
 * @description Finance overview — invoices, expenses, budgets.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const Invoice = require('../models/Invoice');
const Expense = require('../models/Expense');
const Budget  = require('../models/Budget');

// ── Finance Summary ───────────────────────────────────────────────────────────
exports.getSummary = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const now  = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalRevenue, monthRevenue, totalExpenses, monthExpenses,
    unpaidInvoices, overdueInvoices, activeBudgets,
  ] = await Promise.all([
    Invoice.aggregate([{ $match: { company: cid, status: 'paid' } }, { $group: { _id: null, t: { $sum: '$totalAmount' } } }]).then(r => r[0]?.t || 0),
    Invoice.aggregate([{ $match: { company: cid, status: 'paid', paidDate: { $gte: startOfMonth } } }, { $group: { _id: null, t: { $sum: '$totalAmount' } } }]).then(r => r[0]?.t || 0),
    Expense.aggregate([{ $match: { company: cid } }, { $group: { _id: null, t: { $sum: '$amount' } } }]).then(r => r[0]?.t || 0),
    Expense.aggregate([{ $match: { company: cid, date: { $gte: startOfMonth } } }, { $group: { _id: null, t: { $sum: '$amount' } } }]).then(r => r[0]?.t || 0),
    Invoice.countDocuments({ company: cid, status: 'sent' }),
    Invoice.countDocuments({ company: cid, status: 'sent', dueDate: { $lt: now } }),
    Budget.countDocuments({ company: cid, status: 'active' }),
  ]);

  sendSuccess(res, {
    totalRevenue, monthRevenue, totalExpenses, monthExpenses,
    netProfit: totalRevenue - totalExpenses, monthProfit: monthRevenue - monthExpenses,
    unpaidInvoices, overdueInvoices, activeBudgets,
  }, 'Finance summary fetched');
});

// ── Invoices ──────────────────────────────────────────────────────────────────
exports.getInvoices = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, status, search, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (status) filter.status = status;
  if (search) filter.$or = [
    { invoiceNumber: new RegExp(search, 'i') },
    { 'client.name': new RegExp(search, 'i') },
  ];
  const { data, meta } = await paginate(Invoice, filter, { page, limit, sort });
  sendSuccess(res, data, 'Invoices fetched', meta);
});

exports.createInvoice = asyncHandler(async (req, res) => {
  const count = await Invoice.countDocuments({ company: req.companyId });
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
  const invoice = await Invoice.create({ ...req.body, company: req.companyId, invoiceNumber, createdBy: req.userId });
  sendSuccess(res, invoice, 'Invoice created', null, 201);
});

exports.getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, company: req.companyId });
  if (!invoice) return sendError(res, 404, 'Invoice not found');
  sendSuccess(res, invoice, 'Invoice fetched');
});

exports.updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId }, { $set: req.body }, { new: true }
  );
  if (!invoice) return sendError(res, 404, 'Invoice not found');
  sendSuccess(res, invoice, 'Invoice updated');
});

exports.deleteInvoice = asyncHandler(async (req, res) => {
  const inv = await Invoice.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!inv) return sendError(res, 404, 'Invoice not found');
  sendSuccess(res, null, 'Invoice deleted');
});

exports.markInvoicePaid = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status: 'paid', paidDate: req.body.paidDate || new Date(), paidAmount: req.body.paidAmount },
    { new: true }
  );
  if (!invoice) return sendError(res, 404, 'Invoice not found');
  sendSuccess(res, invoice, 'Invoice marked as paid');
});

// ── Expenses ──────────────────────────────────────────────────────────────────
exports.getExpenses = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, category, status, sort = '-date' } = req.query;
  const filter = { company: req.companyId };
  
  if (category) filter.category = category;
  if (status)   filter.status = status;
  
  // If not super/company admin or finance manager, only show their own expenses
  if (!['super_admin', 'company_admin', 'finance_manager'].includes(req.user.role)) {
    filter.submittedBy = req.userId;
  }

  const { data, meta } = await paginate(Expense, filter, {
    page, limit, sort,
    populate: [{ path: 'submittedBy', select: 'firstName lastName avatar' }]
  });
  sendSuccess(res, data, 'Expenses fetched', meta);
});

exports.createExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.create({ ...req.body, company: req.companyId, submittedBy: req.userId });
  sendSuccess(res, expense, 'Expense submitted', null, 201);
});

exports.approveExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status: req.body.status, approvedBy: req.userId, approvedAt: new Date(), approvalNote: req.body.note },
    { new: true }
  );
  if (!expense) return sendError(res, 404, 'Expense not found');
  sendSuccess(res, expense, `Expense ${req.body.status}`);
});

// ── Budgets ───────────────────────────────────────────────────────────────────
exports.getBudgets = asyncHandler(async (req, res) => {
  const budgets = await Budget.find({ company: req.companyId }).sort('-createdAt').lean();
  sendSuccess(res, budgets, 'Budgets fetched');
});

exports.createBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.create({ ...req.body, company: req.companyId, createdBy: req.userId });
  sendSuccess(res, budget, 'Budget created', null, 201);
});
