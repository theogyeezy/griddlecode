import { expect, test } from '@playwright/test'
import fs from 'node:fs'

const tsSolution = fs.readFileSync('problems/01-mise-en-place/solution.ts', 'utf8')
const pySolution = fs.readFileSync('problems/01-mise-en-place/solution.py', 'utf8')

async function replaceEditor(page: import('@playwright/test').Page, code: string) {
  await page.locator('.cm-content').click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText(code)
}

test('problem list shows all ten problems', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Mise en Place/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Crêpes Suzette/ })).toBeVisible()
  await expect(page.locator('.problem-table tbody tr')).toHaveCount(10)
})

test('TypeScript submission is Accepted', async ({ page }) => {
  await page.goto('/#/problem/mise-en-place')
  await replaceEditor(page, tsSolution)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Accepted')).toBeVisible({ timeout: 30_000 })
})

test('Python submission is Accepted', async ({ page }) => {
  await page.goto('/#/problem/mise-en-place')
  await page.locator('select.lang-select').selectOption('python')
  await replaceEditor(page, pySolution)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Accepted')).toBeVisible({ timeout: 150_000 })
})

test('untouched starter gets Wrong Answer', async ({ page }) => {
  await page.goto('/#/problem/the-perfect-flip-window')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Wrong Answer')).toBeVisible({ timeout: 30_000 })
})

test('Python judge surfaces an error when the runtime cannot load', async ({ page }) => {
  await page.context().route(/cdn\.jsdelivr\.net/, (route) => route.abort())
  await page.goto('/#/problem/mise-en-place')
  await page.locator('select.lang-select').selectOption('python')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Runtime Error')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(/Could not load the Python runtime|took too long/)).toBeVisible()
})
