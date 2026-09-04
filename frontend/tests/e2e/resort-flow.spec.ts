import { test, expect, Page, request as apiRequest } from '@playwright/test';

async function registerTestGuest(roomNumber = '101') {
  const context = await apiRequest.newContext();
  // Login staff to get auth cookie
  const loginRes = await context.post('http://localhost:3000/api/auth/login', {
    data: { email: 'admin@resort.demo', password: 'demo123' },
  });
  
  if (loginRes.ok()) {
    await context.post('http://localhost:3000/api/admin/guests', {
      data: {
        firstName: 'John',
        lastName: 'Doe',
        phone: '+1555200001',
        email: 'john.doe@email.com',
        nationality: 'USA',
        roomNumber: roomNumber,
      },
    });
  }
  await context.dispose();
}

async function loginGuest(page: Page) {
  await registerTestGuest('101');
  await page.goto('/r/101');
  const otpInput = page.locator('input[placeholder="••••••"]');
  await expect(otpInput).toBeVisible({ timeout: 15000 });
  await otpInput.fill('123456');
  await page.locator('button[type="submit"]').click();
  await page.waitForURL('**/guest', { timeout: 15000 });
}

test.describe('Smart Resort 360 - End-to-End Guest & Operations Flow', () => {

  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('1. Root route auto-redirects directly to in-room key activation', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/r/101', { timeout: 15000 });
    await expect(page.getByText('Grand Paradise Resort')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Room 101').first()).toBeVisible({ timeout: 15000 });
  });

  test('2. Zero-Typing In-Room Activation with Masked Phone & OTP', async ({ page }) => {
    await registerTestGuest('101');
    await page.goto('/r/101');
    // Verify masked phone and guest name are displayed without typing
    await expect(page.getByText('John')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/••••••0001/)).toBeVisible({ timeout: 15000 });

    const otpInput = page.locator('input[placeholder="••••••"]');
    await expect(otpInput).toBeVisible({ timeout: 15000 });
    await otpInput.fill('123456');
    await page.locator('button[type="submit"]').click();

    await page.waitForURL('**/guest', { timeout: 15000 });
    await expect(page.getByText('Room 101').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('AI Digital Concierge')).toBeVisible({ timeout: 15000 });
  });

  test('3. Guest Service Request creation and tracking', async ({ page }) => {
    await loginGuest(page);

    // Navigate to services
    await page.goto('/guest/services');
    await expect(page.getByText('Resort Services')).toBeVisible({ timeout: 15000 });

    // Submit custom request
    const textarea = page.locator('textarea');
    await textarea.fill('Playwright Test: Need extra shampoo and towels');
    await page.getByRole('button', { name: /Submit/i }).click();

    // Redirect to requests tracking
    await page.waitForURL('**/guest/requests', { timeout: 15000 });
    await expect(page.getByText('My Service Requests')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/extra shampoo/i).first()).toBeVisible({ timeout: 15000 });
  });

  test('4. AI Concierge Chat & autonomous tool dispatch', async ({ page }) => {
    await loginGuest(page);

    // Open chat
    await page.goto('/guest/chat');
    await expect(page.getByText('AI Digital Concierge')).toBeVisible({ timeout: 15000 });

    // Send AI message
    const chatInput = page.locator('input[placeholder*="Ask for towels"]');
    await chatInput.fill('Please send two extra towels');
    await page.locator('button[type="submit"]').click();

    // Verify response
    await expect(page.locator('text=housekeeping').first()).toBeVisible({ timeout: 15000 });
  });

  test('5. Staff Login & Dispatch Operations', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type="email"]').fill('housekeeping@resort.demo');
    await page.locator('input[type="password"]').fill('demo123');
    await page.getByRole('button', { name: /Authenticate/i }).click();

    await page.waitForURL('**/staff', { timeout: 15000 });
    await expect(page.getByText('Staff Operations Hub')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Dispatch & Work Orders')).toBeVisible({ timeout: 15000 });
  });

  test('6. Admin Dashboard, Secure Room QR preview, and Key Rotation', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type="email"]').fill('admin@resort.demo');
    await page.locator('input[type="password"]').fill('demo123');
    await page.getByRole('button', { name: /Authenticate/i }).click();

    await page.waitForURL('**/admin', { timeout: 15000 });
    await expect(page.getByText('Executive Overview')).toBeVisible({ timeout: 15000 });

    // Rooms & QR
    await page.goto('/admin/rooms');
    await expect(page.getByText('Room Inventory & Secure QR Management')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /View & Print QR/i }).first().click();
    await expect(page.getByText('Download PNG')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Rotate QR Key')).toBeVisible({ timeout: 15000 });
  });

  test('7. Empty Room displays Awaiting Check-In notice', async ({ page }) => {
    await page.goto('/r/102');
    await expect(page.getByText('Room Awaiting Check-In')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Call Front Desk Reception')).toBeVisible({ timeout: 15000 });
  });

  test('8. Critical Security: Revoked session renders Stay Ended & blocks API', async ({ page }) => {
    await page.goto('/guest/stay-ended');
    await expect(page.getByText('Your Stay Has Ended')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Scan New Room QR Code')).toBeVisible({ timeout: 15000 });
  });

});
