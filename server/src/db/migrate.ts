import fs from 'fs';
import path from 'path';
import { pool } from './index';
import dotenv from 'dotenv';

dotenv.config();

export async function migrate(): Promise<void> {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  const client = await pool.connect();
  try {
    await client.query(sql);
    console.log('Database migration completed successfully.');
  } finally {
    client.release();
  }
}

// Allow running directly: tsx src/db/migrate.ts
if (require.main === module) {
  migrate()
    .then(() => {
      console.log('Migration done.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
