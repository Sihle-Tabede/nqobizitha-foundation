import { TextLink } from './ui'
import { socialLinks } from '../data/site'
import { usePastWinners } from '../lib/published'

export default function PastWinners() {
  const pastWinners = usePastWinners()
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
            {winner.sourceUrl && winner.sourceUrl !== socialLinks.recognitionArticle && (
              <p className="basis-full">
                <TextLink href={winner.sourceUrl}>Where {winner.name}’s award was shared</TextLink>
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-4">
        <TextLink href={socialLinks.recognitionArticle}>Read the Zululand Observer story</TextLink>
      </p>
    </>
  )
}
