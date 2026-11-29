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
  const firstReview = challengeReview.locator('.challenge-review-step').first()
  const reviewTitle = ((await firstReview.locator('.challenge-review-text').textContent()) ?? '').trim()
  expect(reviewTitle.length).toBeGreaterThan(0)
  await firstReview.click()
  await expect(stepTitle).toHaveText(reviewTitle)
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
  await expect(dialog.locator('.vue-flow__node-network').first()).toBeVisible()

  const nodeCount = await dialog.locator('.vue-flow__node-network').count()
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
  for (let index = 1; index < 6; index += 1) {
    await navSteps.nth(index).click()
  }
  await expect(page.locator('.step-title')).toHaveText('按层取证，而不是靠猜')

  const completion = page.locator('.completion-card')
  await expect(completion).toBeVisible()
  await expect(completion).toContainText('推荐下一课')
  const nextCourseLink = completion.locator('.completion-next a')
  await expect(nextCourseLink).toBeVisible()
  await expect(nextCourseLink).toHaveAttribute('href', /l1-read-topology/)

  const desktopStage = page.locator('.canvas-stage')
  const desktopNodes = desktopStage.locator('.vue-flow__node-network')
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
  const mobileNodes = mobileStage.locator('.vue-flow__node-network')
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

test('V0.3 拓扑可读性：分区、标签避让、缩放与窄屏聚焦', async ({ page }) => {
  const external = trackExternalRequests(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/learn/l1-ping-path')
  await expect(page.locator('h1.course-title')).toContainText('Ping')

  const stage = page.locator('.canvas-stage')
  const nodes = stage.locator('.vue-flow__node-network')
  await expect(nodes).toHaveCount(6)
  const zoneCount = await stage.locator('.netops-zone-wrapper').count()
  expect(zoneCount, `l1-ping-path 分区数量：${zoneCount}`).toBeGreaterThanOrEqual(2)
  await page.waitForTimeout(600)

  const nodeBoxes = await nodes.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    }),
  )
  const labelBoxes = await stage.locator('.vue-flow__edge-text').evaluateAll((elements) =>
    elements
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          text: (element.textContent ?? '').trim(),
        }
      })
      .filter((box) => box.width > 0 && box.height > 0),
  )
  for (const label of labelBoxes) {
    for (const box of nodeBoxes) {
      const overlapX =
        Math.min(label.x + label.width, box.x + box.width) - Math.max(label.x, box.x)
      const overlapY =
        Math.min(label.y + label.height, box.y + box.height) - Math.max(label.y, box.y)
      expect(
        overlapX > 1 && overlapY > 1,
        `边标签“${label.text}”与节点相交：${JSON.stringify({ label, box })}`,
      ).toBe(false)
    }
  }
  const widths = nodeBoxes.map((box) => box.width)
  expect(Math.min(...widths), `1440 节点宽度：${widths.join(',')}`).toBeGreaterThanOrEqual(125)
  console.log(
    `[readability] zones=${zoneCount} visibleLabels=${labelBoxes.map((box) => box.text).join('|')} nodeWidths=${widths.join(',')}`,
  )

  const beforeZoomBox = await nodes.first().boundingBox()
  expect(beforeZoomBox).not.toBeNull()
  await page.getByRole('button', { name: '放大拓扑' }).click()
  await page.waitForTimeout(300)
  const zoomedInBox = await nodes.first().boundingBox()
  expect(zoomedInBox).not.toBeNull()
  expect(zoomedInBox!.width, '点击放大拓扑后节点宽度应增大').toBeGreaterThan(beforeZoomBox!.width)

  await page.getByRole('button', { name: '缩小拓扑' }).click()
  await page.waitForTimeout(300)
  const zoomedOutBox = await nodes.first().boundingBox()
  expect(zoomedOutBox).not.toBeNull()
  expect(zoomedOutBox!.width, '点击缩小拓扑后节点宽度应减小').toBeLessThan(zoomedInBox!.width)
  console.log(
    `[readability] zoomWidths before=${beforeZoomBox!.width} in=${zoomedInBox!.width} out=${zoomedOutBox!.width}`,
  )

  await expect(page.locator('.canvas-stage .netops-flow-toolbar')).toHaveCount(0)
  await page.getByRole('button', { name: '全屏看图' }).click()
  const dialog = page.getByRole('dialog', { name: '一次 Ping 的完整旅程' })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.flow-zoom')).toBeVisible()
  await expect(dialog.locator('.flow-zoom')).toContainText('%')
  await page.waitForTimeout(400)
  const toolbarBox = await dialog.locator('.netops-flow-toolbar').boundingBox()
  const footerBox = await dialog.locator('.course-lightbox-foot').boundingBox()
  expect(toolbarBox).not.toBeNull()
  expect(footerBox).not.toBeNull()
  const toolbarFooterOverlapX =
    Math.min(toolbarBox!.x + toolbarBox!.width, footerBox!.x + footerBox!.width) -
    Math.max(toolbarBox!.x, footerBox!.x)
  const toolbarFooterOverlapY =
    Math.min(toolbarBox!.y + toolbarBox!.height, footerBox!.y + footerBox!.height) -
    Math.max(toolbarBox!.y, footerBox!.y)
  expect(
    toolbarFooterOverlapX > 0 && toolbarFooterOverlapY > 0,
    `全屏工具与 footer 重叠：${JSON.stringify({ toolbarBox, footerBox })}`,
  ).toBe(false)
  await expect(page.locator('.canvas-stage .netops-flow-toolbar')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload()
  await expect(nodes).toHaveCount(6)
  await page.waitForTimeout(600)
  const stageBox1280 = await stage.boundingBox()
  expect(stageBox1280).not.toBeNull()
  const boxes1280 = await nodes.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    }),
  )
  for (const [index, box] of boxes1280.entries()) {
    expect(box.x, `1280 节点 ${index} 左边界不应为负且应在画布内`).toBeGreaterThanOrEqual(
      stageBox1280!.x - 1,
    )
    expect(box.x + box.width, `1280 节点 ${index} 右边界应在画布内`).toBeLessThanOrEqual(
      stageBox1280!.x + stageBox1280!.width + 1,
    )
    expect(box.y, `1280 节点 ${index} 上边界应在画布内`).toBeGreaterThanOrEqual(
      stageBox1280!.y - 1,
    )
    expect(box.y + box.height, `1280 节点 ${index} 下边界应在画布内`).toBeLessThanOrEqual(
      stageBox1280!.y + stageBox1280!.height + 1,
    )
  }
  console.log(
    `[readability] desktop1280 stage=${JSON.stringify(stageBox1280)} nodeWidths=${boxes1280.map((box) => box.width).join(',')}`,
  )

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/learn/l4-mpls-vpn')
  await expect(page).toHaveURL(/#\/learn\/l4-mpls-vpn$/)
  await expect(page.locator('h1.course-title')).toContainText('租户')
  const mobileStage = page.locator('.canvas-stage')
  const focusedNodes = mobileStage.locator('.vue-flow__node-network:has(.network-node.is-active)')
  await expect(focusedNodes).toHaveCount(7)
  await expect
    .poll(
      async () => {
        const box = await focusedNodes.first().boundingBox()
        return box?.width ?? 0
      },
      { message: '390x844 下当前聚焦节点宽度应达到 110px' },
    )
    .toBeGreaterThanOrEqual(110)
  const mobileOverflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(
    mobileOverflow.scrollWidth,
    `移动端不应横向溢出：${JSON.stringify(mobileOverflow)}`,
  ).toBeLessThanOrEqual(mobileOverflow.innerWidth + 1)
  const focusStep = page.locator('button[title="聚焦本步"]')
  await expect(focusStep).toBeVisible()
  await focusStep.click()
  await expect
    .poll(
      async () => {
        const box = await focusedNodes.first().boundingBox()
        return box?.width ?? 0
      },
      { message: '点击聚焦本步后当前聚焦节点宽度仍应达到 110px' },
    )
    .toBeGreaterThanOrEqual(110)
  const mobileWidths = await focusedNodes.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().width),
  )
  console.log(
    `[readability] mobile390 mpls focusedWidths=${mobileWidths.join(',')} min=${Math.min(...mobileWidths)}`,
  )

  const readabilityCourses = [
    'l1-ping-path',
    'l2-vlan-trunk',
    'l3-ospf-convergence',
    'l4-mpls-vpn',
  ] as const
  let totalLabels = 0
  let totalOverlaps = 0
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    let viewportLabels = 0
    let viewportOverlaps = 0
    for (const courseId of readabilityCourses) {
      await page.goto(`/#/learn/${courseId}`)
      await expect(page.locator('h1.course-title')).toBeVisible()
      const sweepStage = page.locator('.canvas-stage')
      const sweepNodes = sweepStage.locator('.vue-flow__node-network')
      await expect(sweepNodes.first()).toBeVisible()
      await page.waitForTimeout(600)
      const sweepNodeBoxes = await sweepNodes.evaluateAll((elements) =>
        elements.map((element) => {
          const rect = element.getBoundingClientRect()
          return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
        }),
      )
      const sweepLabelBoxes = await sweepStage
        .locator('.vue-flow__edge-text')
        .evaluateAll((elements) =>
          elements
            .map((element) => {
              const rect = element.getBoundingClientRect()
              return {
                x: rect.x,
                y: rect.y,
                width: rect.width,
                height: rect.height,
                text: (element.textContent ?? '').trim(),
              }
            })
            .filter((box) => box.width > 0 && box.height > 0),
        )
      const overlaps: Array<{ label: string; nodeIndex: number }> = []
      for (const label of sweepLabelBoxes) {
        const labelIndex = sweepNodeBoxes.findIndex((box) => {
          const overlapX =
            Math.min(label.x + label.width, box.x + box.width) - Math.max(label.x, box.x)
          const overlapY =
            Math.min(label.y + label.height, box.y + box.height) - Math.max(label.y, box.y)
          return overlapX > 1 && overlapY > 1
        })
        if (labelIndex >= 0) {
          overlaps.push({ label: label.text, nodeIndex: labelIndex })
        }
      }
      expect(
        overlaps,
        `${courseId} ${viewport.width}×${viewport.height} 边标签与节点相交：${JSON.stringify(overlaps)}`,
      ).toEqual([])
      viewportLabels += sweepLabelBoxes.length
      viewportOverlaps += overlaps.length
      console.log(
        `[readability] ${courseId} ${viewport.width}x${viewport.height} labels=${sweepLabelBoxes.length} overlaps=${overlaps.length}`,
      )
    }
    totalLabels += viewportLabels
    totalOverlaps += viewportOverlaps
    console.log(
      `[readability] ${viewport.width}x${viewport.height} labels=${viewportLabels} overlaps=${viewportOverlaps}`,
    )
    expect(viewportOverlaps, `${viewport.width}×${viewport.height} 标签重叠数应为 0`).toBe(0)
  }
  console.log(`[readability] sweep totalLabels=${totalLabels} overlaps=${totalOverlaps}`)
  expect(totalOverlaps, '四门课程 × 两种分辨率标签重叠总数应为 0').toBe(0)

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('MPLS P1 回归：实验含 /25、.200、PE-1 G0/0/1 与 RT 65000:2，挑战第 2 题为开放题', async ({ page }) => {
  const external = trackExternalRequests(page)
  await page.goto('/#/learn/l4-mpls-vpn')
  await expect(page.locator('h1.course-title')).toContainText('租户')

  await page.getByRole('tab', { name: '外部实验' }).click()
  const detail = page.locator('.detail-panel')
  await expect(detail).toContainText('198.51.100.0/25')
  await expect(detail).toContainText('198.51.100.200/32')
  await expect(detail).toContainText('PE-1 G0/0/1')
  await expect(detail).toContainText('RT 65000:2')
  await expect(detail).not.toContainText('ping -a 192.0.2.10 192.0.2.20')

  await page.getByRole('tab', { name: '挑战' }).click()
  const challenges = page.locator('.challenge-card')
  await expect(challenges).toHaveCount(2)
  const firstChallenge = challenges.first()
  const correctOption = firstChallenge.locator('.challenge-option').filter({ hasText: 'PE-2 两个 VRF' })
  await expect(correctOption).toBeVisible()
  await expect(correctOption).toContainText('VPN-A')
  await expect(correctOption).toContainText('VPN-B')
  await expect(correctOption).toContainText('RD/RT/下一跳')

  const secondChallenge = challenges.nth(1)
  await expect(secondChallenge.locator('.challenge-kind')).toContainText('开放题')
  await expect(secondChallenge.locator('.challenge-hint')).toContainText('RT 65000:2')
  await expect(secondChallenge.locator('.challenge-option')).toHaveCount(0)

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('V0.4 企业路径与新课程', async ({ page }) => {
  const external = trackExternalRequests(page)
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.goto('/#/courses')
  await expect(page.locator('.course-card')).toHaveCount(18)

  await page.goto('/')
  await expect(page.locator('body')).toContainText('企业实战：选路、双出口与边界')

  await page.goto('/#/learn/l3-bgp-basics')
  await expect(page.locator('h1.course-title')).toContainText('BGP')
  await expect(page.locator('.workbench-nav .nav-button')).toHaveCount(6)
  await page.getByRole('tab', { name: '外部实验' }).click()
  const bgpDetail = page.locator('.detail-panel')
  await expect(bgpDetail).toContainText('AS 65010')
  await expect(bgpDetail).toContainText('route-policy')
  await expect(bgpDetail).toContainText('display bgp peer')

  await page.getByRole('tab', { name: '挑战' }).click()
  const bgpChallenges = page.locator('.challenge-card')
  await expect(bgpChallenges).toHaveCount(2)
  await expect(bgpChallenges.first().locator('.challenge-option').first()).toBeVisible()
  await expect(bgpChallenges.nth(1).locator('.challenge-kind')).toContainText('开放题')
  await expect(bgpChallenges.nth(1).locator('.challenge-option')).toHaveCount(0)

  const newCourses = [
    { id: 'l4-wan-dual-uplink', keyword: '备链路' },
    { id: 'l4-ha-security', keyword: '主设备' },
    { id: 'l4-firewall-acl', keyword: 'permit' },
  ] as const
  for (const course of newCourses) {
    await page.goto(`/#/learn/${course.id}`)
    await expect(page.locator('h1.course-title')).toContainText(course.keyword)
    await page.getByRole('tab', { name: '外部实验' }).click()
    await expect(page.locator('.detail-panel')).toBeVisible()
    await expect(page.getByRole('tab', { name: '外部实验' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  }

  await page.goto('/#/learn/l4-ha-security')
  await expect(page.locator('h1.course-title')).toContainText('主设备')
  await page.getByRole('tab', { name: '外部实验' }).click()
  const haDetail = page.locator('.detail-panel')
  await expect(haDetail).toContainText('203.0.113.3/29')
  await expect(haDetail).toContainText('192.0.2.20/24')
  await expect(haDetail).toContainText('同网段对照')
  await expect(haDetail).toContainText('G0/0/0')
  await expect(haDetail).toContainText('G0/0/1')
  await expect(haDetail).toContainText('Track')
  await expect(haDetail).toContainText('手工删除 via .1')
  await expect(haDetail).not.toContainText('AR 同步 TCP')

  await page.getByRole('tab', { name: '挑战' }).click()
  const haChallenges = page.locator('.challenge-card')
  await expect(haChallenges).toHaveCount(2)
  await expect(haChallenges.nth(1).locator('.challenge-kind')).toContainText('开放题')
  await expect(haChallenges.nth(1).locator('.challenge-option')).toHaveCount(0)

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('V0.5 运维观测课程巡检（Chromium）', async ({ page }) => {
  const external = trackExternalRequests(page)
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.goto('/#/courses')
  await expect(page.locator('.course-card')).toHaveCount(18)

  const courseCases = [
    {
      id: 'l3-ipv6-dual-stack',
      questionKeyword: 'IPv6',
      labKeywords: ['2001:db8:10::/64', 'display ipv6 interface'],
    },
    {
      id: 'l4-network-management',
      questionKeyword: '设备失联',
      labKeywords: ['SNMP', '1.3.6.1.2.1.1.3.0'],
    },
    {
      id: 'l2-loop-stp',
      questionKeyword: '广播风暴',
      labKeywords: ['RSTP', 'display stp', 'priority 4096'],
    },
    {
      id: 'l5-observability',
      questionKeyword: '监控平台看不到流量',
      labKeywords: ['observe-port', 'port-mirroring'],
    },
  ] as const

  for (const course of courseCases) {
    await page.goto(`/#/learn/${course.id}`)
    await expect(page.locator('h1.course-title')).toContainText(course.questionKeyword)
    await expect(page.locator('.workbench-nav .nav-button')).toHaveCount(6)
    await page.getByRole('tab', { name: '外部实验' }).click()
    await expect(page.getByRole('tab', { name: '外部实验' })).toHaveAttribute('aria-selected', 'true')
    const detailPanel = page.locator('.detail-panel')
    await expect(detailPanel).toBeVisible()
    for (const keyword of course.labKeywords) {
      await expect(detailPanel).toContainText(keyword)
    }

    await page.getByRole('tab', { name: '挑战' }).click()
    const challenges = page.locator('.challenge-card')
    await expect(challenges).toHaveCount(2)
    await expect(challenges.first().locator('.challenge-option').first()).toBeVisible()
    await expect(challenges.nth(1).locator('.challenge-kind')).toContainText('开放题')
    await expect(challenges.nth(1).locator('.challenge-option')).toHaveCount(0)
  }

  expect(external, `页面不应访问外部网络：${external.join(', ')}`).toEqual([])
})

test('首页新会话默认深色主题（1440x1000）', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.screenshot({ path: 'test-results/visual-home-dark.png' })
})