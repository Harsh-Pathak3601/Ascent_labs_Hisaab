import mongoose from 'mongoose';

/**
 * Executes work inside a MongoDB transaction when supported (replica set / Atlas).
 * Falls back cleanly on standalone local MongoDB instances that do not support sessions/transactions.
 */
export async function withOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const msg = err?.message || '';
    const isStandaloneError =
      msg.includes('Transaction numbers are only allowed on a replica set member') ||
      msg.includes('sessions are not supported') ||
      err?.code === 20;

    if (isStandaloneError) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
