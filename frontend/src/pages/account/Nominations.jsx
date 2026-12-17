import { useState } from 'react'
import { useFormProblems } from '../../components/AccountParts'
import { Badge, Button, ButtonLink, Card, Dialog, EmptyState } from '../../components/ui'
import * as accounts from '../../lib/accounts'
import { formatDate } from '../../lib/format'
import { canWithdraw, nominationStatus, useMyNominations } from './useMyNominations'

export default function Nominations() {
  const list = useMyNominations()
  const [withdrawing, setWithdrawing] = useState(null)

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-muted">
          We’ll email you when the organisers have looked at a nomination.
        </p>
        <ButtonLink to="/awards/nominate" size="sm">
          Nominate someone
        </ButtonLink>
      </div>

      {list.state === 'loading' && (
        <p role="status" className="text-ink-muted">
          Loading your nominations…
        </p>
      )}

      {list.state === 'failed' && (
        <div>
          <p role="alert">We couldn’t load your nominations.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={list.retry}>
            Try again
          </Button>
        </div>
      )}

      {list.state === 'ready' && list.nominations.length === 0 && (
        <EmptyState
          title="No nominations yet"
          copy="When you nominate someone, you’ll see it here, with where it is."
        />
      )}

      {list.state === 'ready' && list.nominations.length > 0 && (
        <ul className="grid gap-4" aria-label="Nominations you’ve sent">
          {list.nominations.map(nomination => {
            const status = nominationStatus[nomination.status]
            return (
              <Card as="li" key={nomination.id} className="grid gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="break-words text-xl">{nomination.nomineeName}</h2>
                  <Badge tone={status?.tone}>{status?.label ?? nomination.status}</Badge>
                </div>
                <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="text-ink-muted">Category</dt>
                  <dd>{nomination.categoryTitle ?? `Category ${nomination.categoryNumber}`}</dd>
                  <dt className="text-ink-muted">Sent</dt>
                  <dd>{formatDate(nomination.sentAt, { month: 'long' })}</dd>
                  <dt className="text-ink-muted">Reference</dt>
                  <dd className="font-bold">{nomination.reference}</dd>
                </dl>
                {nomination.reason && (
                  <p className="rounded-sm bg-surface-muted p-3 text-sm">
                    <span className="font-bold">Why: </span>
                    {nomination.reason}
                  </p>
                )}
                {canWithdraw(nomination) && (
                  <div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setWithdrawing(nomination)}
                    >
                      Withdraw{' '}
                      <span className="sr-only">the nomination of {nomination.nomineeName}</span>
                    </Button>
                  </div>
                )}
              </Card>
            )
          })}
        </ul>
      )}

      <WithdrawDialog
        nomination={withdrawing}
        onClose={() => setWithdrawing(null)}
        onWithdrawn={changed => {
          setWithdrawing(null)
          list.replace(changed)
        }}
      />
    </div>
  )
}

function WithdrawDialog({ nomination, onClose, onWithdrawn }) {
  const [busy, setBusy] = useState(false)
  const form = useFormProblems({})

  function close() {
    form.reset()
    onClose()
  }

  async function withdraw() {
    setBusy(true)
    try {
      const answer = await accounts.withdrawNomination(nomination.id)
      form.reset()
      onWithdrawn(answer.nomination)
    } catch (error) {
      form.showError(error, {}, 'We couldn’t withdraw it')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={Boolean(nomination)}
      onClose={close}
      title="Withdraw this nomination?"
      descriptionId="withdraw-copy"
    >
      <div className="p-5 sm:p-6">
        {form.summary}
        <p id="withdraw-copy">
          We’ll stop looking at your nomination of {nomination?.nomineeName}. You can’t undo this,
          but you can send a new nomination while nominations are open.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button onClick={withdraw} disabled={busy}>
            {busy ? 'Withdrawing…' : 'Withdraw it'}
          </Button>
          <Button variant="secondary" onClick={close}>
            Keep it
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
