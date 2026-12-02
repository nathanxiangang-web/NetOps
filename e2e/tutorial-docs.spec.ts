import { expect, test } from '@playwright/test'

test('教程文档菜单可访问独立教程并返回 NetOps', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '教程文档' }).click()
  await expect(page).toHaveURL(/\/network-architecture-course\/index\.html$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/从网络工程师\s*到\s*网络架构师/)
  await expect(page.locator('.project-card')).toHaveCount(10)

  await page.getByRole('link', { name: '开始第一课' }).click()
  await expect(page).toHaveURL(/\/network-architecture-course\/lessons\/01\.html$/)
  await page.getByRole('button', { name: '标记完成' }).click()
  await expect(page.getByRole('button', { name: '已完成 · 可撤销' })).toBeVisible()
  await page.getByRole('link', { name: '返回 NetOps' }).click()
  await expect(page.getByRole('link', { name: '教程文档' })).toBeVisible()
})
