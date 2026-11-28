import "server-only";
import mongoose from "mongoose";
import { env } from "./env";
import "@/models";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalForMongoose = globalThis as unknown as { __mongoose?: Cache };
const cache: Cache = globalForMongoose.__mongoose ?? { conn: null, promise: null };
globalForMongoose.__mongoose = cache;

export async function connectDB() {
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(env.mongoUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
  return cache.conn;
}

// Connect as soon as any data module loads. Mongoose buffers queries until the
// connection is ready, so server components can call services directly.
connectDB().catch((error) => console.error("[db] connection failed:", error.message));
