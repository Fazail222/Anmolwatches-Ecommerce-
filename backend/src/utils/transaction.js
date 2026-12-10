import mongoose from "mongoose";
import { isTransactionSupported } from "../config/db.js";

const isTxnNotSupportedError = (error) => {
  const msg = error?.message || "";
  return (
    error?.code === 20 ||
    msg.includes("Transaction numbers are only allowed on a replica set member") ||
    msg.includes("Sessions are not supported")
  );
};

/**
 * Executes work inside a MongoDB transaction when running on a replica set / mongos.
 * Falls back cleanly to sessionless execution only on standalone dev instances where
 * MongoDB does not support transactions, while still propagating operational errors.
 */
export const runInTransaction = async (work) => {
  if (!isTransactionSupported()) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    if (isTxnNotSupportedError(error)) {
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};
