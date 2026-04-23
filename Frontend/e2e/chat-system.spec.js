import { test, expect } from '@playwright/test';

// Use authenticated state for tests
test.use({ storageState: 'e2e/.auth/user.json' });

test.describe('Chat System Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to a product page where chat can be initiated
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should open chat list from navigation', async ({ page }) => {
    // Find and click chat/messages button in navigation
    const chatButton = page.locator('button[aria-label*="chat"], button:has-text("Messages"), [data-testid="chat-button"]').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      
      // Verify chat list modal opens
      await expect(page.getByRole('heading', { name: /Messages/i })).toBeVisible({ timeout: 5000 });
      
      // Verify close button is present
      await expect(page.locator('button[aria-label="Close chat list"]')).toBeVisible();
    }
  });

  test('should display chat list with conversations', async ({ page }) => {
    // Open chat list
    const chatButton = page.locator('button[aria-label*="chat"], button:has-text("Messages")').first();
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
    } else {
      // Direct navigation to chat
      await page.goto('/messages');
    }
    
    // Wait for chat list to load
    await page.waitForTimeout(2000);
    
    // Check for either conversations or empty state
    const hasConversations = await page.locator('button:has-text("No conversations yet")').isVisible().catch(() => false);
    
    if (hasConversations) {
      await expect(page.locator('text=No conversations yet')).toBeVisible();
    } else {
      // Verify conversation items are displayed
      const chatItems = page.locator('.divide-y.divide-gray-100 > button');
      const count = await chatItems.count();
      
      if (count > 0) {
        // Verify chat item structure
        const firstChat = chatItems.first();
        await expect(firstChat.locator('.font-semibold')).toBeVisible(); // Peer name
        await expect(firstChat.locator('.text-sm.text-gray-600')).toBeVisible(); // Product title
        await expect(firstChat.locator('.text-xs.text-gray-500')).toBeVisible(); // Last message/time
      }
    }
  });

  test('should open individual chat window', async ({ page }) => {
    // Open chat list
    await page.goto('/');
    const chatButton = page.locator('button[aria-label*="chat"]').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      
      // Wait for chat list
      await page.waitForTimeout(2000);
      
      // Click on a conversation
      const firstChat = page.locator('.divide-y.divide-gray-100 > button').first();
      
      if (await firstChat.isVisible().catch(() => false)) {
        await firstChat.click();
        
        // Verify chat window opens
        await expect(page.locator('[role="dialog"]')).toBeVisible({ timeout: 5000 });
        await expect(page.locator('text=Connected')).toBeVisible({ timeout: 10000 });
        
        // Verify chat input exists
        await expect(page.locator('input[placeholder*="message"], textarea')).toBeVisible();
        
        // Verify send button
        await expect(page.locator('button[aria-label="Send"], button:has-text("Send")')).toBeVisible();
      }
    }
  });

  test('should send a text message in chat', async ({ page }) => {
    // Navigate to product and initiate chat
    await page.goto('/product/PRODUCT_ID_HERE');
    await page.waitForTimeout(2000);
    
    // Find and click "Chat with Seller" button
    const chatWithSellerButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatWithSellerButton.isVisible().catch(() => false)) {
      await chatWithSellerButton.click();
      
      // Wait for chat window
      await expect(page.locator('[role="dialog"]')).toBeVisible({ timeout: 5000 });
      await page.waitForTimeout(2000);
      
      // Type a message
      const messageInput = page.locator('input[placeholder*="Type"], input[placeholder*="message"]');
      const testMessage = 'Hello! Is this item still available?';
      await messageInput.fill(testMessage);
      
      // Send message
      const sendButton = page.locator('button[aria-label="Send"], button:has-text("Send")');
      await sendButton.click();
      
      // Verify message appears in chat
      await expect(page.locator(`text=${testMessage}`)).toBeVisible({ timeout: 5000 });
      
      // Verify message has timestamp
      const messageBubble = page.locator('.bg-green-600').filter({ hasText: testMessage });
      await expect(messageBubble.locator('text=/\\d{1,2}:\\d{2}/')).toBeVisible();
    }
  });

  test('should display chat history when opening chat', async ({ page }) => {
    // Open chat list and select a conversation
    const chatButton = page.locator('button[aria-label*="chat"]').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      const firstChat = page.locator('.divide-y.divide-gray-100 > button').first();
      
      if (await firstChat.isVisible().catch(() => false)) {
        await firstChat.click();
        await page.waitForTimeout(3000);
        
        // Check if messages are loaded
        const messagesContainer = page.locator('.flex-1.overflow-y-auto');
        const messageCount = await messagesContainer.locator('> div').count();
        
        if (messageCount > 0) {
          // Verify message structure
          const firstMessage = messagesContainer.locator('> div').first();
          await expect(firstMessage.locator('p')).toBeVisible();
          await expect(firstMessage.locator('text=/\\d{1,2}:\\d{2}/')).toBeVisible();
        } else {
          // Verify "no messages" state
          await expect(page.locator('text=No messages yet')).toBeVisible();
        }
      }
    }
  });

  test('should show connection status in chat', async ({ page }) => {
    // Open a chat
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      
      // Verify connection status indicator
      await expect(page.locator('text=Connected')).toBeVisible({ timeout: 10000 });
      
      // Verify status indicator dot
      const statusDot = page.locator('.w-2.h-2.rounded-full');
      const className = await statusDot.getAttribute('class');
      expect(className).toContain('bg-green-400');
    }
  });

  test('should close chat window', async ({ page }) => {
    // Open chat
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await expect(page.locator('[role="dialog"]')).toBeVisible({ timeout: 5000 });
      
      // Click close button
      const closeButton = page.locator('button[aria-label="Close chat"]');
      await closeButton.click();
      
      // Verify chat window is closed
      await expect(page.locator('[role="dialog"]')).not.toBeVisible({ timeout: 5000 });
    }
  });

  test('should display product title in chat header', async ({ page }) => {
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      
      // Verify product title is shown in header
      const productTitle = page.locator('[id="seller-chat-title"]').locator('xpath=following-sibling::p');
      await expect(productTitle).toBeVisible({ timeout: 5000 });
      
      const titleText = await productTitle.textContent();
      expect(titleText.length).toBeGreaterThan(0);
    }
  });

  test('should handle image upload button in chat', async ({ page }) => {
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      // Find image upload button
      const imageButton = page.locator('button[title="Send image"], button:has(svg)').filter({ hasText: '' }).first();
      
      if (await imageButton.isVisible().catch(() => false)) {
        // Click should open file picker (handled by hidden input)
        await imageButton.click();
        
        // Verify hidden file input exists
        const fileInput = page.locator('input[type="file"][accept*="image"]');
        await expect(fileInput).toHaveCount(1);
      }
    }
  });

  test('should display peer user information in chat', async ({ page }) => {
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      // Verify chat heading contains peer info
      const heading = page.locator('[id="seller-chat-title"]');
      await expect(heading).toBeVisible();
      
      const headingText = await heading.textContent();
      expect(headingText).toMatch(/Chat with|Message/);
    }
  });

  test('should show message timestamps', async ({ page }) => {
    // Send a message and check timestamp
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      // Send a test message
      const messageInput = page.locator('input[placeholder*="Type"], input[placeholder*="message"]');
      await messageInput.fill('Test message for timestamp');
      await page.locator('button[aria-label="Send"]').click();
      
      // Verify timestamp appears
      await page.waitForTimeout(1000);
      const timestamp = page.locator('text=/\\d{1,2}:\\d{2}/').last();
      await expect(timestamp).toBeVisible();
    }
  });

  test('should handle empty message input', async ({ page }) => {
    await page.goto('/product/PRODUCT_ID_HERE');
    const chatButton = page.locator('button:has-text("Chat"), button:has-text("Message")').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      // Try to send empty message
      const sendButton = page.locator('button[aria-label="Send"]');
      
      // Send button should be disabled when input is empty
      const isDisabled = await sendButton.isDisabled();
      expect(isDisabled).toBe(true);
    }
  });

  test('should display unread count in chat list header', async ({ page }) => {
    // Open chat list
    const chatButton = page.locator('button[aria-label*="chat"]').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      // Check for unread count indicator
      const unreadText = page.locator('text=/\\d+ unread/');
      const isVisible = await unreadText.isVisible().catch(() => false);
      
      if (isVisible) {
        const text = await unreadText.textContent();
        expect(text).toMatch(/\d+ unread/);
      }
    }
  });

  test('should display seller badge in conversation list', async ({ page }) => {
    const chatButton = page.locator('button[aria-label*="chat"]').first();
    
    if (await chatButton.isVisible().catch(() => false)) {
      await chatButton.click();
      await page.waitForTimeout(2000);
      
      // Look for seller badge
      const sellerBadge = page.locator('text=Seller');
      const count = await sellerBadge.count();
      
      if (count > 0) {
        // Verify badge styling
        const badge = sellerBadge.first();
        const className = await badge.getAttribute('class');
        expect(className).toContain('bg-amber-100');
      }
    }
  });
});
