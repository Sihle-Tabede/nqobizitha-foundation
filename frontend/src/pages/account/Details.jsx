import { useState } from 'react'
import { TextField, useFormProblems } from '../../components/AccountParts'
import { Button, Card } from '../../components/ui'
import { useAuth } from '../../context/Auth'
import { NAME_MAX, checkName } from '@shared/accountRules.js'
import * as accounts from '../../lib/accounts'

export default function Details() {
  const { user } = useAuth()
  return (
    <div className="grid gap-6">
      <YourName />
      <Card as="section" aria-labelledby="account-email-title">
        <h2 id="account-email-title" className="text-xl">
          Your email address
        </h2>
        <p className="mt-3 break-all font-bold">{user.email}</p>
        <p className="mt-2 text-ink-muted">
          You sign in with this address, and we send messages about your account to it. To use a
          different address, make a new account with it.
        </p>
      </Card>
    </div>
  )
}

function YourName() {
  const { user, updateUser } = useAuth()
  const [name, setName] = useState(user.name)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const form = useFormProblems({ name: 'account-name' })

  async function submit(event) {
    event.preventDefault()
    setSaved(false)
    const problem = accounts.fieldMessage('name', checkName(name))
    if (problem) return form.show({ name: problem })
    setBusy(true)
    try {
      const answer = await accounts.updateName(name.trim())
      updateUser(answer.user)
      form.reset()
      setSaved(true)
    } catch (error) {
      form.showError(error, accounts.fieldProblems(error, ['name']), 'We couldn’t save your name')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card as="section" aria-labelledby="account-name-title">
      <h2 id="account-name-title" className="text-xl">
        Your name
      </h2>
      <p className="mt-2 text-ink-muted">We use it when we write to you.</p>
      <form onSubmit={submit} noValidate className="mt-5">
        {form.summary}
        <TextField
          id="account-name"
          label="Name"
          autoComplete="name"
          maxLength={NAME_MAX + 20}
          value={name}
          error={form.errors.name}
          onChange={event => {
            setName(event.target.value)
            setSaved(false)
            form.clear('name')
          }}
        />
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button type="submit" variant="secondary" disabled={busy}>
            {busy ? 'Saving…' : 'Save my name'}
          </Button>
          <p role="status" className="font-bold text-success">
            {saved ? 'Saved.' : ''}
          </p>
        </div>
      </form>
    </Card>
  )
}
