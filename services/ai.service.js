/**
 * @file ai.service.js
 * @description Google Gemini AI integration for:
 *   1. Weekly business summary
 *   2. Chat meeting summarizer
 *   3. Smart task priority suggestions
 *   4. HR Assistant chatbot
 */

'use strict';

const logger = require('../utils/logger');

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('Gemini API key not configured');
  }
  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error(data.error?.message || 'Unexpected Gemini response');
  return text;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Weekly Business Summary
// ─────────────────────────────────────────────────────────────────────────────
const generateWeeklySummary = async (context) => {
  const { period, totalEmployees, activeProjects, tasksCompleted, tasksOverdue, revenue, expenses, profit, pendingLeaves } = context;

  const prompt = `
You are OpsPilot's Executive Business Intelligence AI. Analyze the following weekly metrics and produce a concise, professional executive summary in clean HTML (no markdown, use <h6>, <p>, <ul>, <li>, <strong>, <span> tags only).

Business Metrics for ${period}:
- Active Employees: ${totalEmployees}
- Active Projects: ${activeProjects}
- Tasks Completed This Week: ${tasksCompleted}
- Overdue Tasks: ${tasksOverdue}
- Revenue Collected: $${revenue.toLocaleString()}
- Expenses Incurred: $${expenses.toLocaleString()}
- Net Profit: $${profit.toLocaleString()}
- Pending Leave Requests: ${pendingLeaves}

Structure your response as:
1. Executive Overview (2-3 sentences on overall health)
2. Operational Highlights (bullet points)
3. Financial Snapshot (revenue, expenses, profit insight)
4. Action Items & Risks (2-3 actionable recommendations)

Keep it under 300 words. Be specific and data-driven.
  `.trim();

  try {
    return await callGemini(prompt);
  } catch (err) {
    logger.error(`❌ Gemini weekly summary failed: ${err.message}`);
    return generateFallbackSummary(context);
  }
};

const generateFallbackSummary = ({ period, totalEmployees, activeProjects, tasksCompleted, tasksOverdue, revenue, expenses, profit, pendingLeaves }) => {
  const profitSign = profit >= 0 ? '+' : '';
  return `
<div class="ai-fallback p-2">
  <h6 class="fw-bold mb-3">📊 Weekly Business Report</h6>
  <p class="text-muted small mb-3"><i class="bi bi-calendar3 me-1"></i>${period}</p>
  <h6 class="fw-semibold mb-2 small text-uppercase" style="letter-spacing:.05em; color:var(--text-muted)">Executive Overview</h6>
  <p class="small mb-3">Your business is operating with <strong>${totalEmployees}</strong> active employees across <strong>${activeProjects}</strong> active projects. This week the team completed <strong>${tasksCompleted}</strong> tasks with <strong>${tasksOverdue}</strong> overdue items requiring attention.</p>
  <h6 class="fw-semibold mb-2 small text-uppercase" style="letter-spacing:.05em; color:var(--text-muted)">Financial Snapshot</h6>
  <ul class="small mb-3 ps-3">
    <li>Revenue: <strong class="text-success">$${revenue.toLocaleString()}</strong></li>
    <li>Expenses: <strong class="text-danger">$${expenses.toLocaleString()}</strong></li>
    <li>Net Profit: <strong class="${profit >= 0 ? 'text-success' : 'text-danger'}">${profitSign}$${Math.abs(profit).toLocaleString()}</strong></li>
  </ul>
  <p class="text-muted small mt-3 mb-0"><i class="bi bi-stars me-1"></i>Set <code>GEMINI_API_KEY</code> in your .env for AI-powered narrative insights.</p>
</div>`;
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Chat Meeting Summarizer
// ─────────────────────────────────────────────────────────────────────────────
const summarizeChatConversation = async (messages) => {
  const transcript = messages.map(m =>
    `[${new Date(m.createdAt).toLocaleTimeString()}] ${m.sender?.fullName || 'Unknown'}: ${m.message || (m.fileName ? `[Shared file: ${m.fileName}]` : '')}`
  ).join('\n');

  const prompt = `
You are a professional meeting assistant. Summarize the following team chat conversation in clean HTML using <h6>, <p>, <ul>, <li>, <strong> tags only. No markdown.

Structure the summary as:
1. 📋 Key Topics Discussed
2. ✅ Decisions Made
3. 🎯 Action Items (with who is responsible if mentioned)
4. ❓ Open Questions / Follow-ups

Chat Transcript:
${transcript}

Keep it concise and actionable. If the conversation is casual/informal, note that and provide a brief summary.
  `.trim();

  try {
    return await callGemini(prompt);
  } catch (err) {
    logger.error(`❌ Gemini chat summary failed: ${err.message}`);
    return `<div class="ai-fallback p-2">
      <p class="text-muted small"><i class="bi bi-stars me-1"></i>AI summary unavailable. Configure <code>GEMINI_API_KEY</code> to enable this feature.</p>
      <p class="small">The conversation had <strong>${messages.length}</strong> messages.</p>
    </div>`;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Smart Task Priority Suggestions
// ─────────────────────────────────────────────────────────────────────────────
const suggestTaskPriorities = async (tasks) => {
  const taskList = tasks.map((t, i) =>
    `${i + 1}. "${t.title}" | Priority: ${t.priority} | Status: ${t.status} | Due: ${t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No deadline'} | Project: ${t.project?.name || 'Unknown'}`
  ).join('\n');

  const prompt = `
You are a productivity AI assistant for a business operations platform. Analyze the following tasks and recommend the top 3 to focus on TODAY, with brief reasoning for each.

Respond in clean HTML using <div>, <p>, <ul>, <li>, <strong>, <span> tags only. No markdown.
Format each recommendation as:
- Task name (bold)
- One sentence why it should be prioritized now
- An urgency badge: 🔴 Critical, 🟠 High, 🟡 Medium

Task List:
${taskList}

Consider: deadlines, priority levels, current status, and business impact.
  `.trim();

  try {
    return await callGemini(prompt);
  } catch (err) {
    logger.error(`❌ Gemini task suggestions failed: ${err.message}`);
    const top3 = tasks.slice(0, 3);
    return `<div class="ai-fallback p-2">
      <p class="text-muted small mb-2"><i class="bi bi-stars me-1"></i>AI suggestions unavailable. Showing top tasks by priority:</p>
      <ul class="small ps-3">
        ${top3.map(t => `<li><strong>${t.title}</strong> — Due: ${t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No deadline'}</li>`).join('')}
      </ul>
    </div>`;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. HR Assistant Chatbot
// ─────────────────────────────────────────────────────────────────────────────
const hrAssistantChat = async (question, companyContext = {}) => {
  const { companyName = 'the company', leavePolicy = 'standard', roles = [] } = companyContext;

  const prompt = `
You are an HR Assistant AI for ${companyName}. Answer the employee's HR-related question clearly and professionally.

Company context:
- Company Name: ${companyName}
- Leave Policy: ${leavePolicy}
- Available Roles: ${roles.join(', ') || 'Employee, Manager, HR, Finance Manager'}

Employee Question: "${question}"

Guidelines:
- Be friendly, professional, and concise
- If you don't know a specific policy detail, say so and suggest contacting HR
- Do NOT make up specific numbers (leave days, salaries, etc.) unless provided in context
- Respond in plain text (no HTML, no markdown)
- Keep response under 150 words
  `.trim();

  try {
    return await callGemini(prompt);
  } catch (err) {
    logger.error(`❌ Gemini HR assistant failed: ${err.message}`);
    return `I'm sorry, I'm unable to answer your question at the moment. Please contact your HR department directly for assistance with: "${question}". The AI assistant requires a configured GEMINI_API_KEY to function.`;
  }
};

module.exports = { generateWeeklySummary, summarizeChatConversation, suggestTaskPriorities, hrAssistantChat };
