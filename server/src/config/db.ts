import mongoose from 'mongoose';
import { logger } from '../lib/logger.js';
import { sanitizeError } from '../lib/redaction.js';

const connectDB = async (): Promise<void> => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(uri);
    logger.info({ event: 'db.connected', host: conn.connection.host }, 'MongoDB connected');
  } catch (error) {
    logger.error(
      { event: 'db.connection_error', err: sanitizeError(error, { includeStack: true }) },
      'MongoDB connection error',
    );
    process.exit(1);
  }
};

export default connectDB;
