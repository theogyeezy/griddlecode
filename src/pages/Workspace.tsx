import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import CodeMirror from '@uiw/react-codemirror'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StatementView from '../components/StatementView'
import VerdictPanel from '../components/VerdictPanel'
import { runSubmission, warmPython } from '../judge/judge'
import { bySlug } from '../problems'
import {
  clearDraft,
  isSolved,
  loadDraft,
  loadLang,
  markSolved,
  saveDraft,
  saveLang,
} from '../storage'
import type { Language, Verdict } from '../types'

type Tab = 'statement' | 'code' | 'result'

export default function Workspace() {
  const { slug = '' } = useParams()
  const problem = bySlug(slug)
  const [lang, setLang] = useState<Language>(loadLang)
  const [code, setCode] = useState('')
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [running, setRunning] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [tab, setTab] = useState<Tab>('statement')
  const [solved, setSolved] = useState(false)
  const judgeGen = useRef(0)

  useEffect(() => {
    warmPython()
  }, [])

  useEffect(() => {
    judgeGen.current += 1
    if (!problem) return
    setCode(loadDraft(slug, lang) ?? problem.starter[lang])
    setVerdict(null)
    setSolved(isSolved(slug))
  }, [slug, lang, problem])

  const extensions = useMemo(
    () => [lang === 'python' ? python() : javascript({ typescript: true })],
    [lang],
  )

  if (!problem) {
    return (
      <div className="page">
        <p>
          This table has no reservation. <Link to="/">Back to the menu.</Link>
        </p>
      </div>
    )
  }

  const judge = async (caseSet: 'examples' | 'all') => {
    const gen = ++judgeGen.current
    setRunning(true)
    setTab('result')
    try {
      const { verdict: v } = await runSubmission({ language: lang, code, problem, caseSet })
      if (gen !== judgeGen.current) return
      if (v.kind === 'accepted' && caseSet === 'all') {
        markSolved(slug)
        setSolved(true)
      }
      setSubmitted(caseSet === 'all')
      setVerdict(v)
    } catch (e) {
      if (gen === judgeGen.current) {
        setSubmitted(caseSet === 'all')
        setVerdict({
          kind: 'runtime_error',
          message: e instanceof Error ? e.message : String(e),
        })
      }
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="workspace">
      <div className="tabs">
        {(['statement', 'code', 'result'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t === 'statement' ? 'Problem' : t === 'code' ? 'Code' : 'Result'}
          </button>
        ))}
      </div>
      <section className={`panel panel-statement ${tab === 'statement' ? 'active' : ''}`}>
        <p className="crumb-link">
          <Link to="/">← All problems</Link>
        </p>
        <h1>
          {problem.meta.id}. {problem.meta.title} {solved ? '✓' : ''}
        </h1>
        <p>
          <span className={`chip chip-${problem.meta.difficulty.toLowerCase()}`}>
            {problem.meta.difficulty}
          </span>{' '}
          <span className="pattern-cell">{problem.meta.pattern}</span>
        </p>
        <StatementView markdown={problem.statement} />
      </section>
      <section className={`panel panel-code ${tab !== 'statement' ? 'active' : ''}`}>
        <div className="workspace-bar">
          <select
            className="lang-select"
            value={lang}
            onChange={(e) => {
              const next = e.target.value as Language
              saveLang(next)
              setLang(next)
            }}
          >
            <option value="typescript">TypeScript</option>
            <option value="python">Python 3</option>
          </select>
          <button
            className="btn"
            onClick={() => {
              judgeGen.current += 1
              clearDraft(slug, lang)
              setCode(problem.starter[lang])
            }}
          >
            Reset
          </button>
          <span className="spacer" />
          <button className="btn" disabled={running} onClick={() => judge('examples')}>
            Run
          </button>
          <button className="btn btn-primary" disabled={running} onClick={() => judge('all')}>
            Submit
          </button>
        </div>
        <div className={`editor-wrap ${tab === 'result' ? 'hide-mobile' : ''}`}>
          <CodeMirror
            value={code}
            extensions={extensions}
            onChange={(v) => {
              setCode(v)
              saveDraft(slug, lang, v)
            }}
          />
        </div>
        <VerdictPanel
          verdict={verdict}
          running={running}
          pyBooting={lang === 'python'}
          submitted={submitted}
        />
      </section>
    </div>
  )
}
