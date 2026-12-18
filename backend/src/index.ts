/*
 * Starts the API: `npm run dev` (development) or `npm start` after `npm run build`.
 */
import { buildApp } from './app.js'
import { cleanUp } from './cleanup.js'
import { loadEnvFile, readConfig } from './config.js'
import { openDatabase } from './db/index.js'
import { makeSender, sendWaiting } from './email.js'

loadEnvFile()
const config = readConfig()
const { db, close } = await openDatabase({ databaseUrl: config.DATABASE_URL, pgliteDir: config.PGLITE_DIR })
const app = await buildApp({ db, config, logger: true })

// The email worker: one per server. Run a single server, or move this to its own process.
// With EMAIL_TRANSPORT=console, emails (links included) print in this terminal.
const send = makeSender(config, line => console.log(line))
let sending = false
const worker = setInterval(async () => {
  if (sending) return
  sending = true
  try {
    await sendWaiting(db, config, send, new Date(), 20, (id, why) =>
      console.warn(`  Couldn't send email ${id}: ${why}. We'll try again, up to 5 times.`),
    )
  } catch (error) {
    app.log.error(error, 'Sending emails failed')
  } finally {
    sending = false
  }
}, 2000)

// Once an hour, and once now: a server that sleeps may never reach the hour.
const tidy = () => cleanUp(db, new Date()).catch(error => app.log.error(error, 'Cleaning up failed'))
void tidy()
const cleaner = setInterval(tidy, 3600_000)

await app.listen({ host: config.HOST, port: config.PORT })
if (!config.production) {
  console.log(`\n  API ready at http://${config.HOST}:${config.PORT}/api/v1`)
  console.log('  Emails print here. The website: `npm run dev` in frontend/ (or `npm run dev` in the project folder starts both).\n')
}

async function stop(signal: string) {
  app.log.info(`${signal}: stopping`)
  clearInterval(worker)
  clearInterval(cleaner)
  await app.close()
  await close()
  process.exit(0)
}
process.once('SIGINT', () => void stop('SIGINT'))
process.once('SIGTERM', () => void stop('SIGTERM'))
