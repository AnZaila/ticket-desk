import './load-env.js'

function required(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`缺少环境变量 ${name}`)
  }
  return value
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  mysqlHost: required('MYSQL_HOST'),
  mysqlPort: Number(required('MYSQL_PORT')),
  mysqlUser: required('MYSQL_USER'),
  mysqlPassword: required('MYSQL_PASSWORD'),
  mysqlDatabase: required('MYSQL_DATABASE'),
  jwtSecret: required('JWT_SECRET'),
  llmApiKey: process.env.LLM_API_KEY ?? '',
  llmBaseUrl: (process.env.LLM_BASE_URL ?? 'https://api.deepseek.com').replace(/\/$/, ''),
  llmModel: process.env.LLM_MODEL ?? 'deepseek-chat',
}
