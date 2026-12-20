import { developer } from '../data/site'

/** Who built the website. Their logo has dark lettering, so it sits on a white tile. */
export default function DeveloperCredit() {
  return (
    <div className="flex items-center gap-3">
      <p className="text-sm text-ink-inverse-muted">Designed and developed by</p>
      <span className="shrink-0 rounded-sm bg-ink-inverse px-2 py-1.5">
        <img
          src={developer.logo}
          alt={developer.name}
          width="320"
          height="173"
          loading="lazy"
          decoding="async"
          className="h-9 w-auto"
        />
      </span>
    </div>
  )
}
