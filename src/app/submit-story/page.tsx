import StaticInfoPage from '@/components/site/StaticInfoPage'
import { getCompany } from '@/lib/company'
import { PLATFORM_CONTACT_EMAIL } from '@/lib/platform-contact-email'

export default async function SubmitStoryPage() {
  const company = await getCompany()
  const contactEmail = company.contact.email.trim() || PLATFORM_CONTACT_EMAIL

  return (
    <StaticInfoPage
      title="Submit a Story"
      intro="Share local story tips and community updates with the editorial team."
    >
      <p>
        Send your story idea, location, and any supporting links or media to{' '}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>
      <p>
        Please include contact details so the team can follow up if clarification is needed.
      </p>
    </StaticInfoPage>
  )
}