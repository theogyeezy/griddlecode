export type Language = 'typescript' | 'python'
export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface Case { args: unknown[]; expected?: unknown }

export type CompareSpec =
  | { type: 'deepEqual' }
  | { type: 'float'; tolerance: number }
  | { type: 'checker' }

export interface ProblemMeta {
  id: number
  slug: string
  title: string
  difficulty: Difficulty
  pattern: string
  functionName: { typescript: string; python: string }
  timeLimitMs: { typescript: number; python: number }
  compare: CompareSpec
}

export interface Problem {
  meta: ProblemMeta
  statement: string
  starter: { typescript: string; python: string }
  cases: { examples: Case[]; hidden: Case[] }
}

export interface CaseRun { got?: unknown; stdout: string; ms: number; error?: string }

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'boot_error'; message: string }
  | { type: 'done'; runs: CaseRun[] }
  | { type: 'fatal'; message: string }

export type Verdict =
  | { kind: 'accepted'; ms: number }
  | { kind: 'wrong'; caseIndex: number; args: unknown[]; expected?: unknown; got: unknown; stdout: string; reason?: string }
  | { kind: 'tle' }
  | { kind: 'runtime_error'; message: string }
