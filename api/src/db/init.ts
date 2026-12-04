import '../config/load-env.js'
import bcrypt from 'bcryptjs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const schemaUrl = new URL('./schema.sql', import.meta.url)
const sql = await readFile(fileURLToPath(schemaUrl), 'utf8')
const statements = sql
  .split(';')
  .map((statement) => statement.trim())
  .filter((statement) => statement.length > 0)

for (const statement of statements) {
  await pool.query(statement)
}

const passwordHash = await bcrypt.hash('handler123', 10)
await pool.query(
  `INSERT INTO users (email, name, password_hash, role)
   VALUES ('handler@example.com', '处理人', ?, 'handler')`,
  [passwordHash],
)

await pool.end()
console.log('数据库表已准备好')
console.log('处理人账号 handler@example.com / handler123')
