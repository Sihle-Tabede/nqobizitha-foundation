import { Button, EmptyState, Loading } from '../../components/ui'

/** Stands in for a section until its list has arrived, or says that it couldn't. */
export default function Waiting({ state, onRetry }) {
  if (state === 'loading') return <Loading>Fetching the newest list…</Loading>
  return (
    <EmptyState
      title="We couldn’t fetch this"
      copy="The server didn’t answer. Check your connection and try again."
      action={<Button onClick={onRetry}>Try again</Button>}
    />
  )
}
