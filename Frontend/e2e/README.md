# Playwright E2E Tests

This directory contains Playwright end-to-end tests for the CampusMart application.

## Test Coverage

### Review Section Tests (`review-section.spec.js`)
- Display review section with rating summary
- Submit new reviews
- Edit existing reviews
- Delete reviews
- Rating distribution display
- Login prompt for unauthenticated users
- Review list display with correct information
- Average rating calculation

### My Reviews Page Tests (`my-reviews.spec.js`)
- Page display with correct heading
- Display user reviews or empty state
- Edit review modal functionality
- Update review from My Reviews page
- Delete review from My Reviews page
- View product from review
- Product image display
- Loading state handling
- Unauthenticated user handling
- Navigation to products from empty state
- Review date display

### Chat System Tests (`chat-system.spec.js`)
- Open chat list from navigation
- Display chat list with conversations
- Open individual chat window
- Send text messages
- Display chat history
- Show connection status
- Close chat window
- Display product title in chat header
- Handle image upload button
- Display peer user information
- Show message timestamps
- Handle empty message input
- Display unread count
- Show seller badge

### Admin Review Management Tests (`admin-reviews.spec.js`)
- Admin review management page display
- Statistics cards display
- Reviews table display
- Filter by rating
- Filter by status
- Search reviews
- Review detail modal
- Toggle review status
- Delete reviews
- Clear all filters
- Date and rating display

## Setup Instructions

### 1. Install Playwright

```bash
# Navigate to Frontend directory
cd "3Y2S Final Project/Frontend"

# Install Playwright
npm init -y
npm install --save-dev @playwright/test
npx playwright install chromium
```

### 2. Configure Test Data

Update the following in your test files:

1. **auth.setup.js**: Update login credentials with valid test accounts:
   - Regular user: `testuser@example.com` / `testpassword123`
   - Admin user: `admin@example.com` / `adminpassword123`

2. **review-section.spec.js**: Replace `PRODUCT_ID_HERE` with actual product IDs from your database

3. **chat-system.spec.js**: Replace `PRODUCT_ID_HERE` with actual product IDs that have sellers

### 3. Update package.json Scripts

Add these scripts to your `package.json`:

```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:headed": "playwright test --headed",
    "test:e2e:ui": "playwright test --ui",
    "test:e2e:debug": "playwright test --debug",
    "test:e2e:report": "playwright show-report"
  }
}
```

## Running Tests

### Run all tests
```bash
npm run test:e2e
```

### Run tests in headed mode (see browser)
```bash
npm run test:e2e:headed
```

### Run tests with UI mode
```bash
npm run test:e2e:ui
```

### Run specific test file
```bash
npx playwright test review-section.spec.js
```

### Run tests in debug mode
```bash
npm run test:e2e:debug
```

### View test report
```bash
npm run test:e2e:report
```

## Test Configuration

### playwright.config.js
- Base URL: `http://localhost:5173` (Vite dev server)
- Browser: Chromium
- Screenshot: On failure
- Video: Retain on failure
- Trace: On first retry

## Important Notes

1. **Authentication**: Tests use stored authentication state. Run auth setup first.

2. **Test Data**: Ensure your database has:
   - Test products with IDs matching those in tests
   - Test users with known credentials
   - Sample reviews for testing
   - Sample chat conversations

3. **Environment**: 
   - Frontend must be running on `http://localhost:5173`
   - Backend must be running on `http://localhost:5001`
   - WebSocket server must be functional for chat tests

4. **Selectors**: If tests fail due to UI changes, update selectors based on actual DOM structure.

## Troubleshooting

### Tests fail with "storage state not found"
Run auth setup first:
```bash
npx playwright test auth.setup.js --project=setup
```

### Chat tests fail
Ensure WebSocket server is running and CORS is properly configured in `chat.socket.js`.

### Review tests fail
Check that product IDs in tests exist in your database.

### Timeout errors
Increase timeout in `playwright.config.js` if your application loads slowly.
