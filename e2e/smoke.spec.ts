import { expect, type Page, test } from '@playwright/test'

/**
 * Writes a minimal 1.5 database (IndexedDB v8): one imported question, a study record on an
 * official question and a note on the imported one. A string so the e2e tsconfig needs no DOM.
 */
const SEED_15_DATABASE = `new Promise((resolve, reject) => {
  const request = indexedDB.open('iface_db', 8)
  request.onupgradeneeded = () => {
    const db = request.result
    db.createObjectStore('questions', { keyPath: 'id' })
    db.createObjectStore('study_records', { keyPath: 'questionId' })
    db.createObjectStore('question_notes', { keyPath: 'questionId' })
    db.createObjectStore('meta', { keyPath: 'key' })
  }
  request.onerror = () => reject(request.error)
  request.onsuccess = () => {
    const db = request.result
    const tx = db.transaction(['questions', 'study_records', 'question_notes'], 'readwrite')
    const now = Date.now()
    tx.objectStore('questions').put({
      id: 'custom_e2e_q1',
      module: 'E2E 模块',
      difficulty: 2,
      question: 'e2e 迁移来的自定义题',
      answer: '迁移后应在本地题库里。',
      tags: [],
      source: 'e2e',
    })
    tx.objectStore('study_records').put({
      questionId: 'js-001',
      status: 'mastered',
      lastUpdated: now,
      reviewCount: 1,
    })
    tx.objectStore('question_notes').put({
      questionId: 'custom_e2e_q1',
      content: 'e2e 迁移笔记',
      createdAt: now,
      updatedAt: now,
    })
    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => reject(tx.error)
  }
})`

async function skipOnboarding(page: Page) {
  await page.addInitScript(() => localStorage.setItem('iface_onboarding_done_v1', '1'))
}

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page)
})

test('dashboard loads the bundled question bank', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/共 \d+ 道题/)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(/共 0 道题/)).toHaveCount(0)
})

test('question list opens a question detail page', async ({ page }) => {
  await page.goto('/questions')
  const first = page.locator('a[href^="/questions/"]').first()
  await expect(first).toBeVisible({ timeout: 20_000 })
  await first.click()
  await expect(page).toHaveURL(/\/questions\/[^/]+/)
  await expect(page.getByRole('heading').first()).toBeVisible()
})

test('marking a question as mastered persists after reload', async ({ page }) => {
  await page.goto('/questions')
  const first = page.locator('a[href^="/questions/"]').first()
  await expect(first).toBeVisible({ timeout: 20_000 })
  await first.click()

  // In the default "answer first" mode the status buttons appear after revealing the answer.
  const reveal = page.getByRole('button', { name: /查看参考答案/ })
  const mastered = page
    .getByRole('region', { name: '掌握程度' })
    .getByRole('button', { name: /完全掌握/ })
  await expect(reveal.or(mastered).first()).toBeVisible({ timeout: 20_000 })
  if (await reveal.isVisible()) await reveal.click()
  await mastered.click()

  await page.goto('/')
  await expect(page.getByText(/已掌握 1 道/)).toBeVisible({ timeout: 20_000 })
  await page.reload()
  await expect(page.getByText(/已掌握 1 道/)).toBeVisible({ timeout: 20_000 })
})

test('theme choice persists and can follow the system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const html = page.locator('html')
  await expect(html).not.toHaveClass(/dark/)

  const themeButton = page.getByRole('button', { name: /^主题：/ }).first()
  await themeButton.click()
  await page.getByRole('menuitemradio', { name: '深色' }).click()
  await expect(html).toHaveClass(/dark/)
  await page.reload()
  await expect(html).toHaveClass(/dark/)

  await themeButton.click()
  await page.getByRole('menuitemradio', { name: '跟随系统' }).click()
  await expect(html).not.toHaveClass(/dark/)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(html).toHaveClass(/dark/)
})

test('a question note is saved and survives a reload', async ({ page }) => {
  await page.goto('/questions')
  const first = page.locator('a[href^="/questions/"]').first()
  await expect(first).toBeVisible({ timeout: 20_000 })
  await first.click()

  // Notes open in the docked side panel, ready to type.
  await page.getByRole('button', { name: '笔记', exact: true }).click()
  const notes = page.getByRole('complementary', { name: '笔记与 AI 助手' })
  await notes.getByRole('textbox', { name: '题目笔记' }).fill('闭包会捕获外部变量')
  await expect(notes.getByText('已保存')).toBeVisible({ timeout: 5_000 })

  await page.reload()
  await page.getByRole('button', { name: '笔记', exact: true }).click()
  await expect(
    page.getByRole('complementary', { name: '笔记与 AI 助手' }).getByText('闭包会捕获外部变量'),
  ).toBeVisible({ timeout: 10_000 })
})

test('settings exports a JSON backup', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/共 \d+ 道题/)).toBeVisible({ timeout: 20_000 })
  await page.getByRole('button', { name: '设置' }).first().click()
  await page
    .getByRole('navigation', { name: '设置分类' })
    .getByRole('button', { name: '数据管理' })
    .click()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 JSON' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^iface-backup-\d{4}-\d{2}-\d{2}\.json$/)

  const path = await download.path()
  const { readFile } = await import('node:fs/promises')
  const backup = JSON.parse(await readFile(path, 'utf8'))
  expect(backup.formatVersion).toBe(9)
  // Official banks are not copied, only their enabled / order state.
  expect(Array.isArray(backup.banks)).toBe(true)
  expect(backup.bankStates.map((state: { id: string }) => state.id)).toContain('iface.frontend')
  expect(JSON.stringify(backup)).not.toContain('apiKey')
})

test('the command palette finds and opens a question', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/共 \d+ 道题/)).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('Control+k')
  const input = page.getByRole('combobox', { name: '搜索题目或命令' })
  await expect(input).toBeFocused()
  await input.fill('闭包')
  await expect(page.getByRole('option').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/questions\/[^/]+$/)
})

test('a weak point can be marked mastered and the change undone', async ({ page }) => {
  await page.goto('/questions')
  const first = page.locator('a[href^="/questions/"]').first()
  await expect(first).toBeVisible({ timeout: 20_000 })
  await first.click()

  const reveal = page.getByRole('button', { name: /查看参考答案/ })
  const notYet = page
    .getByRole('region', { name: '掌握程度' })
    .getByRole('button', { name: /没掌握/ })
  await expect(reveal.or(notYet).first()).toBeVisible({ timeout: 20_000 })
  if (await reveal.isVisible()) await reveal.click()
  await notYet.click()
  // The header control mirrors the rating.
  await expect(
    page.locator('header').getByRole('button', { name: '没掌握', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/weak')
  const row = page.getByRole('button', { name: /标为已掌握$/ })
  await expect(row).toHaveCount(1, { timeout: 20_000 })
  await row.click()
  await expect(page.getByText('暂无待复习题目')).toBeVisible()

  await page.getByRole('button', { name: '撤销' }).click()
  await expect(page.getByRole('button', { name: /标为已掌握$/ })).toHaveCount(1)
  await page.reload()
  await expect(page.getByRole('button', { name: /标为已掌握$/ })).toHaveCount(1, {
    timeout: 20_000,
  })
})

test('pasted Markdown questions are imported into a new local bank', async ({ page }) => {
  await page.goto('/import')
  await page.getByRole('radio', { name: /粘贴内容/ }).click()
  await page.getByLabel('名称', { exact: true }).fill('e2e整理')
  await page
    .getByLabel('题目内容')
    .fill('## Q: e2e 独有的闭包题\n**模块**: js\n**难度**: 中级\n\n闭包是函数和词法环境的组合。')
  await expect(page.getByText('识别到 1 道题')).toBeVisible()
  await page.getByRole('button', { name: '导入', exact: true }).click()
  await expect(page.getByText('导入 1 道新题')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('listitem').filter({ hasText: 'e2e整理' })).toBeVisible()

  await page.goto('/')
  await expect(page.getByText(/共 \d+ 道题/)).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: '搜索题目或命令' }).fill('e2e 独有')
  await page.getByRole('option', { name: /e2e 独有的闭包题/ }).click()
  await expect(page).toHaveURL(/\/questions\/local\.[^/]+$/)
})

test('1.5 data is upgraded to banks on first start', async ({ page }) => {
  // Any same-origin page that does not run the app, to write the 1.5 database first.
  await page.goto('/banks/official.json')
  await page.evaluate(SEED_15_DATABASE)

  await page.goto('/')
  await expect(page.getByText(/已掌握 1 道/)).toBeVisible({ timeout: 20_000 })

  // Old links still open the same question.
  await page.goto('/questions/js-001')
  await expect(page).toHaveURL(/\/questions\/iface\.frontend:js-001$/, { timeout: 20_000 })

  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: '搜索题目或命令' }).fill('e2e 迁移来的')
  await page.getByRole('option', { name: /e2e 迁移来的自定义题/ }).click()
  await expect(page).toHaveURL(/\/questions\/local\.[^/]+$/)
  await page.getByRole('button', { name: '笔记', exact: true }).click()
  await expect(
    page.getByRole('complementary', { name: '笔记与 AI 助手' }).getByText('e2e 迁移笔记'),
  ).toBeVisible({ timeout: 10_000 })
})

test('first visit shows the onboarding guide once', async ({ page }) => {
  // Undo skipOnboarding for the first load only, so the reload checks persistence.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e_onboarding_seen')) return
    sessionStorage.setItem('e2e_onboarding_seen', '1')
    localStorage.removeItem('iface_onboarding_done_v1')
  })
  await page.goto('/')
  const dialog = page.getByRole('dialog', { name: '欢迎来到 iFace！' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '下一步' }).click()
  await expect(page.getByRole('dialog', { name: '题库设置' })).toBeVisible()
  const golang = page.getByRole('switch', { name: /Golang/ })
  await golang.click()
  await expect(golang).not.toBeChecked()
  await page.getByRole('button', { name: '全部启用' }).click()
  await expect(golang).toBeChecked()
  await page.getByRole('button', { name: '下一步' }).click()
  await page.getByRole('button', { name: '完成引导' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText(/共 \d+ 道题/)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Settings → About reopens the guide from its first step.
  await page.getByRole('button', { name: '设置' }).first().click()
  await page
    .getByRole('navigation', { name: '设置分类' })
    .getByRole('button', { name: /关于/ })
    .click()
  await page.getByRole('button', { name: '重新查看' }).click()
  await expect(page.getByRole('dialog', { name: '欢迎来到 iFace！' })).toBeVisible()
})

test('the top bar links pages and keeps tools in one menu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: '主导航' })
  await nav.getByRole('link', { name: '题库', exact: true }).click({ timeout: 20_000 })
  await expect(page).toHaveURL(/\/questions$/)
  await expect(nav.getByRole('link', { name: '题库', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await nav.getByRole('button', { name: '工具' }).click()
  await page.getByRole('menuitem', { name: '题库管理' }).click()
  await expect(page).toHaveURL(/\/banks$/)

  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole('button', { name: '菜单' }).click()
  const sheet = page.getByRole('dialog', { name: 'iFace' })
  await sheet.getByRole('link', { name: '薄弱点' }).click()
  await expect(page).toHaveURL(/\/weak$/)
  await expect(sheet).toBeHidden()
})

test('the module question list docks beside the page and stays open', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/questions/iface.frontend:code-001')
  await page.getByRole('button', { name: /展开.*题目列表/ }).click({ timeout: 20_000 })
  const list = page.getByRole('complementary', { name: '本模块题目' })
  await expect(list).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await list.locator('button[data-module-item]').nth(1).click()
  await expect(page).toHaveURL(/\/questions\/iface\.frontend:code-002/)
  await expect(list).toBeVisible()

  await page.reload()
  await expect(list).toBeVisible({ timeout: 20_000 })
  await list.getByRole('button', { name: '收起题目列表' }).click()
  await expect(list).toHaveCount(0)
})

test('form drafts survive leaving the page', async ({ page }) => {
  await page.goto('/tools/jd-match')
  await page.getByLabel('岗位 JD').fill('e2e 草稿 JD')
  await page.goto('/')
  await page.goto('/tools/jd-match')
  await expect(page.getByLabel('岗位 JD')).toHaveValue('e2e 草稿 JD', { timeout: 20_000 })
})

test('going back to the question list restores the scroll position', async ({ page }) => {
  await page.goto('/questions')
  const rows = page.locator('a[href^="/questions/"]')
  await expect(rows.first()).toBeVisible({ timeout: 20_000 })
  const target = rows.nth(20)
  await target.scrollIntoViewIfNeeded()
  const before = await page.evaluate<number>('window.scrollY')
  expect(before).toBeGreaterThan(200)
  await target.click()
  await expect(page).toHaveURL(/\/questions\/[^/]+$/)
  await page.goBack()
  await expect.poll(() => page.evaluate<number>('window.scrollY')).toBeGreaterThan(before - 10)
})

test('phones rate from the bottom bar, which is the only prev / next', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/questions')
  await page.locator('a[href^="/questions/"]').first().click()
  const bar = page.getByRole('navigation', { name: '题目切换' })
  await expect(bar).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('navigation', { name: '题目导航' })).toBeHidden()

  await bar.getByRole('button', { name: '查看答案' }).click()
  const mastered = bar.getByRole('button', { name: '掌握', exact: true })
  await mastered.click()
  await expect(mastered).toHaveAttribute('aria-pressed', 'true')
})

test('keyboard shortcuts work as soon as a question opens', async ({ page }) => {
  await page.goto('/questions/iface.frontend:js-001')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  // The answer box must not grab focus, or Space would type into it.
  await page.keyboard.press('Space')
  await expect(page.getByRole('region', { name: '掌握程度' })).toBeVisible()
  await page.keyboard.press('3')
  await expect(
    page.getByRole('region', { name: '掌握程度' }).getByRole('button', { name: /完全掌握/ }),
  ).toHaveAttribute('aria-pressed', 'true')
})

/** Serves a fake GitHub repository `e2e/go-bank` whose default branch points at `sha`. */
async function mockGithubBank(
  page: Page,
  sha: string,
  version: string,
  questions: string[],
  answerExtra = '',
) {
  const manifest = {
    format: 'iface-bank@1',
    name: 'E2E Go',
    version,
    license: 'MIT',
    authors: ['e2e'],
    modules: [{ id: 'basics', name: 'E2E 基础', questions: 'questions/basics.md' }],
  }
  const markdown = questions
    .map(
      (title, i) =>
        `<!-- id: q${i + 1}; difficulty: 1 -->\n# ${title}\n\n答案 ${i + 1}\n${answerExtra}`,
    )
    .join('\n')
  await page.unroute('https://api.github.com/**')
  await page.unroute('https://raw.githubusercontent.com/**')
  await page.route('https://api.github.com/repos/e2e/go-bank/commits/HEAD', (route) =>
    route.fulfill({ body: sha }),
  )
  await page.route('https://raw.githubusercontent.com/**', (route) => {
    const url = route.request().url()
    if (url === `https://raw.githubusercontent.com/e2e/go-bank/${sha}/iface-bank.json`) {
      return route.fulfill({ body: JSON.stringify(manifest) })
    }
    if (url === `https://raw.githubusercontent.com/e2e/go-bank/${sha}/questions/basics.md`) {
      return route.fulfill({ body: markdown })
    }
    return route.fulfill({ status: 404, body: '' })
  })
}

test('a GitHub bank installs, updates and is kept in backups', async ({ page }) => {
  await mockGithubBank(page, 'a'.repeat(40), '1.0.0', ['e2e GitHub 题一'])
  await page.goto('/banks')
  await page.getByLabel('添加题库').fill('e2e/go-bank')
  await page.getByRole('button', { name: '读取' }).click()
  const install = page.getByRole('dialog', { name: '安装「E2E Go」' })
  await expect(install.getByText('社区题库')).toBeVisible({ timeout: 20_000 })
  await expect(install.getByText('e2e GitHub 题一')).toBeVisible()
  await install.getByRole('button', { name: '安装', exact: true }).click()
  const row = page
    .getByRole('list', { name: '已安装的题库' })
    .getByRole('listitem')
    .filter({ hasText: 'E2E Go' })
  await expect(row).toContainText('v1.0.0')

  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: '搜索题目或命令' }).fill('e2e GitHub 题一')
  await page.getByRole('option', { name: /e2e GitHub 题一/ }).click()
  await expect(page).toHaveURL(/\/questions\/gh\.e2e\.go-bank:q1$/)

  // A new commit with a new version shows up as an update with a diff.
  await mockGithubBank(page, 'b'.repeat(40), '1.1.0', ['e2e GitHub 题一', 'e2e GitHub 题二'])
  await page.goto('/banks')
  await page.getByRole('button', { name: '检查更新' }).click()
  await row.getByRole('button', { name: '更新到 v1.1.0' }).click()
  const update = page.getByRole('dialog', { name: '更新「E2E Go」' })
  await expect(update.getByText('新增 1 题')).toBeVisible({ timeout: 20_000 })
  await update.getByRole('button', { name: '更新', exact: true }).click()
  await expect(row).toContainText('v1.1.0')
  await expect(row).toContainText('2 题')

  await page.getByRole('button', { name: '设置' }).first().click()
  await page
    .getByRole('navigation', { name: '设置分类' })
    .getByRole('button', { name: '数据管理' })
    .click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 JSON' }).click()
  const { readFile } = await import('node:fs/promises')
  const backup = JSON.parse(await readFile(await (await downloadPromise).path(), 'utf8'))
  expect(backup.bankStates).toContainEqual(
    expect.objectContaining({
      id: 'gh.e2e.go-bank',
      version: '1.1.0',
      origin: expect.objectContaining({ kind: 'github', sha: 'b'.repeat(40) }),
    }),
  )
})

test('the market finds a community bank, previews it and installs it', async ({ page }) => {
  await mockGithubBank(
    page,
    'c'.repeat(40),
    '1.0.0',
    ['e2e 市场题一', 'e2e 市场题二'],
    '\n![示意图](https://img.e2e.test/a.png)\n',
  )
  const searches: string[] = []
  await page.route('**/api/market?**', (route) => {
    const url = new URL(route.request().url())
    // Bank files fall through to the preview server (the SPA page), like `bun dev`.
    if (url.searchParams.has('repo') || url.searchParams.has('file')) return route.continue()
    searches.push(url.searchParams.get('q') ?? '')
    return route.fulfill({
      headers: { 'X-IFace-Market': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        total_count: 1,
        items: [
          {
            full_name: 'e2e/go-bank',
            owner: { login: 'e2e' },
            description: 'E2E 社区 Go 题库',
            html_url: 'https://github.com/e2e/go-bank',
            stargazers_count: 1234,
            pushed_at: new Date().toISOString(),
            license: { spdx_id: 'MIT' },
            topics: ['iface-bank'],
          },
        ],
      }),
    })
  })

  await page.goto('/')
  await page.getByRole('button', { name: '工具' }).click()
  await page.getByRole('menuitem', { name: '题库市场' }).click()
  await expect(page).toHaveURL(/\/market$/)
  await expect(page.getByRole('region', { name: '官方题库' })).toBeVisible({ timeout: 20_000 })

  await page.getByRole('searchbox', { name: '搜索题库' }).fill('go')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/market\?q=go$/)
  const card = page.getByRole('link', { name: /go-bank/ })
  await expect(card).toContainText('1.2k')
  await expect.poll(() => searches).toContain('go')

  await card.click()
  await expect(page).toHaveURL(/\/market\/gh\/e2e\/go-bank$/)
  await expect(page.getByRole('heading', { name: 'E2E Go' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('e2e 市场题二')).toBeVisible()
  await page.getByRole('button', { name: '安装', exact: true }).click()
  await expect(page.getByText('已安装最新版本')).toBeVisible()

  await page.getByRole('button', { name: '题库市场' }).click()
  await expect(page).toHaveURL(/\/market\?q=go$/)
  await expect(card).toContainText('已安装')

  // Images from other sites in a community bank wait for a click.
  let imageRequested = false
  await page.route('https://img.e2e.test/**', (route) => {
    imageRequested = true
    return route.fulfill({ status: 404, body: '' })
  })
  await page.goto('/questions/gh.e2e.go-bank:q1')
  await page.getByRole('button', { name: /查看参考答案/ }).click({ timeout: 20_000 })
  const blocked = page.getByRole('button', { name: /外部图片 · img\.e2e\.test/ })
  await expect(blocked).toBeVisible({ timeout: 20_000 })
  expect(imageRequested).toBe(false)
  await blocked.click()
  await expect(page.getByRole('img', { name: '示意图' })).toBeAttached()
})

test('installed banks can be reordered', async ({ page }) => {
  await page.goto('/banks')
  const rows = page.getByRole('list', { name: '已安装的题库' }).getByRole('listitem')
  await expect(rows.nth(1)).toContainText('Golang', { timeout: 20_000 })
  await page.getByRole('button', { name: 'Golang 的更多操作' }).click()
  await page.getByRole('menuitem', { name: '上移' }).click()
  await expect(rows.first()).toContainText('Golang')
  await page.reload()
  await expect(rows.first()).toContainText('Golang', { timeout: 20_000 })
  await page.getByRole('button', { name: 'Golang 的更多操作' }).click()
  await expect(page.getByRole('menuitem', { name: '上移' })).toBeDisabled()
})
