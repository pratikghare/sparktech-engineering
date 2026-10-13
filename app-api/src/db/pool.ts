import mysql from 'mysql2/promise'
import 'dotenv/config'

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sparktechengg',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  // Return DATE columns as plain 'YYYY-MM-DD' strings instead of JS Date objects.
  // Otherwise fromDbDate()'s toISOString() call shifts local midnight into the
  // previous day for any timezone ahead of UTC (e.g. IST), corrupting every date.
  dateStrings: ['DATE'],
})
