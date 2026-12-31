import mongoose from 'mongoose';
import dns from 'dns';
import { env } from './env';

let isConnected = false;

/**
 * Validates whether a connection string targets MongoDB Atlas.
 */
export const isAtlasUri = (uri: string): boolean => {
  if (!uri || typeof uri !== 'string') return false;
  return uri.startsWith('mongodb+srv://') || uri.includes('mongodb.net');
};

/**
 * Detects whether a connection error is specifically an Atlas SRV DNS lookup failure.
 * This commonly occurs on local development machines where Windows loopback or
 * restrictive corporate DNS proxies block SRV queries (UDP port 53).
 */
export const isSrvDnsError = (error: any): boolean => {
  if (!error) return false;
  const msg = typeof error.message === 'string' ? error.message : '';
  const code = typeof error.code === 'string' ? error.code : '';
  return (
    /querySrv/i.test(msg) ||
    /querySrv/i.test(code) ||
    (code === 'ECONNREFUSED' && msg.includes('_mongodb._tcp')) ||
    (code === 'ENOTFOUND' && msg.includes('_mongodb._tcp'))
  );
};

/**
 * Connect to MongoDB database.
 * 
 * Strict Production Rules:
 * - When NODE_ENV === 'production', MONGODB_URI MUST be present and target MongoDB Atlas.
 * - Local MongoDB or in-memory fallback is strictly prohibited in production.
 * - Fails fast and throws a fatal error if connection cannot be established.
 * 
 * Non-production:
 * - Tries connecting to configured URI (local MongoDB or Atlas).
 * - Falls back to resilient in-memory mode if MongoDB is unavailable.
 */
export const connectDB = async (): Promise<boolean> => {
  if (isConnected) {
    console.log('[DB] MongoDB already connected');
    return true;
  }

  const isProduction = env.NODE_ENV === 'production';
  const uri = env.MONGODB_URI;

  // 1. Strict Production Gating
  if (isProduction) {
    if (!uri || uri.trim() === '') {
      const err = new Error(
        '[DB FATAL] Production startup aborted: MONGODB_URI environment variable is missing or empty. ' +
        'A valid MongoDB Atlas connection URI (mongodb+srv://...) is strictly required in production.'
      );
      console.error(err.message);
      throw err;
    }

    if (!isAtlasUri(uri)) {
      const err = new Error(
        '[DB FATAL] Production startup aborted: MONGODB_URI does not point to a MongoDB Atlas cluster. ' +
        'Production requires a valid Atlas URI starting with "mongodb+srv://" or containing ".mongodb.net". ' +
        'Local MongoDB or in-memory fallback is strictly prohibited in production to prevent silent data loss.'
      );
      console.error(err.message);
      throw err;
    }
  }

  // 2. Connection Options
  const resolvedDbName = process.env.MONGODB_DB_NAME?.trim() || 'repoproof';
  const mongooseOptions: mongoose.ConnectOptions = {
    dbName: resolvedDbName,
    serverSelectionTimeoutMS: isProduction ? 10000 : 8000,
    connectTimeoutMS: isProduction ? 15000 : 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: isProduction ? 20 : 10,
    minPoolSize: isProduction ? 2 : 1,
    retryWrites: true,
    w: 'majority',
  };

  // 3. Attempt Connection (with safe, environment-aware reactive DNS fallback)
  // Standard system DNS is preserved by default to prevent side effects in cloud/VPC environments (e.g. Render).
  // Targeted fallback to public DNS resolvers is applied only if an SRV DNS lookup failure is specifically detected.
  const maxRetries = isProduction ? 3 : 2;
  let attempt = 0;
  let lastError: any = null;
  let dnsFallbackApplied = false;

  while (attempt < maxRetries) {
    attempt++;
    try {
      if (isProduction && attempt > 1) {
        console.log(`[DB] Retrying MongoDB Atlas connection (attempt ${attempt}/${maxRetries})...`);
      }

      const conn = await mongoose.connect(uri, mongooseOptions);
      isConnected = conn.connection.readyState === 1;
      console.log(`[DB] Connected successfully to MongoDB: ${conn.connection.host} [database: ${conn.connection.name}]`);
      return true;
    } catch (error: any) {
      lastError = error;
      console.warn(`[DB] MongoDB connection attempt ${attempt} failed: ${error.message}`);

      // Safe, environment-aware DNS fallback:
      // In Render / cloud Linux containers, system DNS resolves SRV records natively without modifying global DNS.
      // If and only if standard DNS fails with an SRV error (e.g. on Windows loopback/corporate proxies),
      // apply public DNS resolvers (8.8.8.8, 1.1.1.1) only for that failure and retry.
      if (
        !dnsFallbackApplied &&
        isAtlasUri(uri) &&
        process.env.DISABLE_DNS_OVERRIDE !== 'true' &&
        isSrvDnsError(error)
      ) {
        try {
          console.log('[DB] Detected SRV DNS resolution failure. Applying targeted public DNS fallback (8.8.8.8, 1.1.1.1) for Atlas SRV retry...');
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          dnsFallbackApplied = true;
          continue;
        } catch (dnsErr: any) {
          console.warn(`[DB] Unable to apply DNS fallback: ${dnsErr.message}`);
        }
      }

      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }

  // 4. Handle Post-Retry Failure
  if (isProduction) {
    const fatalError = new Error(
      `[DB FATAL] Failed to connect to MongoDB Atlas after ${maxRetries} attempts in production: ${lastError?.message}. ` +
      'Aborting process to prevent unpersisted operation.'
    );
    console.error(fatalError.message);
    throw fatalError;
  }

  // Non-production resilient fallback
  console.warn('[DB] Non-production environment: continuing in resilient in-memory mode.');
  isConnected = false;
  return false;
};

/**
 * Disconnect from MongoDB gracefully.
 */
export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
    console.log('[DB] MongoDB connection closed');
  }
};

/**
 * Return detailed database diagnostic status.
 */
export const getDBStatus = () => {
  const uri = env.MONGODB_URI || '';
  const isAtlasTarget = isAtlasUri(uri);
  const isAtlasConnected = isConnected && isAtlasTarget;

  return {
    connected: isConnected,
    isAtlasTarget,
    isAtlasConnected,
    storageMode: isConnected
      ? isAtlasTarget
        ? 'mongodb-atlas'
        : 'local-mongodb'
      : 'in-memory-fallback',
    readyState: mongoose.connection.readyState,
    host: isConnected ? mongoose.connection.host || 'none' : 'none',
    name: isConnected ? mongoose.connection.name || 'none' : 'in-memory-cache',
    notice: isConnected
      ? isAtlasConnected
        ? 'Connected to MongoDB Atlas production cluster'
        : 'Connected to Local MongoDB instance'
      : 'MongoDB not connected. In-memory fallback mode active. Atlas is not connected.',
  };
};
