import { TextLink } from './ui'
import { pastWinners } from '../data/stories'
import { socialLinks } from '../data/site'

export default function PastWinners() {
  return (
    <>
      <ul className="divide-y divide-border border-y border-border">
        {pastWinners.map(winner => (
          <li
            key={winner.id}
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
          >
            <h3 className="text-xl">{winner.name}</h3>
            <p className="text-ink-muted">
              {winner.category}, {winner.year}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4">
        <TextLink href={socialLinks.recognitionArticle}>Read the Zululand Observer story</TextLink>
      </p>
    </>
  )
}
