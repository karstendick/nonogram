import { defineConfig, devices } from '@playwright/test';

const isCI = process.env['CI'] !== undefined;

/**
 * iPhone Duo (Apple's foldable). Playwright has no preset for it yet, so
 * these are built by hand, from the sizes WebKit published for a page in
 * Safari on each screen:
 * https://webkit.org/blog/18486/webkit-features-for-safari-27-1/
 * Heights are the smallest it lists (SVH), which leave room for Safari's
 * toolbars. Replace these with a preset once Playwright ships one.
 */
const iPhoneDuo = (width: number, height: number) => ({
  ...devices['iPhone 15 Pro'],
  viewport: { width, height },
  screen: { width, height },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './e2e',

  /* Run tests in files in parallel */
  fullyParallel: true,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,

  /* Retry on CI only */
  retries: isCI ? 2 : 0,

  /* Opt out of parallel tests on CI. */
  workers: isCI ? 1 : undefined,

  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['html'],
    ['list']
  ],

  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'http://localhost:5173',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Take screenshot on failure */
    screenshot: 'only-on-failure',
  },

  /* Configure projects for major browsers and devices */
  projects: [
    {
      name: 'Desktop Chrome',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 }
      },
    },

    {
      name: 'iPhone 14',
      use: {
        ...devices['iPhone 14'],
      },
    },

    {
      name: 'iPhone 14 Pro Max',
      use: {
        ...devices['iPhone 14 Pro Max'],
      },
    },

    {
      name: 'Pixel 7',
      use: {
        ...devices['Pixel 7'],
      },
    },

    { name: 'iPhone Duo outer', use: iPhoneDuo(382, 580) },
    { name: 'iPhone Duo outer landscape', use: iPhoneDuo(594, 368) },
    { name: 'iPhone Duo inner', use: iPhoneDuo(669, 867) },
    { name: 'iPhone Duo inner landscape', use: iPhoneDuo(951, 585) },

    {
      name: 'iPad Pro',
      use: {
        ...devices['iPad Pro'],
      },
    },

    {
      name: 'Samsung Galaxy S9+',
      use: {
        ...devices['Galaxy S9+'],
      },
    },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !isCI,
    timeout: 120000,
  },
});
