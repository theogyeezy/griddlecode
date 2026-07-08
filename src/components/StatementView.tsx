import { marked } from 'marked'

export default function StatementView({ markdown }: { markdown: string }) {
  return (
    <div
      className="statement"
      dangerouslySetInnerHTML={{ __html: marked.parse(markdown, { async: false }) as string }}
    />
  )
}
