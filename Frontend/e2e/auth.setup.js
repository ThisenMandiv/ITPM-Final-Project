import { test as setup, expect } from '@playwright/test';

const authFile = 'e2e/.auth/user.json';
const adminAuthFile = 'e2e/.auth/admin.json';

// Regular user authentication
setup('authenticate as user', async ({ page }) => {
  await page.goto('/login');
  
  // Fill in login credentials - adjust selectors based on your actual login form
  await page.fill('input[type="email"], input[name="email"]', 'testuser@example.com');
  await page.fill('input[type="password"], input[name="password"]', 'testpassword123');
  
  // Click login button
  await page.click('button[type="submit"]');
  
  // Wait for navigation to complete
  await page.waitForURL('/', { timeout: 10000 });
  
  // Verify we're logged in by checking for user-specific elements
  await expect(page.locator('text=Logout, button:has-text("Logout"), [data-testid="user-menu"]')).toBeVisible({ timeout: 10000 });
  
  // Save authentication state
  await page.context().storageState({ path: authFile });
});

// Admin authentication
setup('authenticate as admin', async ({ page }) => {
  await page.goto('/login');
  
  // Fill in admin login credentials
  await page.fill('input[type="email"], input[name="email"]', 'admin@example.com');
  await page.fill('input[type="password"], input[name="password"]', 'adminpassword123');
  
  // Click login button
  await page.click('button[type="submit"]');
  
  // Wait for navigation to admin dashboard
  await page.waitForURL('/admin-dashboard', { timeout: 10000 });
  
  // Verify admin access
  await expect(page.locator('text=Admin Dashboard, h1:has-text("Admin")')).toBeVisible({ timeout: 10000 });
  
  // Save authentication state
  await page.context().storageState({ path: adminAuthFile });
});
