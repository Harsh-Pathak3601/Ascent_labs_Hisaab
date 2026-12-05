import { ApiError } from '../utils/ApiError.js';
import { fromPaise, toPaise } from '../utils/money.js';

/**
 * Distributes remainder paise using largest-remainder (Hamilton) method
 * so the sum of integer paise shares ALWAYS equals totalPaise exactly.
 */
function distributeByWeights(totalPaise, weights) {
  const sumWeights = weights.reduce((acc, w) => acc + w, 0);
  if (sumWeights <= 0) {
    throw new ApiError(400, 'Total weight must be greater than zero');
  }

  const rawShares = weights.map((w, index) => {
    const exact = (totalPaise * w) / sumWeights;
    const floored = Math.floor(exact);
    return {
      index,
      floored,
      remainder: exact - floored,
    };
  });

  const allocated = rawShares.reduce((acc, s) => acc + s.floored, 0);
  let remainingPaise = totalPaise - allocated;

  // Sort by largest fractional remainder descending, deterministic tie-break by index
  const sorted = [...rawShares].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return a.index - b.index;
  });

  const result = new Array(weights.length);
  rawShares.forEach((s) => {
    result[s.index] = s.floored;
  });

  for (let i = 0; i < remainingPaise; i++) {
    result[sorted[i % sorted.length].index] += 1;
  }

  return result;
}

/**
 * Computes and validates participant splits using integer paise arithmetic.
 *
 * @param {Object} params
 * @param {number} params.totalAmount - Expense total in INR
 * @param {'equal'|'exact'|'percentage'|'shares'} params.splitType
 * @param {Array<{userId: string, shareAmount?: number, percentage?: number, shares?: number}>} params.participants
 * @returns {Array<{userId: string, shareAmount: number, percentage?: number, shares?: number}>}
 */
export function computeSplits({ totalAmount, splitType, participants }) {
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new ApiError(400, 'At least one participant is required');
  }

  const totalPaise = toPaise(totalAmount);
  if (totalPaise <= 0) {
    throw new ApiError(400, 'Total amount must be greater than 0');
  }

  // Deduplicate check
  const seen = new Set();
  for (const p of participants) {
    const id = String(p.userId);
    if (seen.has(id)) {
      throw new ApiError(400, `Duplicate participant detected: ${id}`);
    }
    seen.add(id);
  }

  if (splitType === 'equal') {
    const count = participants.length;
    const base = Math.floor(totalPaise / count);
    const remainder = totalPaise - base * count;

    return participants.map((p, idx) => {
      const paise = base + (idx < remainder ? 1 : 0);
      return {
        userId: p.userId,
        shareAmount: fromPaise(paise),
      };
    });
  }

  if (splitType === 'exact') {
    let sumPaise = 0;
    const computed = participants.map((p) => {
      if (p.shareAmount === undefined || p.shareAmount === null || Number(p.shareAmount) < 0) {
        throw new ApiError(400, 'Each participant must have a non-negative shareAmount for exact split');
      }
      const paise = toPaise(p.shareAmount);
      sumPaise += paise;
      return {
        userId: p.userId,
        shareAmount: fromPaise(paise),
      };
    });

    if (sumPaise !== totalPaise) {
      throw new ApiError(
        400,
        `Exact split sum (${fromPaise(sumPaise)}) must equal totalAmount (${fromPaise(totalPaise)})`
      );
    }

    return computed;
  }

  if (splitType === 'percentage') {
    const percentages = participants.map((p) => {
      const pct = Number(p.percentage);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        throw new ApiError(400, 'Each participant percentage must be between 0 and 100');
      }
      return pct;
    });

    const pctSum = percentages.reduce((acc, v) => acc + v, 0);
    if (Math.abs(pctSum - 100) > 0.01) {
      throw new ApiError(400, `Percentages must sum to 100% (got ${pctSum.toFixed(2)}%)`);
    }

    const paiseShares = distributeByWeights(totalPaise, percentages);
    return participants.map((p, idx) => ({
      userId: p.userId,
      percentage: percentages[idx],
      shareAmount: fromPaise(paiseShares[idx]),
    }));
  }

  if (splitType === 'shares') {
    const sharesArr = participants.map((p) => {
      const sh = Number(p.shares);
      if (!Number.isFinite(sh) || sh < 0) {
        throw new ApiError(400, 'Each participant shares value must be a non-negative number');
      }
      return sh;
    });

    const totalShares = sharesArr.reduce((acc, v) => acc + v, 0);
    if (totalShares <= 0) {
      throw new ApiError(400, 'Sum of shares must be greater than 0');
    }

    const paiseShares = distributeByWeights(totalPaise, sharesArr);
    return participants.map((p, idx) => ({
      userId: p.userId,
      shares: sharesArr[idx],
      shareAmount: fromPaise(paiseShares[idx]),
    }));
  }

  throw new ApiError(400, `Unsupported splitType: ${splitType}`);
}
