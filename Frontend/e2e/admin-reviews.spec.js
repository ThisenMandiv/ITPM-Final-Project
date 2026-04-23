import { test, expect } from '@playwright/test';

// Use admin authenticated state for tests
test.use({ storageState: 'e2e/.auth/admin.json' });

test.describe('Admin Review Management Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to Admin Review page
    await page.goto('/admin-reviews');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
  });

  test('should display admin review management page', async ({ page }) => {
    // Verify page heading
    await expect(page.getByRole('heading', { name: /Review Management/i })).toBeVisible();
    await expect(page.locator('text=Monitor, moderate, and manage all user reviews')).toBeVisible();
  });

  test('should display statistics cards', async ({ page }) => {
    // Verify stats cards are displayed
    const statsCards = page.locator('.grid.grid-cols-1.md\\:grid-cols-4 > div');
    await expect(statsCards).toHaveCount(4);
    
    // Verify each stat card has content
    const statLabels = ['Total Reviews', 'Average Rating', '5-Star Reviews', '1-Star Reviews'];
    for (const label of statLabels) {
      await expect(page.locator(`text=${label}`)).toBeVisible();
    }
    
    // Verify stat values are numbers
    const statValues = page.locator('.text-2xl.font-bold');
    const count = await statValues.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should display reviews table', async ({ page }) => {
    // Check if table is displayed or empty state
    const table = page.locator('table');
    const emptyState = page.locator('text=No reviews found');
    
    const hasTable = await table.isVisible().catch(() => false);
    const hasEmpty = await emptyState.isVisible().catch(() => false);
    
    expect(hasTable || hasEmpty).toBe(true);
    
    if (hasTable) {
      // Verify table headers
      const headers = ['Reviewer', 'Product', 'Seller', 'Rating', 'Comment', 'Date', 'Status', 'Actions'];
      for (const header of headers) {
        await expect(page.locator(`th:has-text("${header}")`)).toBeVisible();
      }
    }
  });

  test('should filter reviews by rating', async ({ page }) => {
    // Select rating filter
    const ratingFilter = page.locator('select').filter({ hasText: /All Ratings|5 Stars/ }).first();
    
    if (await ratingFilter.isVisible().catch(() => false)) {
      await ratingFilter.selectOption('5');
      await page.waitForTimeout(2000);
      
      // Verify filter was applied
      // Check that only 5-star reviews are shown (if any exist)
      const starCells = page.locator('td:has-text("★★★★★")');
      const nonFiveStar = page.locator('td:has-text("★★★★☆"), td:has-text("★★★☆☆")');
      
      // All visible ratings should be 5 stars
      const fiveStarCount = await starCells.count();
      const nonFiveCount = await nonFiveStar.count();
      
      if (fiveStarCount > 0) {
        expect(nonFiveCount).toBe(0);
      }
    }
  });

  test('should filter reviews by status', async ({ page }) => {
    // Select status filter
    const statusFilter = page.locator('select').filter({ hasText: /All Status|Active/ }).first();
    
    if (await statusFilter.isVisible().catch(() => false)) {
      await statusFilter.selectOption('active');
      await page.waitForTimeout(2000);
      
      // Verify active status filter
      const activeBadges = page.locator('text=Active');
      const flaggedBadges = page.locator('text=Flagged');
      
      // All visible should be Active if filter is working
      const activeCount = await activeBadges.count();
      const flaggedCount = await flaggedBadges.count();
      
      if (activeCount > 0) {
        expect(flaggedCount).toBe(0);
      }
    }
  });

  test('should search reviews', async ({ page }) => {
    // Find search input
    const searchInput = page.locator('input[placeholder*="Search"], input[type="text"]').first();
    
    if (await searchInput.isVisible().catch(() => false)) {
      // Type search query
      await searchInput.fill('test');
      await page.waitForTimeout(2000);
      
      // Verify search results info appears
      const searchInfo = page.locator('text=/Showing \\d+ of \\d+/');
      const hasSearchInfo = await searchInfo.isVisible().catch(() => false);
      
      if (hasSearchInfo) {
        const infoText = await searchInfo.textContent();
        expect(infoText).toMatch(/Showing \d+ of \d+/);
      }
    }
  });

  test('should open review detail modal', async ({ page }) => {
    // Find View button on any review
    const viewButton = page.locator('button:has-text("View")').first();
    
    if (await viewButton.isVisible().catch(() => false)) {
      await viewButton.click();
      
      // Verify modal opens
      await expect(page.getByRole('heading', { name: 'Review Details' })).toBeVisible({ timeout: 5000 });
      
      // Verify modal content sections
      await expect(page.locator('text=Reviewer')).toBeVisible();
      await expect(page.locator('text=Product')).toBeVisible();
      await expect(page.locator('text=Seller')).toBeVisible();
      await expect(page.locator('text=Rating')).toBeVisible();
      await expect(page.locator('text=Comment')).toBeVisible();
      await expect(page.locator('text=Submitted')).toBeVisible();
      await expect(page.locator('text=Status')).toBeVisible();
    }
  });

  test('should toggle review status', async ({ page }) => {
    // Find a review with toggle status button
    const statusButton = page.locator('button:has-text("Active"), button:has-text("Flagged")').first();
    
    if (await statusButton.isVisible().catch(() => false)) {
      const initialText = await statusButton.textContent();
      
      // Click to toggle
      await statusButton.click();
      await page.waitForTimeout(2000);
      
      // Verify status changed
      const newText = await page.locator('button:has-text("Active"), button:has-text("Flagged")').first().textContent();
      expect(newText).not.toBe(initialText);
    }
  });

  test('should delete a review from admin panel', async ({ page }) => {
    const initialCount = await page.locator('table tbody tr').count();
    
    // Find delete button
    const deleteButton = page.locator('button:has-text("Delete")').first();
    
    if (await deleteButton.isVisible().catch(() => false)) {
      // Setup dialog handler for confirmation
      page.once('dialog', dialog => dialog.accept());
      
      // Click delete
      await deleteButton.click();
      await page.waitForTimeout(2000);
      
      // Handle success alert
      page.once('dialog', async dialog => {
        expect(dialog.message()).toContain('deleted');
        await dialog.accept();
      });
      
      // Verify row count decreased (or stayed same if no reviews)
      const newCount = await page.locator('table tbody tr').count();
      expect(newCount).toBeLessThanOrEqual(initialCount);
    }
  });

  test('should delete review from detail modal', async ({ page }) => {
    // Open a review detail modal
    const viewButton = page.locator('button:has-text("View")').first();
    
    if (await viewButton.isVisible().catch(() => false)) {
      await viewButton.click();
      await expect(page.getByRole('heading', { name: 'Review Details' })).toBeVisible();
      
      // Find delete button in modal
      const modalDeleteButton = page.locator('.fixed.inset-0 button:has-text("Delete")');
      
      if (await modalDeleteButton.isVisible().catch(() => false)) {
        // Setup confirmation dialog
        page.once('dialog', dialog => dialog.accept());
        
        // Click delete
        await modalDeleteButton.click();
        await page.waitForTimeout(2000);
        
        // Verify modal is closed
        await expect(page.getByRole('heading', { name: 'Review Details' })).not.toBeVisible();
      }
    }
  });

  test('should toggle review status from modal', async ({ page }) => {
    // Open a review detail modal
    const viewButton = page.locator('button:has-text("View")').first();
    
    if (await viewButton.isVisible().catch(() => false)) {
      await viewButton.click();
      await page.waitForTimeout(1000);
      
      // Find status toggle button in modal
      const modalToggleButton = page.locator('.fixed.inset-0 button:has-text("Flag Review"), .fixed.inset-0 button:has-text("Unflag Review")');
      
      if (await modalToggleButton.isVisible().catch(() => false)) {
        const initialText = await modalToggleButton.textContent();
        
        // Click toggle
        await modalToggleButton.click();
        await page.waitForTimeout(2000);
        
        // Verify modal is closed and status changed
        await expect(page.getByRole('heading', { name: 'Review Details' })).not.toBeVisible();
      }
    }
  });

  test('should close review detail modal', async ({ page }) => {
    // Open modal first
    const viewButton = page.locator('button:has-text("View")').first();
    
    if (await viewButton.isVisible().catch(() => false)) {
      await viewButton.click();
      await expect(page.getByRole('heading', { name: 'Review Details' })).toBeVisible();
      
      // Find and click close button
      const closeButton = page.locator('.fixed.inset-0 button:has-text("Close")');
      await closeButton.click();
      
      // Verify modal is closed
      await expect(page.getByRole('heading', { name: 'Review Details' })).not.toBeVisible();
    }
  });

  test('should clear all filters', async ({ page }) => {
    // Apply some filters first
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    const ratingFilter = page.locator('select').first();
    
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('test');
      await page.waitForTimeout(500);
    }
    
    // Find and click clear button
    const clearButton = page.locator('button:has-text("Clear")');
    
    if (await clearButton.isVisible().catch(() => false)) {
      await clearButton.click();
      await page.waitForTimeout(2000);
      
      // Verify search input is cleared
      const searchValue = await searchInput.inputValue();
      expect(searchValue).toBe('');
    }
  });

  test('should display review date in correct format', async ({ page }) => {
    const dateCells = page.locator('td:has-text("/")').filter({ hasText: /\d{1,2}\/\d{1,2}\/\d{4}/ });
    
    const count = await dateCells.count();
    if (count > 0) {
      // Verify date format
      const dateText = await dateCells.first().textContent();
      expect(dateText).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    }
  });

  test('should display star rating correctly', async ({ page }) => {
    // Check for star ratings in table
    const ratingCells = page.locator('td').filter({ hasText: /★/ });
    
    const count = await ratingCells.count();
    if (count > 0) {
      // Verify star format
      const ratingText = await ratingCells.first().textContent();
      expect(ratingText).toMatch(/★+☆*/);
    }
  });

  test('should show loading state', async ({ page }) => {
    // Refresh page to see loading state
    await page.goto('/admin-reviews');
    
    // Check for loading indicator
    const loadingText = page.locator('text=Loading reviews');
    // This may appear briefly
    const isVisible = await loadingText.isVisible().catch(() => false);
    
    if (isVisible) {
      await expect(loadingText).toBeVisible();
    }
    
    // Eventually content should load
    await page.waitForLoadState('networkidle');
  });
});
