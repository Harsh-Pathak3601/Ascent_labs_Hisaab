/**
 * Integer-paise money utilities to avoid floating-point drift.
 * 1 INR = 100 paise.
 */

export function toPaise(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid monetary amount: ${amount}`);
  }
  return Math.round(num * 100);
}

export function fromPaise(paise) {
  return Math.round(paise) / 100;
}

export function formatINR(amount) {
  return `₹${fromPaise(toPaise(amount)).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}
