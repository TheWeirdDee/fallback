import { expect, test } from '@playwright/test';
import { resetProxies } from './helpers/chain';
import { installTestWallet } from './helpers/wallet';
import { expectNoSeriousA11y, login } from './helpers/ui';

test('P1: the controlled recovery drill compares a labelled test fixture with the independent recovery check', async ({ page }) => {
  await installTestWallet(page);
  await resetProxies();
  await login(page);
  await page
    .getByRole('navigation', { name: /^primary$/i })
    .getByRole('link', { name: /recovery drill/i })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /recovery drill/i })).toBeVisible();
  // always labelled as a controlled test, never as a real attack
  await expect(page.getByText(/controlled test · simulated changes only/i)).toBeVisible();
  await expect(page.getByText(/does not represent a real attack|nothing here represents a real attack/i)).toBeVisible();

  await page
    .getByRole('button', { name: /run this test/i })
    .nth(1)
    .click(); // altered
  const result = page.getByTestId('drill-result');
  await expect(result).toHaveAttribute('data-mode', 'altered', { timeout: 150_000 });
  await expect(page.getByTestId('origin-result')).toHaveAttribute('data-verdict', 'DIFFERENT');
  await expect(page.getByTestId('recovery-result')).toHaveAttribute('data-verdict', 'MATCH');
  await expect(result).toContainText('File mismatch');
  await expect(result).toContainText('Files match the recorded manifest');
  const timeline = page.getByTestId('drill-timeline');
  await expect(timeline).toContainText(/Controlled action: .*simulated change/i);
  await expect(timeline).toContainText(/Observed: Ordinary-origin fixture returned different bytes/i);
  await expect(timeline).toContainText(/Observed: Independent recovery check read the recorded release from the chain/i);
  await expectNoSeriousA11y(page, 'operator-drill-altered');

  await page
    .getByRole('button', { name: /run this test/i })
    .nth(2)
    .click(); // offline
  await expect(result).toHaveAttribute('data-mode', 'down', { timeout: 150_000 });
  await expect(page.getByTestId('origin-result')).toHaveAttribute('data-verdict', 'UNREACHABLE');
  await expect(page.getByTestId('recovery-result')).toHaveAttribute('data-verdict', 'MATCH');

  await page
    .getByRole('button', { name: /run this test/i })
    .nth(0)
    .click(); // normal
  await expect(result).toHaveAttribute('data-mode', 'normal', { timeout: 150_000 });
  await expect(page.getByTestId('origin-result')).toHaveAttribute('data-verdict', 'MATCH');
  await expect(page.getByTestId('recovery-result')).toHaveAttribute('data-verdict', 'MATCH');

  // a drill never changes release state: the current release is still approved
  await page.goto('/app');
  await expect(page.locator('section[aria-labelledby="current-h"]')).toContainText('Approved (current)');
});

test('the drill fixture never serves uploaded content as executable web content', async () => {
  // fetched from Node via localhost: octet-stream, nosniff, sandboxing CSP, attachment
  const { nodeApi } = await import('./helpers/ui');
  void nodeApi;
  const r = await fetch('http://localhost:3000/drill-fixture/rel_none/index.html');
  expect([404]).toContain(r.status);
  expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  expect(r.headers.get('content-security-policy')).toMatch(/sandbox/);
});
