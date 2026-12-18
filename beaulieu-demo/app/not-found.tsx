import Link from 'next/link'
import { SystemPage, primaryLink } from '@/components/app/system-page'

export default function NotFound() {
  return (
    <SystemPage eyebrow="Erreur 404" title="Cette page n’existe pas." actions={<Link href="/" className={primaryLink}>Retour à l’accueil</Link>}>
      Le lien est peut-être ancien, ou l’adresse contient une faute.
    </SystemPage>
  )
}
