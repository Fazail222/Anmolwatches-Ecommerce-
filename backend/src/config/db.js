import mongoose from "mongoose";
import { env } from "./env.js";

let transactionSupported = null;

export const isTransactionSupported = () => {
  if (transactionSupported !== null) return transactionSupported;
  const topology = mongoose.connection?.client?.topology;
  const type = topology?.description?.type;
  transactionSupported =
    type === "ReplicaSetWithPrimary" || type === "ReplicaSetNoPrimary" || type === "Sharded";
  return transactionSupported;
};

export const resetTransactionSupportCache = () => {
  transactionSupported = null;
};

const connectDB = async (uri = env.mongoUri) => {
  if (!uri) {
    throw new Error("MONGO_URI (or MONGODB_URI) environment variable is required");
  }

  const connection = await mongoose.connect(uri, {
    autoIndex: !env.isProduction,
  });

  resetTransactionSupportCache();

  if (!env.isTest) {
    console.log(`MongoDB Connected: ${connection.connection.host}`);
  }

  return connection;
};

export default connectDB;
