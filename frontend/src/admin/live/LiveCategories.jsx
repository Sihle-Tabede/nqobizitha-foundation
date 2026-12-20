import { DetailList, StatusBanner } from '../../components/ui'
import { initialContent } from '../adminData'

/** The award categories, to read. The nomination form and its checks are built on them. */
export default function LiveCategories() {
  return (
    <div className="grid gap-8">
      <StatusBanner tone="info" title="To read, not to change">
        The nomination form checks each nomination against these rules, so a change to them is made
        in the website’s code, with a test. Ask the developers.
      </StatusBanner>
      <DetailList
        items={initialContent.categories.map(item => ({
          title: item.title,
          copy: `${item.group}. ${item.requirements.split('\n').join(' ')}`,
        }))}
      />
    </div>
  )
}
