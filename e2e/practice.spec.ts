import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('iface_onboarding_done_v1', '1'))
})

test('a real practice round restores drafts, wraps past skipped cards and supports undo', async ({
  page,
}) => {
  await page.goto('/questions/js-002?ids=js-001,js-002')
  const draft = page.getByRole('textbox', { name: '我的作答' })
  const progress = page.getByRole('progressbar', { name: '本组练习进度' })
  await expect(draft).toBeVisible({ timeout: 20_000 })
  await draft.fill('闭包')
  await draft.press('Space')
  await draft.press('2')
  await expect(draft).toHaveValue('闭包 2')
  await draft.press('Control+Enter')
  await expect(page.getByRole('region', { name: '答案内容' })).toBeVisible()
  await page.keyboard.press('2')
  await expect(page).toHaveURL(/js-001\?ids=/)
  await expect(progress).toHaveAttribute('aria-valuenow', '1')
  await page.getByRole('button', { name: '撤销', exact: true }).click()
  await expect(page).toHaveURL(/js-002\?ids=/)
  await expect(progress).toHaveAttribute('aria-valuenow', '0')
  await page.getByRole('button', { name: '修改', exact: true }).click()
  await expect(draft).toHaveValue('闭包 2')
  await page.getByRole('button', { name: /查看参考答案/ }).click()
  await page.getByRole('button', { name: /大概会/ }).click()
  await expect(page).toHaveURL(/js-001\?ids=/)
  await page.reload()
  await expect(progress).toHaveAttribute('aria-valuenow', '1')
  await page.keyboard.press('Space')
  await page.keyboard.press('3')
  const summary = page.getByRole('dialog', { name: '本组已完成' })
  await expect(summary.getByText('掌握了 1 / 2 题')).toBeVisible()
  await summary.getByRole('button', { name: '重练 1 题' }).click()
  await expect(page).toHaveURL(/js-002\?ids=js-002$/)
  await expect(draft).toHaveValue('闭包 2')
  await expect(progress).toHaveAttribute('aria-valuenow', '0')
})

test('mobile practice uses the bundled quiz and a keyboard-safe question picker', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/practice?ids=js-001,js-002')
  await page.getByRole('button', { name: '小测', exact: true }).click()
  const rating = page.getByRole('group', { name: '自评并继续下一题' })
  await expect(rating).toHaveCount(0)
  await page.getByRole('button', { name: /依次输出/ }).click()
  const explanation = page.getByText('正确答案是 B')
  await expect(explanation).toBeInViewport()
  await expect(rating).toBeVisible()
  await page.getByRole('button', { name: /本组练习/ }).click()
  const dialog = page.getByRole('dialog', { name: '本组练习' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('3')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /第 2 题/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('闭包')
  await expect(page.getByRole('textbox', { name: '我的作答' })).toHaveValue('')
})

test('daily practice links keep access to the existing question bank and history', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: '开始今日练习' }).click()
  const question = page.locator('#practice-title')
  await expect(question).toBeVisible()
  const original = await question.innerText()
  await page.keyboard.press('s')
  await expect(page.getByRole('button', { name: '取消收藏' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('link', { name: '题库', exact: true }).click()
  await page.getByRole('button', { name: /重点题/ }).click()
  await expect(page.getByRole('link', { name: original })).toBeVisible()
  await expect(page.getByText('1 道题', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: '继续本组练习' }).click()
  await expect(question).toHaveText(original)
  await page.getByRole('link', { name: '记录', exact: true }).click()
  await expect(page.getByText('还没有练习记录')).toBeVisible()
  await page.getByRole('link', { name: '返回练习', exact: true }).click()
  await expect(question).toHaveText(original)
})

test('quiz-first practice waits for the check before offering the answer or a rating', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('iface_answer_navigation_mode', 'check'))
  let resume!: () => void
  const pause = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route('**/learning-checks/frontend/js.json', async (route) => {
    await pause
    await route.continue()
  })
  await page.goto('/questions/js-001?ids=js-001,js-002', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: '小测', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: '答案内容' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: '自评并继续下一题' })).toHaveCount(0)
  await page.keyboard.press('3')
  resume()
  await expect(page.getByRole('button', { name: /依次输出/ })).toBeVisible()
  await page.getByRole('button', { name: '查看参考答案', exact: true }).click()
  await expect(page.getByRole('region', { name: '答案内容' })).toBeVisible()
})
