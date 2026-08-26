// pages/api/suggestions/index.js
// POST /api/suggestions
// Tries Claude API first, falls back to local ML engine

import { requireAuth }              from '../../../lib/requireAuth';
import { generateLocalSuggestions } from '../../../lib/mlSuggestions';

async function askClaude(income, totalExpenses, savings, categoryBreakdown) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.includes('replace-this')) {
    throw new Error('No API key configured');
  }

  const categoryText = Object.entries(categoryBreakdown)
    .map(([cat, amount]) => `${cat}: ₹${Math.round(amount).toLocaleString('en-IN')}`)
    .join(', ') || 'No transactions yet';

  const prompt = `You are a personal finance advisor for an Indian user.
Monthly income: ₹${income.toLocaleString('en-IN')}
Total expenses: ₹${totalExpenses.toLocaleString('en-IN')}
Net savings: ₹${savings.toLocaleString('en-IN')}
Category breakdown: ${categoryText}

Give exactly 3 short actionable tips.
Return ONLY a valid JSON array. No markdown. No extra text.
Format: [{ "icon": "emoji", "tip": "sentence with key number in <strong> tags" }]`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method:  'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model:      'claude-sonnet-4-20250514',
        max_tokens: 600,
        messages:   [{ role: 'user', content: prompt }],
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);
    if (!response.ok) throw new Error(`Claude API status ${response.status}`);

    const data      = await response.json();
    const rawText   = data.content.map((b) => b.text || '').join('');
    const cleanText = rawText.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = requireAuth(req, res);
  if (!session) return;

  const {
    income            = 0,
    totalExpenses     = 0,
    savings           = 0,
    categoryBreakdown = {},
    transactions      = [],
  } = req.body;

  let suggestions = [];
  let source      = 'ml';

  // Step 1: Try Claude
  try {
    suggestions = await askClaude(income, totalExpenses, savings, categoryBreakdown);
    source      = 'claude';
    console.log('✅ Suggestions from Claude');
  } catch (claudeErr) {
    console.warn('⚠️  Claude failed:', claudeErr.message, '— using ML');

    // Step 2: Local ML fallback
    try {
      suggestions = generateLocalSuggestions(income, totalExpenses, categoryBreakdown, transactions);
      source      = 'ml';
      console.log('✅ Suggestions from ML engine');
    } catch (mlErr) {
      // Step 3: Absolute fallback
      suggestions = [
        { icon: '💡', tip: 'Try the <strong>50/30/20 rule</strong>: 50% needs, 30% wants, 20% savings.' },
        { icon: '📊', tip: 'Track every expense to understand your <strong>spending patterns</strong>.' },
        { icon: '🛡️', tip: 'Build an <strong>emergency fund</strong> worth 6 months of income.' },
      ];
      source = 'fallback';
    }
  }

  return res.status(200).json({ suggestions, source });
}