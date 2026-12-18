import type { Metadata } from 'next'
import { SystemPage } from '@/components/app/system-page'

export const metadata: Metadata = { title: 'Maintenance | Beaulieu' }

export default function MaintenancePage() {
  return (
    <SystemPage eyebrow="Maintenance" title="Nous revenons très vite.">
      Le site est en maintenance pour quelques minutes. Pour une urgence, appelez le 514 555-0148.
    </SystemPage>
  )
}
