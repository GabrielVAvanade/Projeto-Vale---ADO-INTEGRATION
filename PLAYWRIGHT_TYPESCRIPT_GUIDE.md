# Playwright & TypeScript Comprehensive Guide
## Senior QA Engineer Interview Preparation

**Version:** 1.0  
**Date:** 2024-12-08  
**Framework:** Playwright 1.40+ | TypeScript 5.3+  
**Architecture:** Page Object Model (POM)

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Playwright Deep Dive](#playwright-deep-dive)
3. [TypeScript Deep Dive](#typescript-deep-dive)
4. [Architecture & Project Structure](#architecture--project-structure)
5. [Code Walkthrough](#code-walkthrough)
6. [50 Technical Questions & Answers](#50-technical-questions--answers)
7. [Live Coding Exercises](#live-coding-exercises)
8. [Cheat Sheets](#cheat-sheets)

---

## Executive Summary

### Problem This Solves
The VALE project automates Azure DevOps test validation, identifying test cases that passed but lack evidence (attachments). This requires:
- Authenticating with ADO's REST API using PAT tokens
- Navigating complex test hierarchies (Plans → Suites → Points → Results → Attachments)
- Generating compliance reports in multiple formats
- Managing artifacts and CI/CD integration

### Tech Stack
```
Playwright 1.40.0  → Browser automation & HTTP requests
TypeScript 5.3.2   → Type safety & object-oriented design
Node.js 18+        → Runtime
dotenv 16.3.1      → Environment variable management
Azure DevOps API   → REST endpoints (HTTP Basic Auth)
```

### Architecture Overview
```
Page Object Model (POM):
  ┌─ ADOLoginPage
  │  └─ Authentication & token validation
  │  └─ Test plan retrieval & filtering
  │
  ├─ ADOTestPointsPage
  │  └─ Suite & test point queries
  │  └─ Attachment verification
  │  └─ Result mapping
  │
  ├─ ADOReportPage
  │  └─ Report generation (JSON/CSV/HTML)
  │  └─ Summary calculations
  │
  └─ Utilities
     ├─ FileLogger → Event logging
     └─ ReportManager → Artifact lifecycle
```

---

## Playwright Deep Dive

### 1. Browser, BrowserContext, and Page

**What it is:** Hierarchy of execution contexts in Playwright
- **Browser**: Instance of Chromium/Firefox/WebKit
- **BrowserContext**: Isolated browser session (cookies, storage separate)
- **Page**: Single tab within context

**Code Example from Project:**
```typescript
// From tests/ado-validation.spec.ts (lines 65-72)
test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  loginPage = new ADOLoginPage(page);
  testPointsPage = new ADOTestPointsPage(page);
  reportPage = new ADOReportPage();
});
```

**Key Interview Points:**
- Contexts are **independent** - cookies don't leak between tests
- Multiple pages in one context **share cookies** - useful for session reuse
- Use contexts for parallel test isolation
- Always close contexts to free resources: `await context.close()`

**Common Mistakes:**
- Creating browser globally but contexts per-test → memory leak
- Sharing context across parallel workers → flaky tests
- Not awaiting `newContext()` → race conditions

---

### 2. Locators and Web-First Assertions

**What it is:** Playwright's auto-waiting selector engine with built-in retry logic

**Code Example:**
```typescript
// From pages/ADOReportPage.ts (line 555)
// Selectors used in HTML report:
const modalContainer = '#testsModal';        // ID selector
const closeButton = '.close-btn';            // Class selector
const summaryCard = '.card.with';            // Combined selectors
const tableBody = '#modalTableBody';         // Specific ID
```

**Locator Methods:**
```typescript
// Best practices
page.locator('#unique-id')                   // ID (most reliable)
page.locator('button:has-text("Submit")')   // Text matching
page.locator('[data-testid="login-btn"]')   // Data attributes
page.locator('table >> nth=0')               // Traversal chains

// Avoid these (fragile)
page.locator('div > div > span > button')   // Deep nesting
page.locator('xpath=//*[@class="btn"]')     // XPath complexity
```

**Web-First Assertions:**
```typescript
// Auto-waits up to timeout (default 5s)
await expect(page).toHaveTitle('ADO Test Validation Report');
await expect(page.locator('.card-value')).toContainText('847');
await expect(page.locator('#modalTableBody tr')).toHaveCount(840);

// Timeout customization
await expect(page.locator('.loader')).toBeHidden({ timeout: 10000 });
```

**Key Interview Points:**
- Locators auto-wait for element to be in DOM, visible, stable
- Retry logic is **built-in** - no sleep() needed
- Assertions retry until timeout
- Preferred over direct selectors

---

### 3. APIRequestContext Usage

**What it is:** Playwright's HTTP client for API testing (no browser needed)

**Code Example from ADOLoginPage.ts (lines 18-32):**
```typescript
private async makeRequest(url: string, token: string): Promise<any> {
  const auth = Buffer.from(`:${token}`).toString('base64');

  const response = await this.page.request.get(url, {
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
  });

  return {
    status: response.status(),
    ok: response.ok(),
    data: await response.json().catch(() => ({})),
  };
}
```

**Key Methods:**
```typescript
// HTTP Methods
const response = await page.request.get(url, options);
const response = await page.request.post(url, options);
const response = await page.request.put(url, options);
const response = await page.request.delete(url, options);

// Response handling
const status = response.status();           // 200, 404, etc
const isOk = response.ok();                 // true if 200-299
const headers = response.headers();         // Response headers
const json = await response.json();         // Parse JSON
const text = await response.text();         // Raw text
const buffer = await response.body();       // Binary data
```

**Advanced: Error Handling**
```typescript
// From ADOTestPointsPage.ts (lines 46-49)
try {
  const response = await this.page.request.get(url, options);
  let data: any = {};
  
  try {
    data = await response.json();
  } catch (e) {
    console.warn(`⚠️ Resposta não é JSON válido`);
    const text = await response.text();
  }
  
  return { status: response.status(), ok: response.ok(), data };
} catch (error) {
  console.error(`❌ Erro ao fazer requisição:`, error);
  return { status: 0, ok: false, data: {} };
}
```

**Key Interview Points:**
- APIRequestContext inherits auth from browser context
- Useful for API-only validation (no UI needed)
- Can mock responses for negative testing
- Perfect for integration testing without full browser

---

### 4. Fixtures and Hooks

**What it is:** Playwright's setup/teardown mechanism with dependency injection

**Code Example from tests/ado-validation.spec.ts:**
```typescript
test.describe('ADO Test Validation', () => {
  let loginPage: ADOLoginPage;
  let testPointsPage: ADOTestPointsPage;
  let reportPage: ADOReportPage;

  // Setup before all tests
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    loginPage = new ADOLoginPage(page);
    testPointsPage = new ADOTestPointsPage(page);
    reportPage = new ADOReportPage();
  });

  // Individual test
  test('Step 1: Validar conexão', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const login = new ADOLoginPage(page);
    
    const isConnected = await login.validateTokenConnection(ADO_TOKEN, ADO_ORG);
    expect(isConnected).toBeTruthy();

    await context.close();
  });
});
```

**Types of Hooks:**
```typescript
test.beforeAll(async () => {});      // Once before all tests
test.beforeEach(async () => {});     // Before each test
test.afterEach(async () => {});      // After each test
test.afterAll(async () => {});       // Once after all tests
test.step('Step name', async () => {}); // Named steps for logs
```

**Fixtures (Custom Setup):**
```typescript
type TestFixtures = {
  adoPage: ADOLoginPage;
  apiContext: APIRequestContext;
};

const test = base.extend<TestFixtures>({
  adoPage: async ({ page }, use) => {
    const ado = new ADOLoginPage(page);
    await use(ado);  // Use in test
    // Cleanup after
  },
  apiContext: async ({ playwright }, use) => {
    const context = await playwright.request.newContext();
    await use(context);
    await context.dispose();
  },
});

export { test, expect };
```

---

### 5. Page Object Model Implementation

**What it is:** Design pattern encapsulating page-specific logic into classes

**Structure:**
```typescript
// pages/ADOLoginPage.ts
export class ADOLoginPage {
  private page: Page;                    // Page instance
  private baseUrl: string = 'https://dev.azure.com';

  constructor(page: Page) {
    this.page = page;
  }

  // Public methods = test interactions
  async validateTokenConnection(token: string, org: string): Promise<boolean> {
    // Implementation
  }

  async getTestPlans(token: string, org: string, project: string): Promise<any[]> {
    // Implementation
  }

  filterTestPlans(plans: any[]): any[] {
    // Filter logic
  }

  // Private methods = internal helpers
  private async makeRequest(url: string, token: string): Promise<any> {
    // HTTP logic
  }
}
```

**Usage in Tests:**
```typescript
test('Validate connection', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const login = new ADOLoginPage(page);
  const isValid = await login.validateTokenConnection(token, org);
  
  expect(isValid).toBeTruthy();
  await context.close();
});
```

**Benefits:**
- **Maintainability**: Change selectors in one place
- **Reusability**: Share across multiple tests
- **Readability**: Test code is high-level, intent-clear
- **Encapsulation**: Implementation hidden from tests

**Key Interview Points:**
- Separate concerns: Pages vs Tests vs Utilities
- Each page class = single responsibility
- Methods return data, not more objects (fluent style optional)
- Keep pages independent (no cross-page dependencies)

---

### 6. Authentication Patterns

**What it is:** Securing API requests with token-based auth (PAT)

**Basic Auth Implementation (from ADOLoginPage.ts:19):**
```typescript
// Convert token to Base64 for HTTP Basic Auth
const auth = Buffer.from(`:${token}`).toString('base64');

// Use in headers
const response = await this.page.request.get(url, {
  headers: {
    'Authorization': `Basic ${auth}`,
    'Content-Type': 'application/json',
  },
});
```

**How Basic Auth Works:**
```
1. Username:Password → "username:password"
2. Base64 Encode → "dXNlcm5hbWU6cGFzc3dvcmQ="
3. Add Header → Authorization: Basic dXNlcm5hbWU6cGFzc3dvcmQ=
4. Server decodes and validates
```

**Environment Variables (Best Practice):**
```typescript
// From tests/ado-validation.spec.ts (lines 48-50)
const ADO_TOKEN = process.env.ADO_TOKEN || '';
const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
const ADO_PROJECT = process.env.ADO_PROJECT || 'SAP S4 - Wave 1';

// Load from .env
dotenv.config({ path: envPath });
```

**.env File (Never commit):**
```env
ADO_TOKEN=abc123xyz789...  # PAT token
ADO_ORG=VBM-IT-ADO
ADO_PROJECT=SAP S4 - Wave 1
```

**Security Checklist:**
- ✅ Token in env vars, never in code
- ✅ HTTPS only (dev.azure.com enforces)
- ✅ Base64 encoding for HTTP Basic Auth
- ✅ Token masking in logs: `${token.substring(0, 20)}...`
- ✅ Tokens should expire

---

### 7. Network Interception

**What it is:** Mocking/intercepting HTTP requests for testing

**Playwright Route Interception:**
```typescript
// Mock a specific API endpoint
await page.route('**/testplan/plans', route => {
  route.abort('blockedbyclient');
  // or
  route.continue();
  // or
  route.fulfill({
    status: 200,
    body: JSON.stringify({ value: mockPlans }),
  });
});

await page.goto('https://dev.azure.com/org/project');
// All calls to /testplan/plans will be intercepted
```

**Use Cases:**
- **Negative testing**: Simulate API failures (500, 404)
- **Performance**: Replace slow endpoints with instant mocks
- **Offline testing**: Work without network
- **Data consistency**: Ensure predictable responses

**Practical Example:**
```typescript
test('Handle API failure gracefully', async ({ page }) => {
  // Intercept and fail all attachment requests
  await page.route('**/attachments', route => {
    route.fulfill({ status: 500, body: 'Server Error' });
  });

  const testPoints = new ADOTestPointsPage(page);
  const attachments = await testPoints.getAttachmentsForTestResult(...);
  
  expect(attachments).toEqual([]);  // Should handle error
});
```

---

### 8. Screenshots and Traces

**What it is:** Capturing visual evidence and execution traces

**Configuration (from playwright.config.ts:19-20):**
```typescript
use: {
  trace: 'on-first-retry',        // Trace only failed retries
  screenshot: 'only-on-failure',  // Screenshots on failure
  video: 'retain-on-failure',     // Video on failure
}
```

**Manual Capture:**
```typescript
// Take screenshot
await page.screenshot({ path: 'screenshot.png' });

// Capture specific element
await page.locator('.card').screenshot({ path: 'card.png' });

// Record trace
const context = await browser.newContext();
await context.tracing.start({ screenshots: true, snapshots: true });

// ... run test ...

await context.tracing.stop({ path: 'trace.zip' });
// Open in Playwright Inspector: npx playwright show-trace trace.zip
```

**Key Interview Points:**
- Traces contain full execution history (network, DOM, JS)
- Screenshots useful for failure investigation
- Videos valuable for debugging timing issues
- Traces significantly increase artifact size

---

### 9. Retry and Timeout Strategies

**What it is:** Handling flaky tests through intelligent retry logic

**Configuration (playwright.config.ts:5-9):**
```typescript
timeout: 60000,                     // Test timeout: 60 seconds
fullyParallel: false,              // No parallel execution
retries: process.env.CI ? 2 : 0,   // 2 retries in CI, 0 locally
workers: process.env.CI ? 1 : 1,   // Single worker (sequential)
```

**Retry Logic:**
```typescript
// Automatically retry on failure
test('Flaky test', async ({ page }) => {
  // If fails, Playwright retries entire test
  // Max 2 times (config.retries = 2)
  expect(something).toBe(true);
});

// Custom retry logic
test('API with retry', async ({ page }) => {
  let attempts = 0;
  let result;
  
  while (attempts < 3) {
    try {
      result = await fetchData();
      break;
    } catch (e) {
      attempts++;
      if (attempts === 3) throw e;
      await page.waitForTimeout(1000 * attempts);  // Exponential backoff
    }
  }
  
  expect(result).toBeTruthy();
});
```

**Timeout Customization:**
```typescript
// Global timeout: 60 seconds
// Override per test:
test('Long-running test', async ({ page }) => {
  // This test has 120 second timeout
}, { timeout: 120000 });

// Override per assertion:
await expect(page.locator('.loader')).toBeHidden({ timeout: 10000 });

// Override per action:
await page.goto('https://...', { timeout: 30000 });
```

**Anti-Patterns to Avoid:**
```typescript
// ❌ BAD: Sleep-based waits
await page.waitForTimeout(5000);  // Flaky, slow
await sleep(2000);                // Same problem

// ✅ GOOD: Auto-wait with assertions
await expect(page.locator('.data')).toBeVisible();  // Waits up to 30s
```

---

### 10. Parallel Execution

**What it is:** Running multiple tests simultaneously to reduce execution time

**Configuration:**
```typescript
// playwright.config.ts
fullyParallel: false,  // Sequential (line 6) - for this project
workers: process.env.CI ? 1 : 1,  // Single worker
```

**Why This Project Uses Sequential:**
```
ADO API has rate limits and sequential is safer for:
- Large API request volumes (847+ test points)
- Shared state (reports, logging)
- Avoiding API throttling
```

**Enabling Parallel (if needed):**
```typescript
export default defineConfig({
  fullyParallel: true,
  workers: 4,  // Run 4 tests simultaneously

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

**Parallel Test Structure:**
```typescript
test.describe.serial('Sequential group', () => {
  // Tests run one after another
  test('Test A', async () => {});
  test('Test B', async () => {});
});

test.describe('Parallel group', () => {
  // Tests can run simultaneously
  test('Test C', async () => {});
  test('Test D', async () => {});
});
```

**Data Isolation in Parallel:**
```typescript
// Each test gets isolated context (no cookie sharing)
test('Test 1', async ({ browser }) => {
  const context = await browser.newContext();
  // ... isolated execution ...
});

test('Test 2', async ({ browser }) => {
  const context = await browser.newContext();
  // ... independent from Test 1 ...
});
```

---

## TypeScript Deep Dive

### 1. Type System and Interfaces

**What it is:** TypeScript's static type checking preventing runtime errors

**Interfaces (from project):**
```typescript
// From pages/ADOTestPointsPage.ts (implicit interfaces)
interface TestPoint {
  id: number;
  planId: number;
  suiteId: number;
  testCase: {
    id: number;
    name: string;
  };
  results: Array<{
    id: number;
    outcome: "Passed" | "Failed" | "Blocked";
    testRun: { id: number };
    completedDate: string;
    lastRunBy: string;
  }>;
}

interface APIResponse<T> {
  status: number;
  ok: boolean;
  data: T;
}

interface TestResult {
  planName: string;
  planId: number;
  suiteName: string;
  suiteId: number;
  testCaseId: number;
  testCaseName: string;
  runId: number;
  resultId: number;
  status: string;
  attachmentCount: number;
  hasAttachment: boolean;
  executedBy: string;
  executedDate: string;
}
```

**Usage:**
```typescript
// Typed method (from ADOTestPointsPage.ts:158-182)
mapTestPointToResult(
  point: any,          // ← Could be: TestPoint
  planName: string,
  suiteName: string,
  attachmentCount: number
): any {              // ← Should be: TestResult
  const lastResult = point.results[0];
  const testCase = point.testCase;

  return {
    planName,
    planId: point.planId || 'N/A',
    suiteName,
    suiteId: point.suiteId || 'N/A',
    testCaseId: testCase.id,
    testCaseName: testCase.name,
    runId: lastResult.testRun.id,
    resultId: lastResult.id,
    status: lastResult.outcome,
    attachmentCount,
    hasAttachment: attachmentCount > 0,
    executedBy: lastResult.lastRunBy || 'Unknown',
    executedDate: lastResult.completedDate || 'N/A',
  };
}
```

**Better Typed Version:**
```typescript
mapTestPointToResult(
  point: TestPoint,
  planName: string,
  suiteName: string,
  attachmentCount: number
): TestResult {
  const lastResult = point.results[0];
  
  return {
    planName,
    planId: point.planId,  // No 'N/A' needed, type guarantees number
    suiteName,
    suiteId: point.suiteId,
    testCaseId: point.testCase.id,
    testCaseName: point.testCase.name,
    runId: lastResult.testRun.id,
    resultId: lastResult.id,
    status: lastResult.outcome,
    attachmentCount,
    hasAttachment: attachmentCount > 0,
    executedBy: lastResult.lastRunBy || 'Unknown',
    executedDate: lastResult.completedDate,
  };
}
```

**Key Interview Points:**
- Catch bugs at compile-time, not runtime
- Interfaces document expected structure
- Union types for specific values: `"Passed" | "Failed" | "Blocked"`
- Optional properties: `prop?: string`

---

### 2. Async/Await and Promises

**What it is:** Handling asynchronous operations (API calls, file I/O)

**Promise Chain Pattern (Bad):**
```typescript
// ❌ Callback hell
getTestPlans(token).then(plans => {
  filterPlans(plans).then(filtered => {
    getSuitesForPlan(filtered[0]).then(suites => {
      // Deeply nested...
    });
  });
});
```

**Async/Await Pattern (Good):**
```typescript
// ✅ From tests/ado-validation.spec.ts (lines 101-120)
test('Step 2: Buscar e filtrar Test Plans', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const login = new ADOLoginPage(page);

  console.log('\n📌 Buscando Test Plans...');

  const allPlans = await login.getTestPlans(ADO_TOKEN, ADO_ORG, ADO_PROJECT);
  console.log(`   📋 Total de planos encontrados: ${allPlans.length}`);

  const filteredPlans = login.filterTestPlans(allPlans);
  console.log(`   🎯 Planos SIT/UAT encontrados: ${filteredPlans.length}`);

  expect(filteredPlans.length).toBeGreaterThan(0);

  await context.close();
});
```

**Advanced: Error Handling**
```typescript
// From pages/ADOTestPointsPage.ts (lines 94-101)
async getTestPlans(token: string, org: string, project: string): Promise<any[]> {
  try {
    console.log(`\n📌 Buscando Test Plans para projeto: ${project}`);

    const encodedProject = encodeURIComponent(project);
    const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/plans?api-version=7.0&$top=100`;

    const result = await this.makeRequest(url, token);

    if (result.ok && result.data.value) {
      const plans = result.data.value;
      console.log(`   Total de planos: ${plans.length}`);
      return plans;
    } else {
      console.log(`   ❌ Erro ao buscar planos ou resposta vazia`);
      return [];
    }
  } catch (error) {
    console.error('❌ Erro ao buscar test plans:', error);
    return [];
  }
}
```

**Async Loops (from tests/ado-validation.spec.ts:144-237):**
```typescript
// Loop with await - processes sequentially
for (const plan of filteredPlans) {
  const planId = plan.id;
  console.log(`▶ Processando Plan: ${plan.name} (ID: ${planId})`);

  try {
    const suites = await testPoints.getSuitesForPlan(
      ADO_TOKEN,
      ADO_ORG,
      ADO_PROJECT,
      planId
    );

    for (const suite of suites) {
      const points = await testPoints.getTestPointsForSuite(...);
      const passedPoints = testPoints.filterPassedTestPoints(points);

      for (const point of passedPoints) {
        const attachments = await testPoints.getAttachmentsForTestResult(...);
        // Process each result
      }
    }
  } catch (error) {
    console.error(`❌ Erro ao processar plano:`, error);
    continue;
  }
}
```

**Parallel Awaits (if needed):**
```typescript
// Wait for all simultaneously
const [plans, projects, users] = await Promise.all([
  api.getPlans(),
  api.getProjects(),
  api.getUsers(),
]);

// Or - race to first completion
const winner = await Promise.race([
  fetch(url1),
  fetch(url2),
  fetch(url3),
]);
```

---

### 3. Classes and Access Modifiers

**What it is:** Object-oriented design with encapsulation

**From ADOLoginPage.ts:**
```typescript
export class ADOLoginPage {
  // Private - only accessible within this class
  private page: Page;
  private baseUrl: string = 'https://dev.azure.com';

  // Constructor - called on 'new ADOLoginPage(page)'
  constructor(page: Page) {
    this.page = page;
  }

  // Private method - internal helper (not in tests)
  private async makeRequest(url: string, token: string): Promise<any> {
    // HTTP logic shared by other methods
  }

  // Public methods - called from tests
  async validateTokenConnection(token: string, org: string): Promise<boolean> {
    // Validation logic
  }

  async getTestPlans(
    token: string,
    org: string,
    project: string
  ): Promise<any[]> {
    // Uses makeRequest() internally
  }

  filterTestPlans(plans: any[]): any[] {
    // Filter logic
  }
}
```

**Access Modifiers:**
```typescript
class Example {
  public prop = 'visible everywhere';        // Default
  private prop = 'only in this class';       // ⬅ Hide implementation
  protected prop = 'in class + subclasses';  // For inheritance

  constructor(value: string) {
    this.prop = value;  // Set in constructor
  }

  public method() { }                        // Tests call this
  private helper() { }                       // Internal use only
}

// Usage
const ex = new Example('test');
ex.method();           // ✅ Works
ex.helper();           // ❌ Compile error
ex.prop;               // Depends on access modifier
```

**Inheritance (Page Object Hierarchy):**
```typescript
// Base class for all API pages
abstract class BasePage {
  protected page: Page;
  protected baseUrl: string = 'https://dev.azure.com';

  constructor(page: Page) {
    this.page = page;
  }

  protected async makeRequest(url: string, token: string): Promise<any> {
    // Shared HTTP logic
  }
}

// Specific pages inherit
export class ADOLoginPage extends BasePage {
  async validateTokenConnection(token: string, org: string): Promise<boolean> {
    // Uses inherited page and makeRequest()
  }
}

export class ADOTestPointsPage extends BasePage {
  async getTestPointsForSuite(...): Promise<any[]> {
    // Also uses inherited properties
  }
}
```

---

### 4. Error Handling

**What it is:** Gracefully managing failures without crashing

**Try-Catch Pattern (from ADOTestPointsPage.ts:94-101):**
```typescript
async getTestPlans(token: string, org: string, project: string): Promise<any[]> {
  try {
    const encodedProject = encodeURIComponent(project);
    const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/plans?api-version=7.0&$top=100`;

    const result = await this.makeRequest(url, token);

    if (result.ok && result.data.value) {
      return result.data.value;
    } else {
      console.log(`   ❌ Erro ao buscar planos`);
      return [];
    }
  } catch (error) {
    console.error('❌ Erro ao buscar test plans:', error);
    return [];  // Safe fallback
  }
}
```

**Typed Error Handling:**
```typescript
// Catch specific error types
try {
  await action();
} catch (error) {
  if (error instanceof TypeError) {
    console.error('Type mismatch:', error.message);
  } else if (error instanceof RangeError) {
    console.error('Value out of range:', error.message);
  } else {
    console.error('Unknown error:', error);
  }
}
```

**Custom Error Classes:**
```typescript
class ADOAPIError extends Error {
  constructor(
    public status: number,
    public endpoint: string,
    message: string
  ) {
    super(message);
    this.name = 'ADOAPIError';
  }
}

// Usage
if (!result.ok) {
  throw new ADOAPIError(
    result.status,
    url,
    `Failed to fetch test plans`
  );
}

try {
  // ...
} catch (error) {
  if (error instanceof ADOAPIError) {
    console.error(`API Error at ${error.endpoint}: ${error.message}`);
  }
}
```

**Assertion-Based Validation:**
```typescript
function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

// Usage
const token = process.env.ADO_TOKEN;
assert(token, 'ADO_TOKEN environment variable is required');
// From here, TypeScript knows token is not undefined

// From tests/ado-validation.spec.ts (lines 60-63)
if (!ADO_TOKEN) {
  console.error('❌ ERRO: Token não foi carregado do .env!');
  throw new Error('ADO_TOKEN não foi carregado');
}
```

---

### 5. Generics and Type Inference

**What it is:** Reusable components that work with any type

**Generic Function:**
```typescript
// Without generics (too specific)
function parseJSON(json: string): any {
  return JSON.parse(json);
}

// With generics (reusable, typed)
function parseJSON<T>(json: string): T {
  return JSON.parse(json);
}

// Usage
const plans: Plan[] = parseJSON<Plan[]>(jsonString);
const result: APIResponse = parseJSON<APIResponse>(jsonString);
```

**Generic Class (ReportManager):**
```typescript
// From utils/reportManager.ts (lines 29-64)
export class ReportManager {
  private reportsDir: string;
  private oldReportsDir: string;
  private maxRecentReports: number = 3;

  constructor(reportsDir: string = 'ado-reports', maxRecentReports: number = 3) {
    this.reportsDir = reportsDir;
    this.oldReportsDir = path.join(reportsDir, 'old');
    this.maxRecentReports = maxRecentReports;
  }

  archiveOldReports(): void {
    // Generic file handling - works for any report type
    const files = fs.readdirSync(this.reportsDir)
      .filter(file => /ado-validation.*\.(json|csv|html)$/.test(file))
      .sort((a, b) => b.time - a.time);
  }
}
```

**Type Inference:**
```typescript
// TypeScript infers types automatically
const name = 'Alice';           // name: string
const age = 30;                 // age: number
const active = true;            // active: boolean
const items = [1, 2, 3];        // items: number[]

// In functions
const response = await fetch(url);  // response: Response
const json = await response.json(); // json: any (needs explicit type)

// Explicitly specify when inference isn't enough
const json: Plan[] = await response.json();
```

**Conditional Types:**
```typescript
type Flatten<T> = T extends Array<infer U> ? U : T;

type Str = Flatten<string[]>;      // string
type Num = Flatten<number>;        // number
type Bool = Flatten<boolean[]>;    // boolean
```

---

## Architecture & Project Structure

### Directory Layout
```
c:\VALE\
├── pages/                                    # Page Object Model
│   ├── ADOLoginPage.ts                      # Authentication & plans
│   ├── ADOTestPointsPage.ts                 # Test points & attachments
│   └── ADOReportPage.ts                     # Report generation
│
├── utils/                                    # Shared utilities
│   ├── logger.ts                            # File logging (FileLogger class)
│   └── reportManager.ts                     # Report lifecycle management
│
├── tests/                                    # Test specifications
│   ├── ado-validation.spec.ts               # Main test (3 steps)
│   └── debug-*.spec.ts                      # Debug/exploration tests
│
├── ado-reports/                             # Generated artifacts
│   ├── ado-validation-2024-12-04.json       # Structured data
│   ├── ado-validation-2024-12-04.csv        # Spreadsheet format
│   ├── ado-validation-2024-12-04.html       # Visual report
│   └── old/                                 # Archived reports (>3)
│
├── test-logs/                               # Execution logs
│   └── test-2024-12-04T...log
│
├── playwright-report/                       # Playwright HTML report
│
├── .env                                      # Environment variables (git-ignored)
├── .gitignore                               # Excludes .env, node_modules
├── playwright.config.ts                    # Playwright configuration
├── tsconfig.json                            # TypeScript configuration
├── package.json                             # Dependencies & scripts
├── azure-pipelines.yml                      # CI/CD pipeline
├── DOCUMENTACAO.md                          # Portuguese documentation
├── README.md                                # Quick start guide
└── PLAYWRIGHT_TYPESCRIPT_GUIDE.md           # This file
```

### Component Responsibilities

**ADOLoginPage** (Authentication Layer)
```
Input:  token, org, project
Output: validated plans (filtered)

Methods:
  - validateTokenConnection() → bool
  - getTestPlans() → Plan[]
  - filterTestPlans() → Plan[]

Dependencies:
  - Playwright Page
  - HTTP Basic Auth
  - Base64 encoding
```

**ADOTestPointsPage** (Data Collection Layer)
```
Input:  token, org, project, planId, suiteId
Output: test results with attachment counts

Methods:
  - getSuitesForPlan() → Suite[]
  - getTestPointsForSuite() → TestPoint[]
  - filterPassedTestPoints() → TestPoint[]
  - getAttachmentsForTestResult() → Attachment[]
  - mapTestPointToResult() → TestResult

Dependencies:
  - Playwright Page
  - ADOLoginPage patterns
```

**ADOReportPage** (Report Generation Layer)
```
Input:  results[], summary{}
Output: JSON, CSV, HTML files

Methods:
  - calculateSummary() → Summary
  - generateJsonReport() → filename
  - generateCsvReport() → filename
  - generateHtmlReport() → filename

Dependencies:
  - File system (fs, path)
  - HTML templating
```

**FileLogger** (Logging Utility)
```
Input:  log messages (string)
Output: timestamped log file

Methods:
  - log() → void
  - section() → void
  - success() → void
  - error() → void
  - http() → void
  - stats() → void
  - finish() → void

Dependencies:
  - File system
  - Date/time
```

**ReportManager** (Artifact Lifecycle)
```
Input:  reports directory
Output: organized reports (keeps 3 recent, archives old)

Methods:
  - archiveOldReports() → void
  - listRecentReports() → string[]
  - getReportsDir() → string
  - getOldReportsDir() → string

Dependencies:
  - File system
  - Directory structure
```

### Execution Flow Diagram

```
                        ┌─────────────────────┐
                        │ npm test            │
                        │ (ado-validation)    │
                        └──────────┬──────────┘
                                   │
                        ┌──────────▼──────────┐
                        │ Load .env variables │
                        │ (ADO_TOKEN, etc)    │
                        └──────────┬──────────┘
                                   │
                     ┌─────────────▼─────────────┐
                     │                           │
        ┌────────────▼─────────┐    ┌────────────▼──────────┐
        │  STEP 1: Validate    │    │  STEP 2: Fetch Plans │
        │  Token Connection    │    │  & Filter (SIT/UAT)  │
        └─────────┬────────────┘    └────────────┬──────────┘
                  │                               │
                  │ ADOLoginPage                  │
                  │ ├─ makeRequest()              │
                  │ │  └─ Basic Auth              │
                  │ ├─ validateToken()            │
                  │ └─ getTestPlans()             │
                  │    └─ filterTestPlans()       │
                  │                               │
                  └───────────────┬───────────────┘
                                  │
                        ┌─────────▼──────────┐
                        │  STEP 3: Full Scan │
                        │  (847 test points)  │
                        └─────────┬──────────┘
                                  │
                        ┌─────────▼──────────┐
        ┌───────────────│For each plan:      │
        │               │ ├─ getSuites()     │
        │               │ │  ├─ getPoints()  │
        │               │ │  │  ├─ filter()  │
        │               │ │  │  └─ getAttach()│
        │               │ └─ mapResult()     │
        │               └────────────────────┘
        │
        └───────────────┐
                        │
        ┌───────────────▼──────────────┐
        │  Archive Old Reports (>3)    │
        │  ReportManager.archiveOld()  │
        └───────────────┬──────────────┘
                        │
        ┌───────────────▼──────────────┐
        │  Generate Reports            │
        │  ├─ JSON (raw data)           │
        │  ├─ CSV (Excel)               │
        │  └─ HTML (visual)             │
        └───────────────┬──────────────┘
                        │
        ┌───────────────▼──────────────┐
        │  Publish Results             │
        │  ├─ Playwright HTML Report   │
        │  ├─ JUnit XML Results        │
        │  └─ ADO Reports (artifacts)  │
        └───────────────┬──────────────┘
                        │
                        └─────────────────▶ EXIT (0 if 100% compliance, 1 otherwise)
```

---

## Code Walkthrough

### File 1: ADOLoginPage.ts (Lines 15-33)

**What it does:** Makes authenticated HTTP requests to Azure DevOps

```typescript
private async makeRequest(url: string, token: string): Promise<any> {
  // Step 1: Create Base64-encoded credentials
  const auth = Buffer.from(`:${token}`).toString('base64');
  //         ↑ Empty username, token as password
  //         Format: "":"token" encoded

  // Step 2: Make HTTP GET request with Auth header
  const response = await this.page.request.get(url, {
    headers: {
      'Authorization': `Basic ${auth}`,       // Required for Basic Auth
      'Content-Type': 'application/json',    // Expected response format
    },
  });

  // Step 3: Parse response
  return {
    status: response.status(),                 // HTTP status (200, 404, etc)
    ok: response.ok(),                         // true if 200-299
    data: await response.json().catch(() => ({})),  // Parse JSON or empty {}
  };
}
```

**Key Interview Concept:** HTTP Basic Authentication
- Username field left empty
- Password field contains PAT token
- Server decodes Base64 and validates

---

### File 2: ADOTestPointsPage.ts (Lines 155-183)

**What it does:** Maps raw API data to consistent test result format

```typescript
mapTestPointToResult(
  point: any,              // Raw API test point object
  planName: string,        // Plan name from parent
  suiteName: string,       // Suite name from parent
  attachmentCount: number  // Count of attachments
): any {
  const lastResult = point.results[0];  // Most recent execution
  const testCase = point.testCase;       // Test case object

  return {
    // Plan information
    planName,                                      // "SIT 2 - VBM"
    planId: point.planId || 'N/A',                // 29753
    suiteName,                                     // "O2C-00077_Dry Bulk"
    suiteId: point.suiteId || 'N/A',              // 31446
    
    // Test case identification
    testCaseId: testCase.id,                      // 31478
    testCaseName: testCase.name,                  // "Create PO ZHV - M2371N"
    
    // Execution details
    runId: lastResult.testRun.id,                 // 12345
    resultId: lastResult.id,                      // 67890
    status: lastResult.outcome,                   // "Passed"
    
    // Attachment evidence
    attachmentCount,                              // 0, 1, 2, ...
    hasAttachment: attachmentCount > 0,           // boolean
    
    // Audit information
    executedBy: lastResult.lastRunBy || 'Unknown',    // "Jorge Francisco"
    executedDate: lastResult.completedDate || 'N/A', // "2024-11-17T20:57:00Z"
  };
}
```

**Key Interview Concept:** Data Transformation
- Flattens nested API response
- Derives new fields (hasAttachment from count)
- Provides defaults for missing values

---

### File 3: utils/logger.ts (Lines 49-69)

**What it does:** Logs test events with timestamps to file and console

```typescript
log(message: string, level: 'INFO' | 'DEBUG' | 'WARN' | 'ERROR' = 'INFO'): void {
  // Create formatted timestamp
  const timestamp = new Date().toISOString();
  
  // Format log line
  const line = `[${timestamp}] [${level}] ${message}\n`;
  //            ISO format      Log level    Message
  
  // Output to console
  console.log(line.trim());
  
  // Output to file (append mode)
  this.writeRaw(line);
}

// Higher-level helper methods
success(message: string): void {
  this.log(`✅ ${message}`, 'INFO');  // Adds emoji
}

error(message: string): void {
  this.log(`❌ ${message}`, 'ERROR');
}

section(title: string): void {
  const separator = '─'.repeat(70);
  this.log(separator);
  this.log(`📌 ${title}`);
  this.log(separator);
}
```

**Key Interview Concept:** Structured Logging
- Timestamps enable tracking execution timing
- Log levels help filter during troubleshooting
- Persistent file log vs ephemeral console output

---

### File 4: utils/reportManager.ts (Lines 29-64)

**What it does:** Maintains report history by archiving old files

```typescript
archiveOldReports(): void {
  try {
    console.log('\n📦 Cleaning old reports...');

    // Step 1: Read all report files
    const files = fs.readdirSync(this.reportsDir)
      .filter(file => {
        // Exclude 'old' subdirectory
        if (file === 'old') return false;
        // Match: ado-validation-*.json|csv|html
        return /ado-validation.*\.(json|csv|html)$/.test(file);
      })
      .map(file => ({
        name: file,
        path: path.join(this.reportsDir, file),
        time: fs.statSync(path.join(this.reportsDir, file)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);  // Newest first
      //                 ↑
      //         Reverse sort by timestamp

    // Step 2: Keep only 3 most recent
    if (files.length > this.maxRecentReports) {
      //                           ↑ Config: 3
      const filesToArchive = files.slice(this.maxRecentReports);
      //                           ↑ Drop first 3, keep rest

      // Step 3: Move old reports
      for (const file of filesToArchive) {
        const destPath = path.join(this.oldReportsDir, file.name);
        fs.renameSync(file.path, destPath);  // Move to old/
        console.log(`   📁 Moved: ${file.name} → old/`);
      }

      console.log(`   ✅ ${filesToArchive.length} report(s) archived`);
    } else {
      console.log(`   ✅ No reports to archive (${files.length}/${this.maxRecentReports} recent)`);
    }
  } catch (error) {
    console.error('❌ Error archiving reports:', error);
  }
}
```

**Key Interview Concept:** File System Management
- Regex filtering for specific files
- mtime (modification time) sorting
- Safe `renameSync` for atomic move operation

---

### File 5: tests/ado-validation.spec.ts (Lines 185-220)

**What it does:** Core test loop iterating through all test points

```typescript
// For each test point that passed
for (const point of passedPoints) {
  totalProcessed++;  // Count for statistics
  totalPassed++;

  // Extract identifiers
  const testCaseId = point.testCase.id;
  const testCaseName = point.testCase.name;
  const lastResult = point.results[0];
  const runId = lastResult.testRun.id;      // Run identifier
  const resultId = lastResult.id;           // Result identifier

  // CRITICAL: Fetch attachments for this specific result
  const attachments = await testPoints.getAttachmentsForTestResult(
    ADO_TOKEN,
    ADO_ORG,
    ADO_PROJECT,
    runId,          // ← Which execution
    resultId        // ← Which result of that execution
  );

  // Count attachments (evidence)
  const attachmentCount = attachments.length;
  //                      ↑ 0 = no evidence ❌
  //                      ↑ >0 = has evidence ✅

  // Map to consistent format
  const result = testPoints.mapTestPointToResult(
    point,
    planName,
    suiteName,
    attachmentCount  // ← Key metric
  );

  resultsArray.push(result);  // Store for reporting

  // Log if missing attachments
  if (attachmentCount === 0) {
    totalWithoutAttachment++;  // Increment counter
    console.log(
      `       ⚠️  [${testCaseId}] ${testCaseName} - SEM ATTACHMENT`
    );
  }
}
```

**Key Interview Concept:** Nested Loop Iteration with Async Calls
- 3 nested loops (plans → suites → points)
- Each point requires separate attachment fetch
- Tracks violations for compliance reporting

---

## 50 Technical Questions & Answers

### Section 1: Playwright Fundamentals (10 questions)

**Q1: What is the difference between `page.goto()` and `page.navigate()`?**

A: `page.goto()` is the correct Playwright method. There is no `page.navigate()`. Use:
```typescript
await page.goto('https://dev.azure.com');
```

**Q2: Explain the three-level hierarchy: Browser → BrowserContext → Page**

A: 
- **Browser**: Complete instance (Chromium/Firefox/WebKit) - expensive to create
- **BrowserContext**: Isolated session with separate cookies/storage - reusable
- **Page**: Single tab within context - what you interact with

Relationship: 1 Browser → Multiple Contexts → Multiple Pages per Context

**Q3: What does `page.request.get()` do vs navigating to a URL?**

A: 
- `page.request.get()`: HTTP API request (no DOM, no JavaScript execution)
- `page.goto()`: Full browser navigation (loads DOM, runs JS, renders)

Use API requests for direct API testing without browser overhead.

**Q4: How does Playwright's locator auto-wait work?**

A: Locators automatically wait up to timeout (default 30s) for:
1. Element to be in DOM
2. Element to be visible
3. Element to become stable (not animating)
4. No other elements obscuring it

This eliminates need for `sleep()` or explicit waits.

**Q5: What's the difference between `page.locator()` and `page.querySelector()`?**

A:
- `page.locator()`: Playwright's locator (auto-wait, retry logic)
- `page.querySelector()`: Raw browser API (no retry, synchronous)

Always prefer `locator()` for test reliability.

**Q6: How do you handle Basic Auth in Playwright?**

A:
```typescript
const auth = Buffer.from(`:${token}`).toString('base64');
const response = await page.request.get(url, {
  headers: { 'Authorization': `Basic ${auth}` }
});
```

Base64 encode "username:password" (or ":token" if no username).

**Q7: What does `trace: 'on-first-retry'` do?**

A: Captures full execution trace (network, DOM, screenshots) only when test fails and retries. Saves storage vs always recording.

**Q8: Explain the difference between `retries` and retry logic within a test.**

A:
- **Config `retries`**: Playwright retries entire test (new browser context)
- **Within test**: Manual retry loop (same context, explicit retry)

Config retries are cleaner; within-test for specific operations.

**Q9: What is `fullyParallel` and why is it set to `false` in this project?**

A: `fullyParallel: true` runs multiple tests simultaneously. Set to `false` here because:
- ADO API has rate limits
- Sequential is safer for 847+ API calls
- Shared report output

**Q10: How do you capture screenshots only on failure?**

A:
```typescript
export default defineConfig({
  use: { screenshot: 'only-on-failure' }
});
```

This saves storage - only captures when test fails.

---

### Section 2: TypeScript Concepts (10 questions)

**Q11: What is an `interface` and why use it over `type`?**

A: Interface defines contract for objects:
```typescript
interface TestResult {
  testCaseId: number;
  testCaseName: string;
  hasAttachment: boolean;
}

const result: TestResult = {
  testCaseId: 123,
  testCaseName: 'Create PO',
  hasAttachment: true,
};
```

Interfaces are preferred for objects; types for primitives/unions.

**Q12: Explain what `async/await` does under the hood.**

A: `async/await` is syntactic sugar over Promises:
```typescript
// These are equivalent:
// Before
function getFn() {
  return fetch(url).then(r => r.json()).then(d => d);
}

// After (async/await)
async function getFn() {
  const r = await fetch(url);
  return await r.json();
}
```

`await` pauses execution until Promise resolves.

**Q13: What's the difference between `Promise.all()` and loops with `await`?**

A:
- `Promise.all()`: Parallel - waits for all simultaneously
- Loops with `await`: Sequential - waits for each before next

For this project (sequential = safer):
```typescript
for (const plan of plans) {
  const suites = await getSuites(plan);  // Waits before next
}
```

**Q14: When would you use `private` vs `protected` access modifiers?**

A:
- `private`: Only accessible in this class (hide implementation)
- `protected`: Accessible in this class + subclasses (allow inheritance)
- `public`: (default) accessible everywhere

Use `private` to hide HTTP logic; `protected` for base classes.

**Q15: What does `type Flatten<T> = T extends Array<infer U> ? U : T;` do?**

A: Conditional type that extracts array element type:
```typescript
type A = Flatten<string[]>;  // string
type B = Flatten<number>;    // number
```

Advanced TypeScript - useful for generic utilities.

**Q16: How do you throw and catch typed errors?**

A:
```typescript
class ADOError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

try {
  if (!result.ok) throw new ADOError(result.status, 'Failed');
} catch (e) {
  if (e instanceof ADOError) console.error(`API Error: ${e.status}`);
}
```

Custom error classes enable type-safe error handling.

**Q17: What is type inference and when does it fail?**

A: TypeScript infers types automatically:
```typescript
const name = 'Alice';     // string (inferred)
const items = [1, 2, 3];  // number[] (inferred)
const json = data.parse(); // any (inferred - often wrong)
```

Inference fails with `any` types or complex nested structures. Explicit types help:
```typescript
const json: TestResult[] = data.parse();
```

**Q18: Explain union types and when to use them.**

A: Union types allow multiple specific values:
```typescript
type Status = 'Passed' | 'Failed' | 'Blocked';

function handleStatus(status: Status) {
  if (status === 'Passed') { }      // ✅ Type-safe
  if (status === 'Unknown') { }     // ❌ Compile error
}
```

Preferred over `string` when values are limited and known.

**Q19: What does `Record<K, V>` do?**

A: Creates an object type with specific keys and value type:
```typescript
type Plans = Record<string, { total: number; with: number }>;

const summary: Plans = {
  'SIT 2 - VBM': { total: 450, with: 445 },
  'SIT 2 - Accenture': { total: 320, with: 318 },
};
```

Useful for dynamic objects with consistent structure.

**Q20: What's the difference between `throw` and `expect().toBe()`?**

A:
- `throw`: Stops test immediately with error
- `expect()`: Assertion - logs failure but continues (Playwright retries)

Both fail test; `expect` more graceful for Playwright retries.

---

### Section 3: Azure DevOps & REST API (10 questions)

**Q21: What is a PAT token and why use it instead of password?**

A: Personal Access Token:
- Temporary, revocable credentials
- Limited scopes (vs full user password)
- Cannot use for interactive login (API only)
- Generated in ADO Security settings
- Expires based on configuration

Safer than storing user passwords.

**Q22: Explain the endpoint: `GET /_apis/testplan/plans?api-version=7.0`**

A: 
- **Method**: GET (retrieve data)
- **Path**: `/_apis/testplan/plans` (all test plans in organization)
- **Query**: `api-version=7.0` (ADO API version)
- **Result**: JSON array of Plan objects with IDs, names, properties

**Q23: What does `encodeURIComponent()` do and why is it needed?**

A: Encodes special characters for URLs:
```typescript
// Without encoding (WRONG - space breaks URL)
url = `.../${org}/SAP S4 - Wave 1/...`;

// With encoding (CORRECT)
const project = encodeURIComponent('SAP S4 - Wave 1');
url = `.../${org}/${project}/...`;
// Result: SAP%20S4%20-%20Wave%201
```

Required for URLs with spaces, special characters.

**Q24: What information does a TestPoint object contain?**

A: TestPoint represents execution of a test case:
```typescript
{
  id: 12345,                    // Test point ID
  planId: 29753,               // Plan ID
  suiteId: 31446,              // Suite ID
  testCase: { id: 31478, name: 'Create PO' },
  results: [{
    id: 67890,
    outcome: 'Passed',         // Passed | Failed | Blocked | etc
    testRun: { id: 999 },      // Which test run
    completedDate: '2024-11-17T20:57:00Z',
    lastRunBy: 'Jorge Francisco'
  }]
}
```

Key: nested `results` array (multiple executions per point).

**Q25: How does filtering for "Passed" tests work?**

A: 
```typescript
// From ADOTestPointsPage.ts
filterPassedTestPoints(testPoints: any[]): any[] {
  return testPoints.filter((point) => {
    if (!point.results || point.results.length === 0) return false;
    
    const lastResult = point.results[0];
    return lastResult.outcome === 'Passed';  // Only Passed status
  });
}
```

Checks most recent execution (results[0]) for exact "Passed" status.

**Q26: What endpoint retrieves attachments and what are its parameters?**

A:
```
GET /{org}/{project}/_apis/testresults/{runId}/attachments?api-version=7.0&resultId={resultId}
```

Parameters:
- **runId**: Test run identifier (from TestPoint.results[].testRun.id)
- **resultId**: Result identifier (from TestPoint.results[].id)
- **api-version**: 7.0

Returns array of Attachment objects (empty if no evidence).

**Q27: How is HTTP Basic Auth different from OAuth?**

A:
- **Basic Auth**: Username:Password in Base64, sent with every request
  - Simpler but less secure (token visible in each request)
  - Used by ADO for PAT tokens
  
- **OAuth**: Complex handshake, returns opaque token, scoped permissions
  - More secure, standard for user delegation
  - Not used here

Basic Auth is fine for server-to-server (CI/CD) with PAT tokens.

**Q28: What does `api-version=7.0` mean and what happens if you use wrong version?**

A: Azure DevOps API versioning:
- Different versions support different fields/endpoints
- 7.0 is current stable version
- Wrong version → 404 or missing fields in response
- Documented in [ADO REST API docs](https://docs.microsoft.com/rest/api/azure/devops)

**Q29: How would you handle API rate limiting?**

A: ADO enforces rate limits (usually permissive for server-to-server):
```typescript
// Implement exponential backoff on 429 (Too Many Requests)
let attempts = 0;
while (attempts < 3) {
  const response = await fetch(url);
  if (response.status === 429) {
    await delay(Math.pow(2, attempts) * 1000);  // 1s, 2s, 4s
    attempts++;
  } else {
    return response;
  }
}
```

**Q30: Explain the response structure `{ value: [...], count: N }`**

A: ADO API wraps results:
```typescript
// API Response
{
  value: [                    // ← Actual data array
    { id: 1, name: 'Plan 1' },
    { id: 2, name: 'Plan 2' },
  ],
  count: 2                    // ← Total count
}

// Usage
const plans = result.data.value;  // Extract array
```

Always access `.value` to get actual items.

---

### Section 4: Error Handling & Reliability (10 questions)

**Q31: What's the difference between a flaky and a failing test?**

A:
- **Failing**: Consistently fails (actual bug)
- **Flaky**: Sometimes passes, sometimes fails (timing, state issues)

Flaky tests are caused by:
- Race conditions (async not awaited)
- Timing assumptions (without waits)
- Shared state between tests
- External service unreliability

**Q32: How would you debug a timeout error?**

A: Increase timeout gradually:
```typescript
test('timeout test', async ({ page }) => {
  await page.goto(url, { timeout: 60000 });  // 60s instead of 30s
  await expect(page.locator('.result')).toBeVisible({ timeout: 20000 });
});
```

If still times out:
- Check network (console.log the request)
- Verify selector is correct
- Look for page loading errors
- Enable trace for investigation

**Q33: When would you use `expect().toThrow()` in this project?**

A: This project doesn't have DOM elements throwing errors, but:
```typescript
test('invalid token throws', async ({ page }) => {
  const login = new ADOLoginPage(page);
  
  expect(async () => {
    await login.validateTokenConnection('invalid', org);
  }).rejects.toThrow('Token invalid');
});
```

Use for validating error scenarios in API calls.

**Q34: Explain the concept of "retryability" - what makes a test safe to retry?**

A: Safe to retry if:
- ✅ No permanent side effects (read-only ADO queries)
- ✅ Idempotent (same input = same output)
- ✅ No state dependency (each test isolated)
- ✅ No timing assumptions (relies on waits, not sleep)

This project is retryable - queries don't modify ADO data.

**Q35: How do you prevent test interdependence?**

A: 
```typescript
test.describe.serial('Sequential', () => {
  // If you MUST run sequentially, group tests
  test('Step 1', async () => { });
  test('Step 2', async () => { });  // Depends on Step 1
});

// Better: each test independent
test('Query plans', async ({ browser }) => {
  const context = await browser.newContext();  // ← Fresh context
  // Test runs independently
  await context.close();
});

test('Query suites', async ({ browser }) => {
  const context = await browser.newContext();  // ← Fresh context
  // This test doesn't depend on previous
  await context.close();
});
```

Each test gets fresh context (isolated cookies, storage).

**Q36: What's the purpose of `test.beforeAll()` vs `beforeEach()`?**

A:
- `beforeAll()`: Runs ONCE before all tests in group (setup expensive resources)
- `beforeEach()`: Runs BEFORE EACH test (reset state between tests)

This project uses `beforeAll` to initialize pages once (expensive).

**Q37: How would you add retry logic for API calls?**

A:
```typescript
async function fetchWithRetry(
  fn: () => Promise<any>,
  maxRetries: number = 3
): Promise<any> {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        await new Promise(r => setTimeout(r, 1000 * Math.pow(2, i)));
      }
    }
  }
  
  throw lastError;
}

// Usage
const plans = await fetchWithRetry(() => 
  login.getTestPlans(token, org, project)
);
```

**Q38: What happens if .env is missing?**

A: From tests/ado-validation.spec.ts (lines 20-41):
```typescript
let envPath = '';
for (const tryPath of pathOptions) {
  if (fs.existsSync(tryPath)) {
    envPath = tryPath;
    break;
  }
}

if (envPath) {
  dotenv.config({ path: envPath });
} else {
  console.error('❌ ERRO: Arquivo .env não encontrado');
  // ADO_TOKEN will be undefined
}

if (!ADO_TOKEN) {
  throw new Error('ADO_TOKEN não foi carregado');
}
```

Test fails with clear error message.

**Q39: How do you validate API responses?**

A:
```typescript
const result = await this.makeRequest(url, token);

// Check status
if (!result.ok) {
  console.log(`❌ Error: Status ${result.status}`);
  return [];  // Safe fallback
}

// Check structure
if (!result.data.value) {
  console.log(`❌ Unexpected response structure`);
  return [];
}

// Check content
const plans = result.data.value;
if (plans.length === 0) {
  console.log(`⚠️  No plans found`);
}

return plans;
```

Defensive validation at each step.

**Q40: What's the difference between error handling in production vs tests?**

A:
- **Production**: Log errors, return user-friendly messages, continue
- **Tests**: Throw or fail assertion, stop execution, report clearly

This project logs errors but returns empty arrays to continue:
```typescript
// Log the error
console.error('❌ Erro ao buscar test plans:', error);

// Return safe default
return [];  // ← Don't crash, continue with empty
```

---

### Section 5: Page Object Model & Architecture (10 questions)

**Q41: Why use Page Object Model instead of inline selectors in tests?**

A: 
- **Without POM** (Bad):
  ```typescript
  test('Get plans', async ({ page }) => {
    const response = await page.request.get('https://dev.azure.com/...');
    // If endpoint changes, update this test
  });
  ```

- **With POM** (Good):
  ```typescript
  test('Get plans', async ({ browser }) => {
    const login = new ADOLoginPage(page);
    const plans = await login.getTestPlans(...);
    // If endpoint changes, update only ADOLoginPage.ts
  });
  ```

POM provides single source of truth.

**Q42: How is ADOTestPointsPage different from ADOLoginPage?**

A:
- **ADOLoginPage**: Authentication, token validation, test plan retrieval
- **ADOTestPointsPage**: Test points, suites, attachments, result mapping

Each handles different concern (single responsibility).

**Q43: Why is `makeRequest()` private instead of public?**

A:
```typescript
// Private (encapsulation)
private async makeRequest(url: string, token: string): Promise<any> {
  // HTTP logic - implementation detail
}

// Public (high-level interface)
public async getTestPlans(...): Promise<any[]> {
  // Uses makeRequest() internally
  return await this.makeRequest(url, token);
}
```

Hides implementation, exposes only high-level methods. Easier to refactor internals.

**Q44: What would happen if you passed the wrong API version to an endpoint?**

A: ADO might:
- Return 404 (endpoint doesn't exist in that version)
- Return data missing expected fields
- Throw validation error

Good practice: test with actual ADO instance and document API version requirements.

**Q45: How would you add a new page object for a different feature?**

A:
```typescript
// New page object
export class ADOReportsPage {
  constructor(private page: Page) {}

  private baseUrl = 'https://dev.azure.com';

  async getReport(org: string, project: string, reportId: number): Promise<any> {
    // Specific implementation
  }

  // Inherit shared makeRequest if extending BasePage
  private async makeRequest(...) { }
}

// Use in test
test('Get report', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const reports = new ADOReportsPage(page);
  const report = await reports.getReport(org, project, id);
  
  expect(report).toBeTruthy();
});
```

**Q46: Why initialize page objects in `beforeAll()` instead of `beforeEach()`?**

A:
- **beforeAll()**: Initialize once (saves time)
  ```typescript
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    loginPage = new ADOLoginPage(page);  // Reused
  });
  ```

- **beforeEach()**: Initialize each test (slower but safer)
  ```typescript
  test.beforeEach(async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    loginPage = new ADOLoginPage(page);  // Fresh each time
  });
  ```

This project uses `beforeAll` because ADO queries are read-only and stateless.

**Q47: What is dependency injection and how does this project use it?**

A: Injecting dependencies into classes:
```typescript
// Dependency injection via constructor
export class ADOLoginPage {
  constructor(page: Page) {  // ← Page is injected
    this.page = page;
  }
}

// Usage
test('...', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const login = new ADOLoginPage(page);  // ← Inject dependency
});
```

Enables:
- Testing with mock pages
- Reusing page objects
- Loose coupling

**Q48: How would you test a page object in isolation?**

A:
```typescript
test('ADOLoginPage filters plans correctly', async () => {
  // Don't need Playwright - testing pure JavaScript
  const login = new ADOLoginPage(null as any);  // Mock page
  
  const mockPlans = [
    { id: 1, name: 'SIT 2 - VBM' },      // Keep
    { id: 2, name: 'Master' },            // Filter out
    { id: 3, name: 'UAT - Accenture' },  // Keep
  ];
  
  const filtered = login.filterTestPlans(mockPlans);
  
  expect(filtered).toHaveLength(2);
  expect(filtered.map(p => p.name)).toContain('SIT 2 - VBM');
});
```

Can test logic without browser when it's pure JavaScript.

**Q49: How do you handle cross-page navigation if one page needs to call another?**

A: **Avoid** circular dependencies:
```typescript
// ❌ BAD: Circular dependency
class ADOLoginPage {
  constructor(private testPoints: ADOTestPointsPage) {}  // Circular!
}

class ADOTestPointsPage {
  constructor(private login: ADOLoginPage) {}  // Circular!
}

// ✅ GOOD: Share data, not objects
test('Complete flow', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const login = new ADOLoginPage(page);
  const plans = await login.getTestPlans(...);
  
  const testPoints = new ADOTestPointsPage(page);
  for (const plan of plans) {
    const suites = await testPoints.getSuitesForPlan(...);
  }
});
```

Page objects share the page instance, not each other.

**Q50: If the ADO API changed its response structure, what would break and why?**

A: Several things might break:
```typescript
// In ADOLoginPage.ts (line 85)
if (result.data.value) {  // ❌ Would fail if API changes
  const plans = result.data.value;
}

// In ADOTestPointsPage.ts (line 174)
const runId = lastResult.testRun.id;  // ❌ Would fail if structure changes

// In mapTestPointToResult (line 165)
const lastResult = point.results[0];  // ❌ Would fail if no results
```

**Solution**: Add validation and version checks:
```typescript
// Validate response structure
if (!result.data || !Array.isArray(result.data.value)) {
  throw new Error(`Unexpected API response structure: ${JSON.stringify(result.data)}`);
}

// Add API version contract
const API_VERSION = '7.0';
if (result.headers['api-version'] !== API_VERSION) {
  console.warn(`API version mismatch`);
}
```

---

## Live Coding Exercises

### Exercise 1: Create a TypeScript class for caching API responses

**Task:** Write a generic cache class that:
- Stores API responses with TTL (time-to-live)
- Returns cached data if fresh
- Fetches new data if expired
- Has clear() method to reset

**Starter Code:**
```typescript
class ResponseCache<T> {
  private cache: Map<string, { data: T; timestamp: number }> = new Map();
  private ttl: number = 60000;  // 60 seconds

  constructor(ttlSeconds: number = 60) {
    this.ttl = ttlSeconds * 1000;
  }

  // TODO: Implement get() method
  // TODO: Implement set() method
  // TODO: Implement clear() method
  // TODO: Implement has() method
}
```

**Solution:**
```typescript
class ResponseCache<T> {
  private cache: Map<string, { data: T; timestamp: number }> = new Map();
  private ttl: number = 60000;

  constructor(ttlSeconds: number = 60) {
    this.ttl = ttlSeconds * 1000;
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    const isExpired = Date.now() - entry.timestamp > this.ttl;
    if (isExpired) {
      this.cache.delete(key);
      return undefined;
    }

    return entry.data;
  }

  set(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  clear(): void {
    this.cache.clear();
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }
}

// Usage
const cache = new ResponseCache<any[]>(120);  // 2 minute TTL
cache.set('plans', plans);
const cached = cache.get('plans');
```

---

### Exercise 2: Enhance error handling with custom error class

**Task:** Create a custom error class for ADO API errors that:
- Extends Error
- Captures status code, endpoint, response body
- Has toString() for logging
- Differentiates between client/server errors

**Starter Code:**
```typescript
class ADOAPIError extends Error {
  // TODO: Properties
  // TODO: Constructor
  // TODO: toString() method
  // TODO: isClientError() method
  // TODO: isServerError() method
}
```

**Solution:**
```typescript
class ADOAPIError extends Error {
  public readonly status: number;
  public readonly endpoint: string;
  public readonly responseBody: string;

  constructor(
    status: number,
    endpoint: string,
    message: string,
    responseBody: string = ''
  ) {
    super(message);
    this.name = 'ADOAPIError';
    this.status = status;
    this.endpoint = endpoint;
    this.responseBody = responseBody;

    Object.setPrototypeOf(this, ADOAPIError.prototype);
  }

  toString(): string {
    return `[${this.name}] ${this.status} at ${this.endpoint}: ${this.message}`;
  }

  isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  isServerError(): boolean {
    return this.status >= 500;
  }

  isRetryable(): boolean {
    return this.status === 429 || this.isServerError();
  }
}

// Usage
try {
  if (!result.ok) {
    throw new ADOAPIError(
      result.status,
      url,
      `Failed to fetch test plans`,
      JSON.stringify(result.data)
    );
  }
} catch (error) {
  if (error instanceof ADOAPIError) {
    console.error(error.toString());
    if (error.isRetryable()) {
      // Implement exponential backoff
    }
  }
}
```

---

### Exercise 3: Implement pagination for large API responses

**Task:** Add pagination support to fetch all test plans (even if >100)

**Challenge:** ADO API uses `$top` and `$skip` parameters

**Starter Code:**
```typescript
async function getAllTestPlans(
  token: string,
  org: string,
  project: string,
  pageSize: number = 100
): Promise<any[]> {
  // TODO: Fetch all pages
  // TODO: Handle pagination
  // TODO: Combine results
}
```

**Solution:**
```typescript
async function getAllTestPlans(
  token: string,
  org: string,
  project: string,
  pageSize: number = 100
): Promise<any[]> {
  const allPlans: any[] = [];
  let skip = 0;
  let hasMore = true;

  while (hasMore) {
    const encodedProject = encodeURIComponent(project);
    const url = 
      `https://dev.azure.com/${org}/${encodedProject}/_apis/testplan/plans?` +
      `api-version=7.0&$top=${pageSize}&$skip=${skip}`;

    const result = await makeRequest(url, token);

    if (!result.ok || !result.data.value) {
      break;
    }

    const plans = result.data.value;
    allPlans.push(...plans);

    // Check if more pages
    if (plans.length < pageSize) {
      hasMore = false;
    } else {
      skip += pageSize;
    }
  }

  return allPlans;
}

// Usage
const allPlans = await getAllTestPlans(token, org, project);
console.log(`Fetched ${allPlans.length} test plans`);
```

---

### Exercise 4: Create a test retry decorator

**Task:** Write a decorator/function that retries a test function with exponential backoff

**Starter Code:**
```typescript
function retry(
  maxAttempts: number = 3,
  baseDelay: number = 1000
) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    // TODO: Wrap original function with retry logic
  };
}
```

**Solution:**
```typescript
function retry(
  maxAttempts: number = 3,
  baseDelay: number = 1000
) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      let lastError: Error | undefined;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          lastError = error as Error;
          
          if (attempt < maxAttempts) {
            const delay = baseDelay * Math.pow(2, attempt - 1);
            console.log(
              `Attempt ${attempt} failed. Retrying in ${delay}ms...`
            );
            await new Promise(r => setTimeout(r, delay));
          }
        }
      }

      throw new Error(
        `Failed after ${maxAttempts} attempts: ${lastError?.message}`
      );
    };

    return descriptor;
  };
}

// Usage
class APIClient {
  @retry(3, 1000)
  async getTestPlans(token: string, org: string, project: string) {
    return fetch(`...`);
  }
}
```

---

### Exercise 5: Implement parallel processing with rate limiting

**Task:** Process 847 test points, but limit to 5 concurrent API calls

**Starter Code:**
```typescript
async function processWithLimit<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  limit: number = 5
): Promise<R[]> {
  // TODO: Process items with concurrency limit
}
```

**Solution:**
```typescript
async function processWithLimit<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  limit: number = 5
): Promise<R[]> {
  const results: R[] = [];
  const executing: Promise<void>[] = [];

  for (const item of items) {
    const promise = Promise.resolve()
      .then(async () => {
        const result = await processor(item);
        results.push(result);
      })
      .catch(error => {
        console.error(`Error processing item:`, error);
      });

    executing.push(promise);

    if (executing.length >= limit) {
      await Promise.race(executing);
      executing.splice(executing.findIndex(p => p === promise), 1);
    }
  }

  await Promise.all(executing);
  return results;
}

// Usage
const attachmentCounts = await processWithLimit(
  testPoints,
  async (point) => {
    return await getAttachmentsForTestResult(
      token,
      org,
      project,
      point.results[0].testRun.id,
      point.results[0].id
    );
  },
  5  // Max 5 concurrent requests
);
```

---

## Cheat Sheets

### Playwright Quick Reference

```typescript
// Browser & Context
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

// Navigation
await page.goto('https://example.com');

// Locators
page.locator('#id')
page.locator('.class')
page.locator('text=Button')
page.locator('button:has-text("Click")')

// Wait & Assert
await expect(page.locator('.loader')).toBeHidden();
await expect(page).toHaveTitle('Title');

// API Requests
const response = await page.request.get(url, { headers });
const json = await response.json();

// Screenshots & Traces
await page.screenshot({ path: 'screenshot.png' });
await context.tracing.start({ screenshots: true });
await context.tracing.stop({ path: 'trace.zip' });

// Cleanup
await context.close();
await browser.close();
```

### TypeScript Quick Reference

```typescript
// Types
type Name = string;
type Age = number;
type Union = Name | Age;

// Interfaces
interface User {
  name: string;
  age: number;
  email?: string;  // Optional
}

// Generics
function identity<T>(x: T): T { return x; }

// Async/Await
async function fetch(): Promise<Data> {
  const response = await http.get(url);
  return response;
}

// Error Handling
try {
  await action();
} catch (error) {
  console.error(error);
}

// Classes
class User {
  constructor(private name: string) {}
  getName(): string { return this.name; }
}

// Arrays
const arr: number[] = [1, 2, 3];
arr.forEach(item => console.log(item));
arr.filter(x => x > 2);
arr.map(x => x * 2);
```

### Azure DevOps API Quick Reference

```typescript
// Base URL pattern
https://dev.azure.com/{org}/{project}/_apis/{path}?api-version=7.0

// Test Plans
GET /_apis/testplan/plans

// Test Suites
GET /_apis/testplan/{planId}/suites

// Test Points
GET /_apis/testplan/{planId}/suites/{suiteId}/testpoints

// Attachments
GET /_apis/testresults/{runId}/attachments?resultId={resultId}

// Authentication
headers: { 'Authorization': `Basic ${btoa(':' + token)}` }

// Query Parameters
$top=100          // Page size
$skip=100         // Pagination offset
api-version=7.0   // API version
```

---

## Interview Cheat Sheet (5-Minute Summary)

### Three Key Patterns in VALE Project

1. **Page Object Model**
   - Encapsulate API logic in classes
   - Pages = `ADOLoginPage`, `ADOTestPointsPage`, `ADOReportPage`
   - Tests call high-level methods

2. **Async/Await + Error Handling**
   - Sequential loops for safe API calls
   - Try-catch with safe fallbacks
   - Log errors, return empty arrays

3. **REST API Integration**
   - Basic Auth with PAT tokens
   - Flatten nested responses
   - Validate structure at each step

### TypeScript Essentials

- **Interfaces**: Define contracts (`interface TestResult { }`)
- **Types**: Union types for specific values (`'Passed' | 'Failed'`)
- **Classes**: Encapsulation with private/public methods
- **Generics**: Reusable components (`Promise<T>`)
- **Async**: Always `await` promises, use try-catch

### Playwright Essentials

- **Locators**: Auto-wait with retry logic
- **Page Objects**: Encapsulate interactions
- **API Requests**: `page.request.get()` for HTTP
- **Fixtures**: Setup/teardown with `beforeAll/beforeEach`
- **Config**: Timeouts, retries, parallel settings

---

**End of PLAYWRIGHT_TYPESCRIPT_GUIDE.md**

---

## References

- [Playwright Documentation](https://playwright.dev)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)
- [Azure DevOps REST API](https://docs.microsoft.com/rest/api/azure/devops)
- [HTTP Basic Authentication](https://en.wikipedia.org/wiki/Basic_access_authentication)
- [Page Object Model Pattern](https://www.selenium.dev/documentation/en/guidelines_and_recommendations/encouraged_practices/#page_object_models)

