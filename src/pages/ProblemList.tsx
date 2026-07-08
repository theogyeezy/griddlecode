import { Link } from 'react-router-dom'
import { problems } from '../problems'
import { isSolved } from '../storage'

export default function ProblemList() {
  return (
    <div className="page">
      <header className="masthead">
        <h1>GriddleCode</h1>
        <p className="tagline">
          Six gourmet problems on pancakes and pain perdu. Solve them in TypeScript or Python,
          judged right here in your browser.
        </p>
      </header>
      <table className="problem-table">
        <thead>
          <tr>
            <th></th>
            <th>Title</th>
            <th>Difficulty</th>
            <th>Pattern</th>
          </tr>
        </thead>
        <tbody>
          {problems.map((p) => (
            <tr key={p.meta.slug}>
              <td className="solved-cell">{isSolved(p.meta.slug) ? '✓' : ''}</td>
              <td>
                <Link to={`/problem/${p.meta.slug}`}>
                  {p.meta.id}. {p.meta.title}
                </Link>
              </td>
              <td>
                <span className={`chip chip-${p.meta.difficulty.toLowerCase()}`}>
                  {p.meta.difficulty}
                </span>
              </td>
              <td className="pattern-cell">{p.meta.pattern}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="footnote">No accounts. No servers. Just you and the griddle.</footer>
    </div>
  )
}
