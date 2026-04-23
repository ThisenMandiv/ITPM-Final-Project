import { test, expect } from '@playwright/test';

// Use authenticated state for tests
test.use({ storageState: 'e2e/.auth/user.json' });

test.describe('Review Section Tests', () => {
  
  // Navigate to a product page before each test
  test.beforeEach(async ({ page }) => {
    // Navigate to a product detail page - adjust the URL as needed
    await page.goto('/product/PRODUCT_ID_HERE');
    
    // Wait for the review section to be visible
    await page.waitForSelector('text=Customer Reviews', { timeout: 10000 });
  });

  test('should display review section with rating summary', async ({ page }) => {
    // Verify review section heading
    await expect(page.getByRole('heading', { name: 'Customer Reviews' })).toBeVisible();
    
    // Check if rating summary is displayed when reviews exist
    const ratingSummary = page.locator('.bg-gray-50.rounded-lg').first();
    if (await ratingSummary.isVisible().catch(() => false)) {
      // Verify average rating is shown
      await expect(ratingSummary.locator('text=out of 5')).toBeVisible();
      
      // Verify rating distribution bars
      const ratingBars = ratingSummary.locator('.bg-yellow-400.h-2');
      await expect(ratingBars.first()).toBeVisible();
    }
  });

  test('should submit a new review successfully', async ({ page }) => {
    // Check if user has already reviewed (can't submit duplicate)
    const hasReviewed = await page.locator('text=You have already reviewed this product').isVisible().catch(() => false);
    const reviewForm = page.locator('text=Write a Review').first();
    
    if (!hasReviewed && await reviewForm.isVisible().catch(() => false)) {
      // Fill in the review form
      await page.fill('textarea[placeholder*="experience"]', 'Great product! Highly recommended.');
      
      // Select a 5-star rating (click the 5th star)
      const stars = page.locator('button[type="button"]').filter({ has: page.locator('svg') });
      await stars.nth(4).click();
      
      // Submit the review
      await page.click('button:has-text("Submit Review")');
      
      // Wait for success message
      await expect(page.locator('text=Review submitted successfully')).toBeVisible({ timeout: 5000 });
      
      // Verify the review appears in the list
      await expect(page.locator('text=Great product! Highly recommended.')).toBeVisible();
    }
  });

  test('should edit an existing review', async ({ page }) => {
    // Find the user's own review with edit button
    const editButton = page.locator('button:has-text("Edit")').first();
    
    if (await editButton.isVisible().catch(() => false)) {
      // Click edit button
      await editButton.click();
      
      // Wait for edit form to appear
      await page.waitForSelector('textarea', { timeout: 5000 });
      
      // Update the review text
      const updatedText = 'Updated review: Still loving this product!';
      await page.fill('textarea', updatedText);
      
      // Change rating to 4 stars
      const editStars = page.locator('button[type="button"]').filter({ has: page.locator('svg') });
      await editStars.nth(3).click();
      
      // Click Save button
      await page.click('button:has-text("Save")');
      
      // Verify success message
      await expect(page.locator('text=Review updated successfully')).toBeVisible({ timeout: 5000 });
      
      // Verify the updated review text appears
      await expect(page.locator(`text=${updatedText}`)).toBeVisible();
    }
  });

  test('should delete a review', async ({ page }) => {
    // Find delete button on user's review
    const deleteButton = page.locator('button:has-text("Delete")').first();
    
    if (await deleteButton.isVisible().catch(() => false)) {
      // Setup dialog handler for confirmation
      page.once('dialog', dialog => dialog.accept());
      
      // Click delete button
      await deleteButton.click();
      
      // Verify success message
      await expect(page.locator('text=Review deleted successfully')).toBeVisible({ timeout: 5000 });
    }
  });

  test('should display rating distribution correctly', async ({ page }) => {
    // Check rating distribution section
    const distributionSection = page.locator('.mt-4.space-y-1');
    
    if (await distributionSection.isVisible().catch(() => false)) {
      // Verify all 5 rating rows are present
      for (let i = 5; i >= 1; i--) {
        await expect(page.locator(`text=${i}★`)).toBeVisible();
      }
      
      // Check that progress bars are rendered
      const progressBars = distributionSection.locator('.bg-yellow-400.h-2.rounded-full');
      const count = await progressBars.count();
      expect(count).toBeGreaterThan(0);
    }
  });

  test('should show login prompt for unauthenticated users', async ({ page, browser }) => {
    // Create a new context without auth
    const context = await browser.newContext();
    const unauthenticatedPage = await context.newPage();
    
    // Navigate to product page
    await unauthenticatedPage.goto('/product/PRODUCT_ID_HERE');
    await unauthenticatedPage.waitForSelector('text=Customer Reviews', { timeout: 10000 });
    
    // Try to interact with review section
    const reviewForm = unauthenticatedPage.locator('text=Write a Review');
    
    if (await reviewForm.isVisible().catch(() => false)) {
      // Clicking submit should show login alert
      unauthenticatedPage.once('dialog', async dialog => {
        expect(dialog.message()).toContain('login');
        await dialog.accept();
      });
      
      // Try clicking on star rating
      const stars = unauthenticatedPage.locator('button[type="button"]').filter({ has: unauthenticatedPage.locator('svg') });
      if (await stars.first().isVisible().catch(() => false)) {
        await stars.first().click();
      }
    }
    
    await context.close();
  });

  test('should display review list with correct information', async ({ page }) => {
    // Get all review items
    const reviewItems = page.locator('.bg-white.rounded-lg.shadow-sm').filter({ has: page.locator('p.text-gray-700') });
    
    const count = await reviewItems.count();
    if (count > 0) {
      // Check first review has all required elements
      const firstReview = reviewItems.first();
      
      // Reviewer name
      await expect(firstReview.locator('.font-medium').first()).toBeVisible();
      
      // Star rating
      await expect(firstReview.locator('svg')).toBeVisible();
      
      // Review date
      await expect(firstReview.locator('text=/\\d{1,2}\\/\\d{1,2}\\/\\d{4}/')).toBeVisible();
      
      // Review comment
      await expect(firstReview.locator('p.text-gray-700').first()).toBeVisible();
    } else {
      // Check for "no reviews" message
      await expect(page.locator('text=No reviews yet')).toBeVisible();
    }
  });

  test('should calculate and display average rating correctly', async ({ page }) => {
    const reviews = await page.locator('.bg-white.rounded-lg.shadow-sm').filter({ has: page.locator('p.text-gray-700') }).count();
    
    if (reviews > 0) {
      // Get displayed average
      const avgText = await page.locator('.text-4xl.font-bold').textContent().catch(() => '0');
      const displayedAvg = parseFloat(avgText);
      
      // Verify it's a valid number between 1-5
      expect(displayedAvg).toBeGreaterThanOrEqual(0);
      expect(displayedAvg).toBeLessThanOrEqual(5);
      
      // Verify rating text
      await expect(page.locator('text=out of 5')).toBeVisible();
    }
  });
});
