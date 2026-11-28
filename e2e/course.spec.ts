import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

function trackExternalRequests(page: Page): string[] {
  const external: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith('http://') && !url.startsWith('https://')) return
    const parsed = new URL(url)
    if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') {
      external.push(url)
    }
  })
  return external
}

function readZoomPercent(text: string | null): number {
  const matched = text?.match(/(\d+)%/)
  return matched ? Number(matched[1]) : 0
}

test('课程主流程：步骤、理论、实验、挑战与复制画布', async ({ page }) => {
  const external = trackExternalRequests(page)

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('以拓扑学网络')

  await page.getByRole('link', { name: '从第一课开始' }).first().click()
  await expect(page).toHaveURL(/#\/learn\/l1-ping-path$/)

  await expect(page.locator('h1.course-title')).toHaveText('为什么链路都 Up，Ping 仍可能失败？')
  const stepMark = page.locator('.step-mark')
  await expect(stepMark).toContainText('STEP')
  await expect(stepMark).toContainText('01')

  const stepTitle = page.locator('.step-title')
  await expect(stepTitle).toHaveText('先判断同网段还是跨网段')

  await page.getByRole('button', { name: '下一步', exact: true }).click()
  await expect(stepTitle).toHaveText('ARP 找的是网关，不是远端主机')
  await page.getByRole('button', { name: '下一步', exact: true }).click()
  await expect(stepTitle).toHaveText('交换机只按 MAC 学习和转发')
  await expect(stepMark).toContainText('03')
  await expect(page.locator('.vue-flow__node .active-tag').first()).toBeVisible()

  await page.getByRole('tab', { name: '专业理论' }).click()
  const detailPanel = page.locator('.detail-panel')
  await expect(detailPanel.getByRole('heading', { name: '专业理论' })).toBeVisible()
  await expect(detailPanel).toContainText('最长前缀匹配')

  await page.getByRole('tab', { name: '外部实验' }).click()
  await expect(detailPanel).toContainText('文档指导，尚未实机')
  const commandDetails = detailPanel.locator('details.lab-details').filter({ hasText: '命令参考' })
  await expect(commandDetails).toBeVisible()
  await commandDetails.locator('summary').click()
  await expect(commandDetails.getByRole('button', { name: '复制命令' }).first()).toBeVisible()

  await page.getByRole('tab', { name: '挑战' }).click()
  const challenge = detailPanel.locator('.challenge-card').first()
  await expect(challenge).toBeVisible()
  await challenge.locator('.challenge-option').first().click()
  await challenge.getByRole('button', { name: '提交答案' }).click()
  await expect(challenge.locator('.challenge-explanations')).toBeVisible()
  await expect(challenge.locator('.challenge-explanation').first()).toBeVisible()
  await expect(challenge.locator('.challenge-wrong-reason')).toBeVisible()
  const challengeReview = challenge.locator('.challenge-review')
  await expect(challengeReview).toBeVisible()
  await challengeReview.locator('.challenge-review-step').first().click()
  await expect(stepTitle).toHaveText('先判断同网段还是跨网段')
  await expect(page.getByRole('tab', { name: '通俗讲解', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  await page.getByRole('button', { name: '复制为我的画布' }).first().click()
  await expect(page).toHaveURL(/#\/canvas\/canvas-/)
  await expect(page.locator('.netops-flow-canvas')).toBeVisible()

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('全屏看图：zoom 可读、Esc 关闭并归还焦点', async ({ page }) => {
  const external = trackExternalRequests(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/#/learn/l1-ping-path')

  const trigger = page.getByRole('button', { name: '全屏看图' })
  await expect(trigger).toBeVisible()
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: '一次 Ping 的完整旅程' })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.vue-flow__node').first()).toBeVisible()

  const nodeCount = await dialog.locator('.vue-flow__node').count()
  expect(nodeCount).toBeGreaterThan(0)

  const zoomReadout = dialog.locator('.flow-zoom')
  await expect(zoomReadout).toBeVisible()
  await expect
    .poll(async () => readZoomPercent(await zoomReadout.textContent()), {
      message: '全屏画布 fitView 后 zoom 应大于 80%',
    })
    .toBeGreaterThan(80)

  const zoom = readZoomPercent(await zoomReadout.textContent())
  console.log(`[course] lightbox nodes=${nodeCount} zoom=${zoom}%`)
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'test-results/visual-course-fullscreen.png' })

  await dialog.getByRole('button', { name: '下一步' }).click()
  await expect(dialog.locator('.course-lightbox-step')).toContainText('STEP 02')

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.locator('.step-title')).toHaveText('ARP 找的是网关，不是远端主机')

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('课程完成与移动端学习：完成卡片、移动端切换与主画布可读性', async ({ page }) => {
  const external = trackExternalRequests(page)

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/#/learn/l1-ping-path')

  const navSteps = page.locator('.workbench-nav .nav-button')
  await expect(navSteps).toHaveCount(6)
  await navSteps.nth(5).click()
  await expect(page.locator('.step-title')).toHaveText('按层取证，而不是靠猜')

  const completion = page.locator('.completion-card')
  await expect(completion).toBeVisible()
  await expect(completion).toContainText('推荐下一课')
  const nextCourseLink = completion.locator('.completion-next a')
  await expect(nextCourseLink).toBeVisible()
  await expect(nextCourseLink).toHaveAttribute('href', /l1-read-topology/)

  const desktopStage = page.locator('.canvas-stage')
  const desktopNodes = desktopStage.locator('.vue-flow__node')
  await expect(desktopNodes).toHaveCount(6)
  await expect(desktopStage.locator('.netops-flow-toolbar')).toHaveCount(0)
  const desktopStageBox = await desktopStage.boundingBox()
  expect(desktopStageBox).not.toBeNull()
  const desktopWidths: number[] = []
  for (let index = 0; index < 6; index += 1) {
    const nodeBox = await desktopNodes.nth(index).boundingBox()
    expect(nodeBox).not.toBeNull()
    const box = nodeBox!
    const stage = desktopStageBox!
    expect(box.x, `节点 ${index} 左边界应在画布内`).toBeGreaterThanOrEqual(stage.x - 1)
    expect(box.y, `节点 ${index} 上边界应在画布内`).toBeGreaterThanOrEqual(stage.y - 1)
    expect(box.x + box.width, `节点 ${index} 右边界应在画布内`).toBeLessThanOrEqual(
      stage.x + stage.width + 1,
    )
    expect(box.y + box.height, `节点 ${index} 下边界应在画布内`).toBeLessThanOrEqual(
      stage.y + stage.height + 1,
    )
    desktopWidths.push(box.width)
  }
  console.log(
    `[course] desktop 1440 ping stage=${JSON.stringify(desktopStageBox)} nodeWidths=${desktopWidths.join(',')}`,
  )

  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.locator('h1.course-title')).toContainText('Ping')
  const paneToggle = page.locator('.mobile-pane-toggle')
  await expect(paneToggle.getByRole('tab', { name: '拓扑', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(
    overflow.scrollWidth,
    `移动端不应横向溢出：${JSON.stringify(overflow)}`,
  ).toBeLessThanOrEqual(overflow.innerWidth + 1)

  const mobileStage = page.locator('.canvas-stage')
  const mobileNodes = mobileStage.locator('.vue-flow__node')
  await expect(mobileNodes).toHaveCount(6)
  await expect(mobileStage.locator('.netops-flow-toolbar')).toHaveCount(0)
  await expect
    .poll(
      async () => {
        const box = await mobileNodes.first().boundingBox()
        return box?.width ?? 0
      },
      { message: '移动端 Ping 主画布节点宽度应达到 110px' },
    )
    .toBeGreaterThanOrEqual(110)

  const mobileWidths: number[] = []
  for (let index = 0; index < 6; index += 1) {
    const box = await mobileNodes.nth(index).boundingBox()
    expect(box).not.toBeNull()
    mobileWidths.push(box!.width)
  }
  console.log(
    `[course] mobile 390x844 ping nodeWidths=${mobileWidths.join(',')} min=${Math.min(...mobileWidths)}`,
  )


  await expect(paneToggle).toBeVisible()
  await paneToggle.getByRole('tab', { name: '讲解', exact: true }).click()
  await expect(page.locator('.workbench-explain')).toBeVisible()

  const mobileCompletion = page.locator('.completion-card')
  await expect(mobileCompletion).toBeVisible()
  await mobileCompletion.getByRole('button', { name: '复练' }).click()
  await expect(page.locator('.step-title')).toHaveText('先判断同网段还是跨网段')
  await page.getByRole('button', { name: '下一步', exact: true }).click()
  await expect(page.locator('.step-title')).toHaveText('ARP 找的是网关，不是远端主机')

  await paneToggle.getByRole('tab', { name: '拓扑', exact: true }).click()
  await expect(page.locator('.workbench-canvas')).toBeVisible()
  await paneToggle.getByRole('tab', { name: '讲解', exact: true }).click()
  await expect(page.locator('.workbench-explain')).toBeVisible()
  await expect(page.locator('.workbench-canvas')).toBeHidden()

  await paneToggle.getByRole('tab', { name: '拓扑', exact: true }).click()
  await page.getByRole('button', { name: '全屏看图' }).click()
  const dialog = page.getByRole('dialog', { name: '一次 Ping 的完整旅程' })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.flow-zoom')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('首页新会话默认深色主题（1440x1000）', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.screenshot({ path: 'test-results/visual-home-dark.png' })
})