import { useNavigate } from 'react-router-dom'
import {
  Button,
  LinkList,
  PageHeader,
  Section,
  SectionHeading,
  StatusBanner,
} from '../components/ui'
import { useDemoAuth } from '../context/DemoAuth'

const thingsToTry = [
  {
    title: 'Fill in a nomination',
    copy: 'Choose a category and see what we will ask.',
    to: '/awards/nominate',
  },
  {
    title: 'Try a practice vote',
    copy: 'Choose a nominee, pay for practice, and get a receipt.',
    to: '/awards/vote',
  },
  {
    title: 'Read the voting rules',
    copy: 'What a vote costs, and when it counts.',
    to: '/awards/rules',
  },
  {
    title: 'Get involved',
    copy: 'See how you can help for real, today.',
    to: '/get-involved',
  },
]

export default function Account() {
  const { signOut } = useDemoAuth()
  const navigate = useNavigate()

  function endVisit() {
    signOut()
    navigate('/sign-in', { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Welcome, have a look around"
        intro="You’re here as a guest. Try things out and see how the awards will work."
        breadcrumbs={[{ label: 'Account' }]}
      />
      <Section aria-labelledby="account-try-title">
        <StatusBanner title="This isn’t a real account" className="mb-12">
          You can’t send us a nomination or a vote from here, and nothing you type is saved.
        </StatusBanner>
        <SectionHeading id="account-try-title" title="Things to try" />
        <LinkList items={thingsToTry} className="mt-6" />
        <Button variant="secondary" className="mt-9" onClick={endVisit}>
          End guest visit
        </Button>
      </Section>
    </>
  )
}
