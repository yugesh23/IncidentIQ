import { expect, test } from '@playwright/test'

test.describe('IncidentIQ Complete E2E Acceptance Suite', () => {
  test('completes 9-step Memory Impact Lab walkthrough and persists state across page reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Resolve faster\. Remember everything\./i }),
    ).toBeVisible()

    // Ensure no legacy Nexus text appears in rendered UI
    const landingText = await page.locator('body').innerText()
    expect(landingText).not.toMatch(/nexus/i)

    // Launch Memory Impact Lab
    await page.getByRole('link', { name: /Launch Interactive Demo/i }).first().click()
    await expect(page).toHaveURL(/\/demo/)
    await expect(page.getByText(/Guided Judge Demonstration/i)).toBeVisible()

    // Run through all 9 steps
    await page.getByRole('button', { name: /Trigger Controlled Failure/i }).click()
    await expect(page.getByText(/Step 2 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Investigate \(Memory Disabled\)/i }).click()
    await expect(page.getByText(/Step 3 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Record Failed Attempt/i }).click()
    await expect(page.getByText(/Step 4 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Verify Successful Resolution/i }).click()
    await expect(page.getByText(/Step 5 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Retain Confirmed Learning/i }).click()
    await expect(page.getByText(/Step 6 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Trigger Similar Incident/i }).click()
    await expect(page.getByText(/Step 7 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Investigate \(Memory Enabled\)/i }).click()
    await expect(page.getByText(/Step 8 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Complete Comparison Review/i }).click()
    await expect(page.getByText(/Step 9 of 9/i)).toBeVisible()

    await page.getByRole('button', { name: /Generate Postmortem Report/i }).click()
    await expect(page.getByText(/Walkthrough Complete!/i)).toBeVisible()

    // Reload browser and verify localStorage persisted the 8 verified memories
    await page.getByRole('link', { name: /Memory Bank/i }).click()
    await expect(page).toHaveURL(/\/app\/memory/)
    await page.reload()
    await expect(page.getByTestId('memory-count')).toHaveText('8')
  })

  test('verifies incident creation validation, analytics filters, dependency map, and responsive viewports', async ({
    page,
  }) => {
    // 1. Desktop 1366x768 check across Command Center, Incidents, Investigator, Services, Analytics
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto('/app/dashboard')
    await expect(page.getByTestId('kpi-active')).toHaveText('3')

    // Click Active Incidents KPI -> filtered Incidents page
    await page.getByRole('button', { name: /Active Incidents/i }).click()
    await expect(page).toHaveURL(/\/app\/incidents\?filter=active/)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)

    // Incident creation form validation check
    await page.getByRole('link', { name: /Create Incident/i }).click()
    await expect(page).toHaveURL(/\/app\/incidents\/new/)
    await page.getByRole('button', { name: /Create Incident/i }).click()
    await expect(page.getByText(/Provide a concise incident title/i)).toBeVisible()

    // AI Investigator check
    await page.getByRole('link', { name: 'AI Investigator' }).click()
    await expect(page).toHaveURL(/\/app\/investigate\//)
    await expect(page.getByText(/STAGE 01/i)).toBeVisible()
    await expect(page.getByText(/Verify Recovery & Retain Learning/i)).toBeVisible()

    // Analytics chronological + filter check
    await page.getByRole('link', { name: 'Analytics' }).click()
    await expect(page).toHaveURL(/\/app\/analytics/)
    await expect(page.getByText(/Chronological Incident Volume/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /Export CSV/i })).toBeVisible()

    // Services dependency map check via More Tools
    await page.getByRole('button', { name: /More Tools/i }).click()
    await page.getByRole('link', { name: 'Services' }).click()
    await expect(page).toHaveURL(/\/app\/services/)
    await expect(page.getByText(/Service Dependency Map/i)).toBeVisible()

    // Tablet 768x1024 zero overflow
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/app/incidents')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)

    // Mobile 390x844 zero overflow
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/app/comparison')
    await expect(page.getByRole('heading', { name: 'Without Memory' })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)
  })
})
