import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const config = {
  PORT: Number(process.env.PORT) || 3001,
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  WS_PATH: process.env.WS_PATH || '/ws',
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: process.env.NODE_ENV === 'production',
};
