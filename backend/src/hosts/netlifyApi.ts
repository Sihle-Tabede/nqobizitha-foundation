/* Answers /api/v1/* on Netlify. */
import { purgeCache } from '@netlify/cache'
import { buildApp } from '../app.js'
import { connect, type Db } from '../db/postgres.js'
import { makeSender, sendWaiting } from '../email.js'
import { CONTENT_TAG, netlifyConfig, netlifyHandler } from '../netlify.js'

let db: Db | undefined

export default netlifyHandler({
  start: async () => {
    const config = netlifyConfig()
    // Few, and soon closed: many copies of the API can run at once.
    db ??= connect(config.DATABASE_URL!, { max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10_000 }).db
    return buildApp({ db, config, logger: true })
  },
  sendEmails: async () => {
    const config = netlifyConfig()
    await sendWaiting(db!, config, makeSender(config, console.log), new Date(), 20, (id, why) =>
      console.warn(`Couldn't send email ${id}: ${why}. We'll try again, up to 5 times.`),
    )
  },
  forgetContent: () => purgeCache({ tags: [CONTENT_TAG] }),
})
