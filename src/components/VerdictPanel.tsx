import type { Verdict } from '../types'

function pretty(v: unknown): string {
  return JSON.stringify(v)
}

export default function VerdictPanel({
  verdict,
  running,
  pyBooting,
  submitted,
}: {
  verdict: Verdict | null
  running: boolean
  pyBooting: boolean
  submitted: boolean
}) {
  if (running) {
    return (
      <div className="results">
        <div className="judge-note">
          {pyBooting ? 'Reheating the griddle (loading Python)…' : 'Judging…'}
        </div>
      </div>
    )
  }
  if (!verdict) {
    return (
      <div className="results">
        <div className="judge-note">Run tries the examples. Submit judges the full case set.</div>
      </div>
    )
  }
  if (verdict.kind === 'accepted') {
    if (!submitted) {
      return (
        <div className="results">
          <div className="verdict-banner verdict-accepted">Examples Passed</div>
          <div className="judge-note">
            The examples pass in {verdict.ms} ms. Submit to judge the full case set.
          </div>
        </div>
      )
    }
    return (
      <div className="results">
        <div className="verdict-banner verdict-accepted">Accepted</div>
        <div className="judge-note">All cases passed in {verdict.ms} ms. Service!</div>
      </div>
    )
  }
  if (verdict.kind === 'tle') {
    return (
      <div className="results">
        <div className="verdict-banner verdict-tle">Time Limit Exceeded</div>
        <div className="judge-note">The batter set before your code returned.</div>
      </div>
    )
  }
  if (verdict.kind === 'runtime_error') {
    return (
      <div className="results">
        <div className="verdict-banner verdict-error">Runtime Error</div>
        <pre className="verdict-detail">{verdict.message}</pre>
      </div>
    )
  }
  return (
    <div className="results">
      <div className="verdict-banner verdict-wrong">Wrong Answer</div>
      <pre className="verdict-detail">
        {`Case ${verdict.caseIndex + 1}
Input:    ${verdict.args.map(pretty).join(', ')}
${verdict.reason ? `Judge:    ${verdict.reason}` : `Expected: ${pretty(verdict.expected)}`}
Got:      ${pretty(verdict.got)}${verdict.stdout ? `
Stdout:   ${verdict.stdout}` : ''}`}
      </pre>
    </div>
  )
}
