// ═══════════════════════════════════════════════════════════
//  lib/mlSuggestions.js  —  Local ML Suggestion Engine
//
//  Runs 100% on your server. Zero API cost. Zero network calls.
//  Used automatically when Claude API is unavailable.
//
//  Algorithms:
//    1. Savings rate scoring (benchmark: 20% rule)
//    2. Category overspend detection (per-category benchmarks)
//    3. 50/30/20 budget rule analysis
//    4. Emergency fund advice
//    5. Transaction frequency insight
// ═══════════════════════════════════════════════════════════

// Healthy spending % per category (as % of monthly income)
const BENCHMARKS = {
  Food:          0.15,
  Transport:     0.10,
  Housing:       0.30,
  Health:        0.05,
  Entertainment: 0.05,
  Shopping:      0.08,
  Education:     0.05,
  Utilities:     0.08,
  Other:         0.05,
};

const CATEGORY_ICONS = {
  Food:'🍔', Transport:'🚗', Housing:'🏠', Health:'💊',
  Entertainment:'🎮', Shopping:'👗', Education:'📚',
  Utilities:'⚡', Other:'📦',
};

/**
 * Generate up to 3 financial suggestions locally.
 * @param {number} income
 * @param {number} totalExpenses
 * @param {Object} categoryBreakdown  e.g. { Food: 3000, Transport: 1500 }
 * @param {Array}  transactions       array of transaction objects
 * @returns {Array} [{ icon, tip }, ...]
 */
export function generateLocalSuggestions(
  income,
  totalExpenses,
  categoryBreakdown = {},
  transactions      = []
) {
  const results = [];

  // If no income set, return a prompt to set it
  if (!income || income <= 0) {
    return [{
      icon: '💡',
      tip:  'Set your <strong>monthly income</strong> to unlock personalised financial suggestions.',
    }];
  }

  const savings     = Math.max(0, income - totalExpenses);
  const savingsRate = savings / income;

  // ── Rule 1: Savings Rate ────────────────────────────────
  if (savings < 0) {
    results.push({
      icon: '🚨',
      tip:  `You're overspending by <strong>₹${Math.abs(savings).toLocaleString('en-IN')}</strong> this month. Reduce your largest expense category immediately.`,
    });
  } else if (savingsRate < 0.10) {
    results.push({
      icon: '📉',
      tip:  `Your savings rate is only <strong>${Math.round(savingsRate * 100)}%</strong>. The 50/30/20 rule recommends saving at least <strong>20%</strong> (₹${Math.round(income * 0.20).toLocaleString('en-IN')}) each month.`,
    });
  } else if (savingsRate < 0.20) {
    results.push({
      icon: '⚠️',
      tip:  `Savings rate is <strong>${Math.round(savingsRate * 100)}%</strong>. You need ₹${Math.round(income * 0.20 - savings).toLocaleString('en-IN')} more in savings to hit the recommended <strong>20%</strong>.`,
    });
  } else if (savingsRate >= 0.30) {
    results.push({
      icon: '🏆',
      tip:  `Excellent! You're saving <strong>${Math.round(savingsRate * 100)}%</strong> of your income. Consider investing the surplus in a <strong>SIP or index fund</strong>.`,
    });
  } else {
    results.push({
      icon: '✅',
      tip:  `Good savings rate of <strong>${Math.round(savingsRate * 100)}%</strong>. You're meeting the 50/30/20 rule. Keep it up!`,
    });
  }

  // ── Rule 2: Category Overspend ──────────────────────────
  if (Object.keys(categoryBreakdown).length > 0) {
    // Find most overspent category
    let worstCat   = null;
    let worstRatio = 0;

    for (const [cat, spent] of Object.entries(categoryBreakdown)) {
      const benchmark = BENCHMARKS[cat] ?? 0.08;
      const ratio     = spent / income;
      const overshoot = ratio / benchmark; // how many times over benchmark

      if (overshoot > 1.3 && overshoot > worstRatio) {
        worstRatio = overshoot;
        worstCat   = { cat, spent, benchmark, ratio };
      }
    }

    if (worstCat) {
      const excess = Math.round(worstCat.spent - income * worstCat.benchmark);
      results.push({
        icon: CATEGORY_ICONS[worstCat.cat] ?? '📊',
        tip:  `<strong>${worstCat.cat}</strong> spending is ₹${Math.round(worstCat.spent).toLocaleString('en-IN')} (${Math.round(worstCat.ratio * 100)}% of income). Try reducing by <strong>₹${excess.toLocaleString('en-IN')}</strong> to stay within the healthy benchmark.`,
      });
    } else {
      results.push({
        icon: '👍',
        tip:  `All your spending categories are within <strong>healthy limits</strong>. Excellent financial discipline!`,
      });
    }
  }

  // ── Rule 3: 50/30/20 or Emergency Fund ────────────────
  const needs  = (categoryBreakdown.Housing || 0) + (categoryBreakdown.Utilities || 0)
               + (categoryBreakdown.Health  || 0) + (categoryBreakdown.Food || 0);
  const wants  = (categoryBreakdown.Entertainment || 0) + (categoryBreakdown.Shopping || 0)
               + (categoryBreakdown.Transport || 0);
  const needsPct = Math.round((needs / income) * 100);
  const wantsPct = Math.round((wants / income) * 100);

  if (wantsPct > 30) {
    results.push({
      icon: '🎯',
      tip:  `Wants (entertainment, shopping, transport) are at <strong>${wantsPct}%</strong> of income. The 50/30/20 rule suggests keeping wants under <strong>30%</strong>.`,
    });
  } else if (savingsRate > 0 && savingsRate < 0.25) {
    const emergencyTarget = income * 6;
    const monthsToGoal    = Math.ceil(emergencyTarget / Math.max(savings, 1));
    results.push({
      icon: '🛡️',
      tip:  `Build an <strong>emergency fund</strong> of ₹${emergencyTarget.toLocaleString('en-IN')} (6 months income). At your current savings rate, that's <strong>${monthsToGoal} months</strong> away.`,
    });
  } else {
    results.push({
      icon: '📊',
      tip:  `Your spending split is <strong>${needsPct}% needs</strong> / <strong>${wantsPct}% wants</strong>. The 50/30/20 rule target is 50% / 30% / 20%.`,
    });
  }

  return results.slice(0, 3);
}
