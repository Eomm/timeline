/** Plain text with blank lines as paragraph breaks (the schema's `text`). */
export default function Paragraphs({ text, className }: { text?: string; className?: string }) {
  if (!text) return null
  return (
    <div className={className}>
      {text.split(/\n\s*\n/).map((paragraph, index) => (
        <p key={index}>{paragraph.trim()}</p>
      ))}
    </div>
  )
}
