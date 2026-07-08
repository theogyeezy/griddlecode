import type { Case } from '../types'
import { executeTypeScript } from './tsExec'

self.onmessage = (e: MessageEvent<{ code: string; functionName: string; cases: Case[] }>) => {
  const { code, functionName, cases } = e.data
  const result = executeTypeScript(code, functionName, cases)
  if ('fatal' in result) {
    self.postMessage({ type: 'fatal', message: result.fatal })
  } else {
    self.postMessage({ type: 'done', runs: result.runs })
  }
}

self.postMessage({ type: 'ready' })
