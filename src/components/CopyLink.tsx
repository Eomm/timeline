import { Check, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Copies a link to one event. The visible label confirms the copy (announced politely). */
export default function CopyLink({ href, title }: { href: string; title: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2400)
    return () => clearTimeout(timer)
  }, [state])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, location.href).href)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <button type="button" className="quiet-button" onClick={copy} aria-label={`Copy link to “${title}”`}>
      {state === 'copied' ? <Check aria-hidden="true" size={16} /> : <Link2 aria-hidden="true" size={16} />}
      <span aria-live="polite">{state === 'copied' ? 'Link copied' : state === 'failed' ? 'Copy failed: use the address bar' : 'Copy link'}</span>
    </button>
  )
}
