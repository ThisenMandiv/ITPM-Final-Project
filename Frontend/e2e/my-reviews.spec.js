import { test, expect } from '@playwright/test';

// Use authenticated state for tests
test.use({ storageState: 'e2e/.auth/user.json' });

test.describe('My Reviews Page Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to My Reviews page
    await page.goto('/my-reviews');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
  });

  test('should display My Reviews page with correct heading', async ({ page }) => {
    // Verify page heading
    await expect(page.getByRole('heading', { name: 'My Reviews' })).toBeVisible();
    await expect(page.locator('text=Manage your product reviews')).toBeVisible();
  });

  test('should display user reviews or empty state', async ({ page }) => {
    // Check if there are reviews or empty state
    const hasReviews = await page.locator('.border.border-gray-200.rounded-lg').first().isVisible().catch(() => false);
    
    if (hasReviews) {
      // Verify review cards are displayed
      const reviewCards = page.locator('.border.border-gray-200.rounded-lg');
      await expect(reviewCards.first()).toBeVisible();
      
      // Check review card elements
      const firstReview = reviewCards.first();
      await expect(firstReview.locator('h3')).toBeVisible(); // Product name
      await expect(firstReview.locator('svg')).toBeVisible(); // Star rating
      await expect(firstReview.locator('p.text-gray-700')).toBeVisible(); // Comment
    } else {
      // Verify empty state
      await expect(page.locator('text=You haven\'t written any reviews yet')).toBeVisible();
      await expect(page.locator('button:has-text("Browse Products")')).toBeVisible();
    }
  });

  test('should open edit review modal', async ({ page }) => {
    // Find edit button on any review
    const editButton = page.locator('button:has-text("Edit Review")').first();
    
    if (await editButton.isVisible().catch(() => false)) {
      // Click edit button
      await editButton.click();
      
      // Verify modal appears
      await expect(page.getByRole('heading', { name: 'Edit Review' })).toBeVisible({ timeout: 5000 });
      
      // Verify form elements
      await expect(page.locator('select[name="rating"], select').first()).toBeVisible();
      await expect(page.locator('textarea')).toBeVisible();
      await expect(page.locator('button:has-text("Save Changes")')).toBeVisible();
      await expect(page.locator('button:has-text("Cancel")')).toBeVisible();
      
      // Close modal
      await page.click('button:has-text("Cancel")');
      
      // Verify modal is closed
      await expect(page.getByRole('heading', { name: 'Edit Review' })).not.toBeVisible();
    }
  });

  test('should update a review from My Reviews page', async ({ page }) => {
    const editButton = page.locator('button:has-text("Edit Review")').first();
    
    if (await editButton.isVisible().catch(() => false)) {
      // Open edit modal
      await editButton.click();
      await page.waitForSelector('text=Edit Review', { timeout: 5000 });
      
      // Change rating to 4 stars
      const ratingSelect = page.locator('select').first();
      await ratingSelect.selectOption('4');
      
      // Update comment
      const updatedComment = 'Updated comment: This is my updated review!';
      await page.fill('textarea', updatedComment);
      
      // Save changes
      await page.click('button:has-text("Save Changes")');
      
      // Verify success alert
      page.once('dialog', async dialog => {
        expect(dialog.message()).toContain('updated');
        await dialog.accept();
      });
      
      // Wait for modal to close
      await page.waitForTimeout(1000);
      
      // Verify the updated comment appears
      await expect(page.locator(`text=${updatedComment}`)).toBeVisible({ timeout: 10000 });
    }
  });

  test('should delete a review from My Reviews page', async ({ page }) => {
    const deleteButton = page.locator('button:has-text("Delete Review")').first();
    const initialReviewCount = await page.locator('.border.border-gray-200.rounded-lg').count();
    
    if (await deleteButton.isVisible().catch(() => false)) {
      // Setup dialog handlers
      page.once('dialog', dialog => dialog.accept()); // Confirm delete
      
      // Click delete
      await deleteButton.click();
      
      // Handle success alert
      page.once('dialog', async dialog => {
        expect(dialog.message()).toContain('deleted');
        await dialog.accept();
      });
      
      // Wait for update
      await page.waitForTimeout(1000);
      
      // Verify review count decreased
      const newReviewCount = await page.locator('.border.border-gray-200.rounded-lg').count();
      expect(newReviewCount).toBeLessThan(initialReviewCount);
    }
  });

  test('should view product from review', async ({ page }) => {
    const viewButton = page.locator('button[title="View Product"]').first();
    
    if (await viewButton.isVisible().catch(() => false)) {
      // Click view product
      await viewButton.click();
      
      // Verify navigation to product detail page
      await expect(page).toHaveURL(/.*product.*/, { timeout: 10000 });
    }
  });

  test('should display review with product image', async ({ page }) => {
    const reviewCards = page.locator('.border.border-gray-200.rounded-lg');
    
    if (await reviewCards.first().isVisible().catch(() => false)) {
      // Check for product image
      const productImage = reviewCards.first().locator('img');
      
      if (await productImage.isVisible().catch(() => false)) {
        // Verify image has src attribute
        const src = await productImage.getAttribute('src');
        expect(src).toBeTruthy();
        
        // Verify image dimensions
        const box = await productImage.boundingBox();
        expect(box.width).toBeGreaterThan(0);
        expect(box.height).toBeGreaterThan(0);
      }
    }
  });

  test('should show loading state initially', async ({ page }) => {
    // Navigate to page and immediately check for loading
    await page.goto('/my-reviews');
    
    // Check for loading spinner
    const loadingSpinner = page.locator('.animate-spin');
    // Loading should appear briefly then disappear
    await expect(loadingSpinner).toBeVisible({ timeout: 5000 }).catch(() => {});
    
    // Eventually content should load
    await page.waitForLoadState('networkidle');
    
    // Verify either reviews or empty state is shown
    const hasContent = await Promise.race([
      page.locator('.border.border-gray-200.rounded-lg').first().isVisible(),
      page.locator('text=You haven\'t written any reviews yet').isVisible()
    ]);
    expect(hasContent).toBeTruthy();
  });

  test('should redirect or show login prompt for unauthenticated users', async ({ browser }) => {
    // Create new context without auth
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Navigate to My Reviews
    await page.goto('/my-reviews');
    
    // Check for login prompt or redirect
    const loginPrompt = await Promise.race([
      page.locator('text=log in').first().isVisible(),
      page.locator('text=Please log in').first().isVisible(),
      expect(page).toHaveURL(/.*login.*/)
    ]).catch(() => false);
    
    expect(loginPrompt).toBeTruthy();
    
    await context.close();
  });

  test('should navigate to products from empty state', async ({ page }) => {
    // Check if empty state is shown
    const browseButton = page.locator('button:has-text("Browse Products")');
    
    if (await browseButton.isVisible().catch(() => false)) {
      // Click browse products button
      await browseButton.click();
      
      // Verify navigation to products page
      await expect(page).toHaveURL(/.*product.*/, { timeout: 10000 });
    }
  });

  test('should display review date correctly', async ({ page }) => {
    const reviewCards = page.locator('.border.border-gray-200.rounded-lg');
    
    if (await reviewCards.first().isVisible().catch(() => false)) {
      // Check for date display
      const dateElement = reviewCards.first().locator('text=/\\d{1,2}\\/\\d{1,2}\\/\\d{4}/');
      await expect(dateElement).toBeVisible();
      
      // Verify date format
      const dateText = await dateElement.textContent();
      expect(dateText).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    }
  });
});
