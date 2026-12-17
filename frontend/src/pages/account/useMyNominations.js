import { useCallback, useEffect, useState } from 'react'
import * as accounts from '../../lib/accounts'

// Where a nomination is, in words, and the colour of its label.
export const nominationStatus = {
  received: { label: 'Received', tone: 'info' },
  in_review: { label: 'Being checked', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'success' },
  not_accepted: { label: 'Not accepted', tone: 'danger' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
}

export const canWithdraw = nomination => ['received', 'in_review'].includes(nomination.status)

/** The signed-in person's nominations: { state: loading | ready | failed, nominations, retry, replace }. */
export function useMyNominations() {
  const [list, setList] = useState({ state: 'loading', nominations: [] })

  const load = useCallback(async () => {
    try {
      const answer = await accounts.myNominations()
      setList({ state: 'ready', nominations: answer.nominations })
    } catch {
      setList(current => ({ ...current, state: 'failed' }))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const retry = useCallback(() => {
    setList(current => ({ ...current, state: 'loading' }))
    load()
  }, [load])

  /** Puts a changed nomination in place of the old one. */
  const replace = useCallback(changed => {
    setList(current => ({
      ...current,
      nominations: current.nominations.map(item => (item.id === changed.id ? changed : item)),
    }))
  }, [])

  return { ...list, retry, replace }
}
