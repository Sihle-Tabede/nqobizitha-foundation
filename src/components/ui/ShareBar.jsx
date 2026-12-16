import { useId, useState } from 'react'
import { buttonClass } from '../../lib/button'
import Button from './Button'
import Icon from './Icon'
import { CopyLinkIcon, DoneIcon } from './icons'
import NewTabLink from './NewTabLink'

/** WhatsApp comes first because it is what most people here use. @param {{title: string, url?: string}} props */
export default function ShareBar({ title, url }) {
  // 'copied' for a moment after copying, 'failed' if the browser wouldn't allow it.
  const [copy, setCopy] = useState('')
  const labelId = useId()
  const resolvedUrl = url || (typeof window !== 'undefined' ? window.location.href : '')
  const shareUrl = encodeURIComponent(resolvedUrl)
  const shareTitle = encodeURIComponent(title)
  const channels = [
    ['WhatsApp', `https://wa.me/?text=${shareTitle}%20${shareUrl}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`],
    ['X', `https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareUrl}`],
  ]

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(resolvedUrl)
      setCopy('copied')
      window.setTimeout(() => setCopy(''), 1800)
    } catch {
      setCopy('failed')
    }
  }

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-wrap items-center gap-2">
      <span id={labelId} className="mr-2 font-bold">
        Share this
      </span>
      {channels.map(([name, href]) => (
        <NewTabLink
          key={name}
          href={href}
          arrow={false}
          className={buttonClass({ variant: 'secondary', size: 'sm' })}
        >
          {name}
        </NewTabLink>
      ))}
      <Button variant="secondary" size="sm" onClick={copyLink}>
        <Icon icon={copy === 'copied' ? DoneIcon : CopyLinkIcon} />
        {copy === 'copied' ? 'Link copied' : 'Copy link'}
      </Button>
      <p role="status" className={copy === 'failed' ? 'w-full text-sm text-ink-muted' : 'sr-only'}>
        {copy === 'copied' && 'Link copied.'}
        {copy === 'failed' &&
          'Your browser didn’t let us copy the link. Copy it from the address bar at the top instead.'}
      </p>
    </div>
  )
}
