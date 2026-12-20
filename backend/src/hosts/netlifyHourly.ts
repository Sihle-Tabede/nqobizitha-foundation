/* Once an hour on Netlify: sends emails that are still waiting, and tidies the database. */
import { cleanUp } from '../cleanup.js'
import { connect } from '../db/postgres.js'
import { makeSender, sendWaiting } from '../email.js'
import { netlifyConfig } from '../netlify.js'

export default async () => {
  const settings = netlifyConfig()
  const { db, close } = connect(settings.DATABASE_URL!, { max: 1 })
  try {
    await sendWaiting(db, settings, makeSender(settings, console.log), new Date(), 20, (id, why) =>
      console.warn(`Couldn't send email ${id}: ${why}. We'll try again, up to 5 times.`),
    )
    await cleanUp(db, new Date())
  } finally {
    await close()
  }
}
