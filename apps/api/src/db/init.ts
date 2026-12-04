import '../load-env'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from '../db'

const schemaUrl = new URL('./schema.sql', import.meta.url)
const sql = await readFile(fileURLToPath(schemaUrl), 'utf8')
const statements = sql
  .split(';')
  .map((statement) => statement.trim())
  .filter((statement) => statement.length > 0)

for (const statement of statements) {
  await pool.query(statement)
}

await pool.end()
console.log('数据库表已准备好')
