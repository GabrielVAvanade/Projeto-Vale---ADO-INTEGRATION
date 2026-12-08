# Azure DevOps & REST API Comprehensive Guide
## Senior QA Engineer Interview Preparation

**Version:** 1.0  
**Date:** 2024-12-08  
**Focus:** ADO Integration, REST API Architecture, CI/CD Pipeline

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Azure DevOps Overview](#azure-devops-overview)
3. [REST API Deep Dive](#rest-api-deep-dive)
4. [Test Automation Integration](#test-automation-integration)
5. [CI/CD Pipeline Analysis](#cicd-pipeline-analysis)
6. [REST API Fundamentals](#rest-api-fundamentals)
7. [50+ Interview Questions](#50-interview-questions)
8. [Common Patterns & Error Handling](#common-patterns--error-handling)
9. [Azure DevOps Cheat Sheet](#azure-devops-cheat-sheet)

---

## Executive Summary

### What Azure DevOps Is

Azure DevOps (ADO) is a cloud-based platform for:
- **Version Control**: Git repositories
- **Build & Release**: CI/CD pipelines
- **Test Management**: Test plans, test suites, results tracking
- **Work Tracking**: Issues, epics, sprints
- **Artifacts**: Package management

### VALE Project Focus

The VALE project integrates with ADO's **Test Management** API:
- **Purpose**: Validate that passed tests have evidence (attachments)
- **Scope**: Query 847+ test results across 11+ test plans
- **Output**: Compliance reports (JSON, CSV, HTML)
- **Integration**: Azure Pipelines for CI/CD automation

### Tech Stack for ADO Integration
```
REST API (HTTP)          → Query test data
PAT Tokens (Auth)        → Secure authentication
JSON Responses           → Structured data
API Versioning (v7.0)    → Consistent interface
Playwright HTTP Client   → Make requests
Azure Pipelines          → Run scheduled/triggered tests
```

---

## Azure DevOps Overview

### Core Services

**1. Azure Repos**
- Git-based version control
- Pull request workflows
- Branch policies
- Code review

**2. Azure Pipelines**
- CI/CD automation
- Build and release stages
- Multi-platform support (Linux, Windows, macOS)
- Integration with external tools

**3. Azure Test Plans**
- Test case management
- Test plans (grouping)
- Test suites (organization)
- Test results tracking
- **← VALE uses this**

**4. Azure Artifacts**
- NuGet, npm, Python packages
- Maven, Universal packages
- Feed management

**5. Azure Boards**
- Backlog management
- Sprint planning
- Kanban boards
- Work item tracking

### ADO Organization Structure

```
Organization (VBM-IT-ADO)
└─ Project (SAP S4 - Wave 1)
   ├─ Test Plans (11 valid)
   │  ├─ SIT 2 - VBM (ID: 29753)
   │  ├─ SIT 2 - Accenture (ID: 31212)
   │  └─ ... (more plans)
   │
   ├─ Test Suites (per plan)
   │  └─ O2C-00077_Dry Bulk (suite in SIT 2 - VBM)
   │
   ├─ Test Points (per suite)
   │  └─ 847 total passed tests
   │
   ├─ Test Results (per execution)
   │  ├─ Outcome: Passed/Failed/Blocked
   │  └─ Attachments: Evidence screenshots, logs
   │
   └─ Repositories
      └─ VALE project source code
```

### Authentication Methods

**1. Personal Access Token (PAT)** ← VALE uses this
```
Created in: User Settings → Personal Access Tokens
Scopes: Test (Read & Write), Release (Read & Write)
Expiration: Configurable (1 year default)
Security: Can be revoked immediately
```

**2. Service Principal**
```
For machine-to-machine (CI/CD)
Created in Azure AD
Limited scopes
Better for unattended scenarios
```

**3. OAuth**
```
For user delegation
Requires interactive login
Used for browser-based apps
Not suitable for server-to-server
```

---

## REST API Deep Dive

### API Architecture Principles

**RESTful Design:**
```
REST = Representational State Transfer

Principles:
1. Resource-Based URLs
   GET /{org}/{project}/_apis/testplan/plans
   
2. Standard HTTP Methods
   GET = Retrieve
   POST = Create
   PUT = Update
   DELETE = Remove
   
3. Status Codes
   200 OK, 201 Created, 400 Bad Request, 401 Unauthorized,
   403 Forbidden, 404 Not Found, 429 Too Many Requests, 500 Server Error
   
4. JSON Responses
   Always structured, versioned, documented
```

### Authentication: HTTP Basic Auth

**Implementation in VALE:**
```typescript
// From pages/ADOLoginPage.ts (line 19)
const auth = Buffer.from(`:${token}`).toString('base64');
```

**How It Works:**
```
1. Take credentials: username:password
   For ADO: (empty):PAT_TOKEN_HERE
   
2. Encode as Base64
   "" + ":" + "abc123xyz789" → Base64 → "OmFiYzEyM3h5ejc4OQ=="
   
3. Add Authorization header
   Authorization: Basic OmFiYzEyM3h5ejc4OQ==
   
4. Server decodes and validates
   Looks up PAT token in database
   Grants access if valid
```

**Base64 Encoding (not encryption):**
```
✅ Base64 is ENCODING (reversible, not secure)
❌ Base64 is NOT encryption (anyone can decode)
✅ HTTPS encrypts the entire request (transport security)
✅ Secure because: HTTPS + transport encryption
```

**Code Implementation:**
```typescript
const response = await this.page.request.get(url, {
  headers: {
    'Authorization': `Basic ${auth}`,         // ← Header with token
    'Content-Type': 'application/json',      // ← Expected response
  },
});
```

### Test Management Endpoints

#### 1. Get All Test Plans
```
Endpoint: GET /{org}/{project}/_apis/testplan/plans
API Version: 7.0
Auth: Basic Auth (PAT)
Query Params:
  - $top: 100 (page size)
  - $skip: 0 (pagination)

Response Structure:
{
  "value": [
    {
      "id": 29753,
      "name": "SIT 2 - VBM",
      "description": "...",
      "url": "https://dev.azure.com/..."
    },
    { ... more plans ... }
  ],
  "count": 14
}
```

**VALE Usage (ADOLoginPage.ts:66-102):**
```typescript
async getTestPlans(
  token: string,
  org: string,
  project: string
): Promise<any[]> {
  const encodedProject = encodeURIComponent(project);
  const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/plans?api-version=7.0&$top=100`;
  
  const result = await this.makeRequest(url, token);
  
  if (result.ok && result.data.value) {
    return result.data.value;
  }
  return [];
}
```

#### 2. Get Test Suites for a Plan
```
Endpoint: GET /{org}/{project}/_apis/testplan/{planId}/suites
API Version: 7.0
Path Params:
  - planId: 29753 (from step 1)

Response:
{
  "value": [
    {
      "id": 31446,
      "name": "O2C-00077_Dry Bulk",
      "planId": 29753,
      "suiteType": "StaticTestSuite",
      "url": "https://..."
    },
    { ... more suites ... }
  ]
}
```

**VALE Usage (ADOTestPointsPage.ts:55-90):**
```typescript
async getSuitesForPlan(
  token: string,
  org: string,
  project: string,
  planId: number
): Promise<any[]> {
  const encodedProject = encodeURIComponent(project);
  const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`;
  
  const result = await this.makeRequest(url, token);
  
  if (result.ok && result.data.value) {
    return result.data.value;
  }
  return [];
}
```

#### 3. Get Test Points for a Suite
```
Endpoint: GET /{org}/{project}/_apis/testplan/{planId}/suites/{suiteId}/testpoints
API Version: 7.0
Path Params:
  - planId: 29753
  - suiteId: 31446 (from step 2)

Response:
{
  "value": [
    {
      "id": 12345,
      "planId": 29753,
      "suiteId": 31446,
      "testCase": {
        "id": 31478,
        "name": "Create PO ZHV - M2371N",
        "url": "https://..."
      },
      "results": [
        {
          "id": 67890,
          "outcome": "Passed",           // ← Key field
          "testRun": { "id": 999 },
          "completedDate": "2024-11-17T20:57:00.000Z",
          "lastRunBy": "Jorge Francisco"
        }
      ]
    },
    { ... more test points ... }
  ]
}
```

**VALE Usage (ADOTestPointsPage.ts:95-115):**
```typescript
async getTestPointsForSuite(
  token: string,
  org: string,
  project: string,
  planId: number,
  suiteId: number
): Promise<any[]> {
  const encodedProject = encodeURIComponent(project);
  const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/${planId}/suites/${suiteId}/testpoints?api-version=7.0`;
  
  const result = await this.makeRequest(url, token);
  
  if (result.ok && result.data.value) {
    return result.data.value;
  }
  return [];
}
```

#### 4. Filter Passed Tests
```
No separate API call - filter in code
(ADOTestPointsPage.ts:120-128)

Criteria:
- results array must exist
- results[0] is most recent
- outcome === "Passed" (exact match)
```

**VALE Usage:**
```typescript
filterPassedTestPoints(testPoints: any[]): any[] {
  return testPoints.filter((point) => {
    if (!point.results || point.results.length === 0) {
      return false;
    }
    const lastResult = point.results[0];
    return lastResult.outcome === 'Passed';  // ← Exact match
  });
}
```

#### 5. Get Attachments for Test Result
```
Endpoint: GET /{org}/{project}/_apis/testresults/{runId}/attachments
API Version: 7.0
Path Params:
  - runId: 999 (from test result)
Query Params:
  - resultId: 67890 (which result)

Response:
{
  "value": [
    {
      "id": "abc-123-def",
      "filename": "screenshot.png",
      "size": 45678,
      "url": "https://dev.azure.com/...",
      "contentType": "image/png"
    }
  ],
  "count": 1
}

// If no attachments:
{
  "value": [],
  "count": 0
}
```

**VALE Usage (ADOTestPointsPage.ts:133-153):**
```typescript
async getAttachmentsForTestResult(
  token: string,
  org: string,
  project: string,
  runId: number,
  resultId: number
): Promise<any[]> {
  const encodedProject = encodeURIComponent(project);
  const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testresults/${runId}/attachments?api-version=7.0&resultId=${resultId}`;
  
  const result = await this.makeRequest(url, token);
  
  if (result.ok && result.data.value) {
    return result.data.value;  // ← Array (empty if no attachments)
  }
  return [];
}
```

### Request/Response Data Structures

**Standard ADO API Response Wrapper:**
```typescript
{
  "value": any[],           // ← Actual data
  "count": number,          // ← Total items
  "continuationToken": string  // ← For pagination (optional)
}
```

**Always Access `.value`:**
```typescript
// ❌ WRONG
const plans = response.data;  // Undefined!

// ✅ CORRECT
const plans = response.data.value;  // The actual array
```

**Null/Undefined Handling:**
```typescript
// Defensive checks
if (!result.data) return [];
if (!result.data.value) return [];
if (!Array.isArray(result.data.value)) return [];

const items = result.data.value;
```

### HTTP Methods Used in VALE

| Method | Purpose | VALE Usage |
|--------|---------|-----------|
| GET | Retrieve data | Query plans, suites, points, attachments |
| POST | Create data | Not used (read-only project) |
| PUT | Update data | Not used (read-only project) |
| DELETE | Remove data | Not used (read-only project) |

**Why only GET?**
- VALE only validates test results
- No creation or modification needed
- Safer for CI/CD (no accidental changes)

---

## Test Automation Integration

### Test Plans

**What is a Test Plan?**
- Container for test execution
- Groups related test suites
- Tracks configurations, environments
- Manages test points and results

**VALE Filtering (ADOLoginPage.ts:107-129):**
```typescript
filterTestPlans(plans: any[]): any[] {
  return plans.filter((plan) => {
    // Include: Contains SIT or UAT
    const isSitOrUat =
      plan.name.includes('SIT') ||
      plan.name.includes('UAT') ||
      plan.name.includes('sit') ||
      plan.name.includes('uat');

    // Exclude: Master or DO NOT EXECUTE
    const isNotMaster = !plan.name.includes('Master');
    const isNotDoNotExecute = !plan.name.includes('DO NOT EXECUTE');

    return isSitOrUat && isNotMaster && isNotDoNotExecute;
  });
}
```

**Result:**
```
Total plans: 14
├─ SIT 2 - VBM ✅ (Included)
├─ SIT 2 - Accenture ✅ (Included)
├─ UAT - Final ✅ (Included)
├─ Master Test Repository ❌ (Excluded)
└─ DO NOT EXECUTE ❌ (Excluded)

Filtered: 11 plans
```

### Test Suites

**What is a Test Suite?**
- Logical grouping within plan
- Organizes test cases by feature/module
- Example: "O2C-00077_Dry Bulk"

**Suite Types:**
- **StaticTestSuite**: Manual grouping
- **DynamicTestSuite**: Query-based
- **RequirementTestSuite**: Linked to requirements

### Test Points

**What is a Test Point?**
- Assignment of test case to plan/suite
- Represents one "slot" for testing
- Multiple results possible (retested)

**Test Point Structure:**
```typescript
{
  id: 12345,                       // Test point ID (unique within suite)
  planId: 29753,                   // Which plan
  suiteId: 31446,                  // Which suite
  testCase: {
    id: 31478,                     // Test case ID (reusable)
    name: "Create PO ZHV - M2371N" // Human-readable name
  },
  results: [
    {
      id: 67890,                   // Result ID (unique)
      outcome: "Passed",           // Status
      testRun: { id: 999 },        // Which run
      completedDate: "2024-11-17T20:57:00Z",
      lastRunBy: "Jorge Francisco"
    },
    // ... previous runs (if re-tested)
  ]
}
```

**Key Concept:** One test point can have multiple results (if retested)

### Test Results

**What is a Test Result?**
- Outcome of single test execution
- Contains: status, date, executor, attachments
- Immutable (created when test completes)

**Possible Outcomes:**
- `Passed`: Test passed (green)
- `Failed`: Test failed (red)
- `Blocked`: Test couldn't run (blue)
- `NotApplicable`: Test not relevant (gray)
- `InProgress`: Test still running (yellow)
- `NotExecuted`: Test never run (not started)
- `Aborted`: Test stopped mid-execution

**VALE Focus:**
```typescript
// Only interested in Passed tests WITHOUT attachments
if (outcome === 'Passed' && attachmentCount === 0) {
  console.log(`⚠️ COMPLIANCE ISSUE: ${testCaseName}`);
}
```

### Attachments

**What are Attachments?**
- Evidence supporting test result
- Screenshots, logs, videos, documents
- Stored in ADO (or external storage)

**Attachment Metadata:**
```typescript
{
  id: "abc-123-def",           // Unique identifier
  filename: "screenshot.png",  // Original filename
  size: 45678,                 // Bytes
  url: "https://dev.azure.com/...",
  contentType: "image/png"
}
```

**Compliance Metric:**
```
attachmentCount > 0  → Passed WITH evidence ✅
attachmentCount = 0  → Passed WITHOUT evidence ❌ (violation)
```

### VALE Data Mapping

**Raw API Response → Standardized Format:**

```typescript
// Input: Raw test point
{
  id: 12345,
  testCase: { id: 31478, name: "Create PO" },
  results: [{
    id: 67890,
    outcome: "Passed",
    testRun: { id: 999 },
    completedDate: "2024-11-17T20:57:00Z",
    lastRunBy: "Jorge Francisco"
  }]
}

// Process: Get attachments
const attachments = await api.getAttachments(999, 67890);
const attachmentCount = attachments.length;  // 0 or more

// Output: Standardized TestResult
{
  planName: "SIT 2 - VBM",
  planId: 29753,
  suiteName: "O2C-00077_Dry Bulk",
  suiteId: 31446,
  testCaseId: 31478,
  testCaseName: "Create PO ZHV - M2371N",
  runId: 999,
  resultId: 67890,
  status: "Passed",
  attachmentCount: 0,                    // ← Key metric
  hasAttachment: false,                  // ← Derived field
  executedBy: "Jorge Francisco",
  executedDate: "2024-11-17T20:57:00Z"
}
```

---

## CI/CD Pipeline Analysis

### Azure Pipelines Architecture

**File:** `azure-pipelines.yml` (lines 1-107)

**Trigger Events:**
```yaml
trigger:
  - main      # Run on push to main
  - develop   # Run on push to develop

pr:
  - main      # Run on pull request to main
  - develop   # Run on pull request to develop
```

### Pipeline Stages

#### Stage 1: Setup (Installation)
```yaml
- stage: Setup
  displayName: 'Setup & Dependencies'
  jobs:
    - job: InstallDependencies
      steps:
        - task: NodeTool@0
          inputs: { versionSpec: '18.x' }
          
        - script: npm install          # ← Install npm packages
        - script: npx playwright install  # ← Install browsers
        - script: npx playwright install-deps  # ← System deps
```

**What It Does:**
1. Installs Node.js 18.x runtime
2. Installs project dependencies (Playwright, dotenv, etc)
3. Downloads browser binaries (Chromium)
4. Installs system dependencies (libs, fonts)

**Time:** ~2-3 minutes

#### Stage 2: Validation (Test Execution)
```yaml
- stage: Validation
  displayName: 'ADO Test Validation'
  dependsOn: Setup        # ← Wait for Setup to complete
  jobs:
    - job: ValidateTests
      steps:
        - task: NodeTool@0
          inputs: { versionSpec: '18.x' }
          
        - script: npm install
        - script: npx playwright install
        
        - script: npx playwright test --reporter=html,json,junit
          env:
            ADO_TOKEN: $(ADO_TOKEN)      # ← From secrets
            ADO_ORG: $(ADO_ORG)
            ADO_PROJECT: $(ADO_PROJECT)
          continueOnError: true          # ← Don't stop pipeline on failure
        
        - task: PublishTestResults@2
          inputs:
            testResultsFormat: 'JUnit'
            testResultsFiles: '**/junit-results.xml'
            failTaskOnFailedTests: true
            
        - task: PublishBuildArtifacts@1
          inputs:
            pathToPublish: 'playwright-report'
            artifactName: 'playwright-report'
        
        - task: PublishBuildArtifacts@1
          inputs:
            pathToPublish: 'ado-reports'
            artifactName: 'ado-validation-reports'
```

**Key Points:**
- `continueOnError: true`: Pipeline doesn't stop if tests fail
- `$(ADO_TOKEN)`: Secure variable (masked in logs)
- Publishes 3 artifacts:
  1. JUnit results (ADO integration)
  2. Playwright HTML report
  3. Generated ADO reports (JSON/CSV/HTML)

**Time:** ~15-20 minutes (includes 847+ API calls)

**Reporters:**
- `html`: Interactive Playwright report with traces
- `json`: Machine-readable test results
- `junit`: Standard format for CI integration

#### Stage 3: Results (Summary)
```yaml
- stage: Results
  displayName: 'Generate & Publish Results'
  dependsOn: Validation
  condition: always()           # ← Run even if previous failed
  jobs:
    - job: GenerateReport
      steps:
        - script: |
            echo "✅ Validation Pipeline Completed"
            echo "📊 Check artifacts for detailed reports:"
            echo "   - ado-validation-reports/: JSON, CSV, HTML"
            echo "   - playwright-report/: Execution details"
```

**Purpose:** Provide summary and links to artifacts

### Environment Variables & Secrets

**In Pipeline YAML:**
```yaml
variables:
  NODE_VERSION: '18.x'      # Public variable
  ADO_ORG: 'VBM-IT-ADO'
  ADO_PROJECT: 'SAP S4 - Wave 1'

jobs:
  steps:
    - script: npm test
      env:
        ADO_TOKEN: $(ADO_TOKEN)  # ← Secret from Azure Pipelines
```

**Setup in Azure DevOps:**
1. Go to Pipeline → Edit → Variables
2. Add `ADO_TOKEN`
3. Mark as "Secret" (masked in logs)
4. ADO DevOps encrypts and stores securely

**Why Important:**
- Tokens never logged
- Automatically masked: `***MASKED***...` (truncated)
- Different per environment if needed

### Artifact Management

**Artifacts Generated:**

```
Pipeline Run → Artifacts
├── playwright-report/
│   └── index.html                 # Interactive test report
│       ├── Traces (network, DOM)
│       ├── Screenshots
│       └── Video (if enabled)
│
├── ado-validation-reports/
│   ├── ado-validation-2024-12-04.json
│   ├── ado-validation-2024-12-04.csv
│   ├── ado-validation-2024-12-04.html
│   └── old/                       # Archived (>3 recent)
│
└── test-results-build-artifacts
    └── junit-results.xml          # For CI integration
```

**Retention:**
- Keep artifacts for 30 days (default)
- Configurable per pipeline
- Storage costs for large artifacts

### Pipeline Triggers & Scheduling

**Trigger Types:**

1. **Push Trigger**
```yaml
trigger:
  - main
  - develop
# Runs when code pushed to these branches
```

2. **Pull Request Trigger**
```yaml
pr:
  - main
  - develop
# Runs before PR can be merged
```

3. **Scheduled Trigger** (not in VALE, but useful)
```yaml
schedules:
  - cron: "0 2 * * *"       # 2 AM daily
    displayName: Daily validation
    branches:
      include: [ main ]
```

4. **Manual Trigger**
```yaml
# No trigger specified = manual only
# Start from ADO web UI
```

### Build Agents

**Agent Pool:**
```yaml
pool:
  vmImage: 'ubuntu-latest'  # Microsoft-hosted agent
```

**Types:**
- **Microsoft-hosted**: Linux, Windows, macOS VMs
- **Self-hosted**: Your own machines (data center, on-premise)

**Agent Capabilities:**
- Ubuntu: Browsers, Node, .NET, Java, Python, etc
- Pre-configured for most languages
- Can custom-install tools

### Failure Handling

**continueOnError:**
```yaml
- script: npx playwright test
  continueOnError: true      # ← Soft failure
  
# Pipeline continues even if tests fail
# But stage marked as "Partially Succeeded"
```

**Conditional Steps:**
```yaml
- task: PublishTestResults@2
  condition: always()        # ← Run even if previous step failed
  
- task: PublishBuildArtifacts@1
  condition: always()        # ← Always publish artifacts
```

---

## REST API Fundamentals

### 1. HTTP Methods (Verbs)

| Method | Purpose | Idempotent | Use Case |
|--------|---------|-----------|----------|
| GET | Retrieve | Yes | Query data (VALE) |
| POST | Create | No | Create new resource |
| PUT | Replace | Yes | Full update |
| PATCH | Partial update | Yes | Partial update |
| DELETE | Remove | Yes | Delete resource |
| HEAD | Like GET but no body | Yes | Check existence |

**VALE Usage:** Only GET (read-only)

### 2. HTTP Status Codes

**2xx Success:**
- 200 OK: Request successful
- 201 Created: Resource created
- 204 No Content: Success, no body

**3xx Redirection:**
- 301 Moved Permanently: Use new URL
- 302 Found: Temporary redirect

**4xx Client Error:**
- 400 Bad Request: Invalid parameters
- 401 Unauthorized: Auth missing/invalid
- 403 Forbidden: Authenticated but no permission
- 404 Not Found: Resource doesn't exist
- 429 Too Many Requests: Rate limit exceeded

**5xx Server Error:**
- 500 Internal Server Error: Server crashed
- 503 Service Unavailable: Temporarily down

**VALE Handling (ADOLoginPage.ts:50-55):**
```typescript
if (result.ok && result.status === 200) {  // Success
  console.log(`✅ Token válido!`);
  return true;
} else {
  console.log(`❌ Token inválido ou erro na resposta`);
  return false;
}
```

### 3. Headers

**Common Request Headers:**
```
Authorization: Basic {encoded_token}  ← Authentication
Content-Type: application/json        ← Request format
Accept: application/json              ← Response format
User-Agent: Mozilla/5.0...            ← Client info
```

**Common Response Headers:**
```
Content-Type: application/json        ← Response format
Content-Length: 1234                  ← Body size
Cache-Control: no-cache               ← Caching directive
X-RateLimit-Remaining: 999            ← Calls remaining
```

**VALE Usage:**
```typescript
headers: {
  'Authorization': `Basic ${auth}`,
  'Content-Type': 'application/json',
}
```

### 4. URL Structure

**Anatomy of ADO API URL:**
```
https://dev.azure.com/VBM-IT-ADO/SAP%20S4%20-%20Wave%201/_apis/testplan/plans?api-version=7.0

Protocol: https://
Host: dev.azure.com
Path: /VBM-IT-ADO/SAP%20S4%20-%20Wave%201/_apis/testplan/plans
Query: ?api-version=7.0

Components:
- Protocol: Always HTTPS (encrypted)
- Host: dev.azure.com (ADO cloud)
- Org: VBM-IT-ADO
- Project: SAP S4 - Wave 1 (URL-encoded: %20 for space)
- API: _apis/testplan/plans (endpoint)
- Version: api-version=7.0 (required for all calls)
```

**URL Encoding:**
```typescript
// Space = %20
// Forward slash = %2F
// & = %26
// = = %3D

encodeURIComponent('SAP S4 - Wave 1')
// Result: 'SAP%20S4%20-%20Wave%201'
```

### 5. Query Parameters

**Pagination:**
```
$top=100    # Items per page
$skip=100   # Skip first 100 items
$select=id,name     # Return only these fields
$filter=name eq 'SIT'   # Filter results
$orderby=name       # Sort by field
```

**VALE Usage:**
```typescript
// Get plans with page size 100
const url = `.../_apis/testplan/plans?api-version=7.0&$top=100`;
```

### 6. Request Body (POST/PUT)

**Example (not used in VALE):**
```json
{
  "name": "New Test Plan",
  "description": "Description here",
  "config": {
    "testOutcomeSettings": {}
  }
}
```

**VALE:** No body (GET requests only)

### 7. Response Body

**Always Wrapped in `value`:**
```json
{
  "value": [
    { "id": 1, "name": "Plan 1" },
    { "id": 2, "name": "Plan 2" }
  ],
  "count": 2
}
```

**Accessing:**
```typescript
const plans = response.data.value;  // ← Always use .value
```

---

## 50+ Interview Questions

### Section 1: Azure DevOps Concepts (12 questions)

**Q1: What is Azure DevOps and what services does it provide?**

A: Azure DevOps is Microsoft's cloud platform for:
- **Azure Repos**: Git version control
- **Azure Pipelines**: CI/CD automation
- **Azure Test Plans**: Test management (VALE focuses here)
- **Azure Artifacts**: Package management
- **Azure Boards**: Work tracking

VALE uses Test Plans to validate test results have evidence.

**Q2: Explain the hierarchy: Organization → Project → Test Plan → Suite → Point → Result**

A: 
```
Organization (VBM-IT-ADO)
└─ Project (SAP S4 - Wave 1)
   └─ Test Plan (SIT 2 - VBM)
      └─ Test Suite (O2C-00077_Dry Bulk)
         └─ Test Point (CreatePO test assigned to suite)
            └─ Test Result (Passed on 2024-11-17)
               └─ Attachments (evidence screenshots)
```

Each level adds specificity and context.

**Q3: What is a Test Plan and how is it different from a Test Suite?**

A:
- **Test Plan**: Container for entire test execution, groups related suites, tracks configurations
- **Test Suite**: Logical grouping within plan, organizes by feature/module

Example:
```
Plan: SIT 2 - VBM (entire SIT cycle)
└─ Suite 1: O2C-00077_Dry Bulk (test cases for this module)
└─ Suite 2: O2C-00078_Tanker (test cases for this module)
└─ Suite 3: Procurement (test cases for this module)
```

**Q4: What is a Test Point and how does it relate to Test Cases?**

A:
- **Test Case**: Reusable test definition (what to test)
- **Test Point**: Assignment of test case to plan/suite (when/where to test)
- **Test Result**: Outcome of execution (did it pass)

Relationship: 1 Test Case → Multiple Test Points → Multiple Results

A single test case can be assigned to multiple plans/suites and executed multiple times.

**Q5: What are the possible outcomes for a Test Result?**

A: Standard outcomes:
- `Passed`: Test passed successfully ✅
- `Failed`: Test failed ❌
- `Blocked`: Test couldn't run (dependency issue) 🔴
- `NotApplicable`: Test not relevant for this configuration
- `InProgress`: Test currently running
- `NotExecuted`: Test hasn't run yet
- `Aborted`: Test stopped mid-execution

VALE focuses on `Passed` tests only.

**Q6: What are attachments and why are they important for test compliance?**

A: Attachments are evidence supporting test results:
- Screenshots showing test execution
- Error logs if something went wrong
- Video recordings
- Performance metrics
- Any documentation

Importance: Prove that test actually ran (not just skipped or mocked)

VALE validates: `Passed` tests MUST have attachments.

**Q7: How are Test Plans filtered in the VALE project?**

A: From ADOLoginPage.ts filterTestPlans():
```
Include: Plan name contains 'SIT' or 'UAT'
Exclude: Plan name contains 'Master' or 'DO NOT EXECUTE'

Result: 11 valid plans from 14 total
```

Reason:
- SIT/UAT = active test cycles
- Master = reference only, not executable
- DO NOT EXECUTE = placeholder

**Q8: What authentication method does VALE use?**

A: **HTTP Basic Authentication with PAT tokens:**
1. Create Personal Access Token (PAT) in ADO
2. Encode as Base64: "":token → Base64
3. Send in Authorization header: `Basic {encoded}`
4. Server validates token

Advantages:
- Simple, standard HTTP mechanism
- Revocable tokens
- Secure over HTTPS
- Suitable for server-to-server (CI/CD)

**Q9: Why use `encodeURIComponent()` for project names?**

A: Project names can have special characters:
```
Raw: "SAP S4 - Wave 1"
Encoded: "SAP%20S4%20-%20Wave%201"
                ↑ Space becomes %20

Also encodes: & = ? # / etc.
```

URLs cannot contain spaces or special characters. Encoding escapes them to valid URL format.

**Q10: What does `api-version=7.0` mean and why is it required?**

A: 
- **Purpose**: Specifies ADO REST API version
- **7.0**: Current stable version (as of this project)
- **Requirement**: Every ADO API call must include it
- **Why**: ADO maintains multiple versions for backward compatibility

Different versions may:
- Support different fields
- Change response structure
- Deprecate old endpoints

Always check ADO docs for correct version.

**Q11: What is a PAT (Personal Access Token) and when would you use it?**

A: 
- **What**: Temporary, revocable credentials issued by ADO
- **Format**: Long string (abc123xyz789...)
- **Scopes**: Can limit access (Test Read/Write, Release, Build, etc)
- **Expiration**: Configurable (1 month to 1 year)

**When to Use:**
- CI/CD pipelines (this project)
- Local development with ADO APIs
- Scripts and automations
- Server-to-server integrations

**When NOT to Use:**
- Interactive user logins (use OAuth)
- Sharing with multiple people (use service principal)

**Security:**
- Never hardcode in source
- Never commit to git
- Use environment variables
- Mask in logs
- Expire after use

**Q12: Explain the difference between Azure Pipelines and Azure Test Plans.**

A:
- **Azure Pipelines**: CI/CD automation (build, test, deploy)
- **Azure Test Plans**: Test management (design, track results)

**Relationship:**
```
Test Plans: Define what tests to run
     ↓
Test Plans: Track execution results
     ↓
Pipelines: Automated trigger to run tests
     ↓
Pipelines: Publish results back to Test Plans
```

VALE uses both: Pipelines run validation, publishes results to Test Plans.

---

### Section 2: REST API & HTTP (13 questions)

**Q13: Explain the difference between REST and SOAP.**

A:
| Aspect | REST | SOAP |
|--------|------|------|
| Format | JSON (usually) | XML (always) |
| Protocol | HTTP | HTTP/HTTPS/SMTP |
| Complexity | Simple | Complex |
| Stateless | Yes | No (uses sessions) |
| Cache | Yes (HTTP cache) | No |
| Use Case | Web APIs | Enterprise services |

Azure DevOps uses **REST** (simpler, more flexible, JSON-friendly).

**Q14: What does "idempotent" mean in HTTP context?**

A: **Idempotent**: Multiple identical requests have same effect as single request

Example:
```typescript
// GET is idempotent
const plans1 = await fetch(url);  // Get plans
const plans2 = await fetch(url);  // Get same plans
// Same result, no side effects

// POST is NOT idempotent
const created1 = await post(url, data);  // Create test plan
const created2 = await post(url, data);  // Create ANOTHER test plan!
// Different results each time
```

VALE uses **GET** only (idempotent, safe to retry).

**Q15: How does HTTP Basic Authentication work?**

A: 
1. Client has: username and password (or empty:token)
2. Client encodes: `username:password` → Base64
3. Client sends: `Authorization: Basic {encoded}`
4. Server receives
5. Server decodes: Base64 → `username:password`
6. Server validates: Look up in database
7. Server grants access if valid

```
username = ""
password = "***MASKED***..."
Encoded = "***MASKED***..."
Header = "Authorization: Basic ***MASKED***..."
```

**Security Note:**
- Base64 is ENCODING, not encryption
- HTTPS encrypts the transmission
- Secure because: HTTPS + transport encryption

**Q16: What is the difference between 401 Unauthorized and 403 Forbidden?**

A:
- **401 Unauthorized**: Authentication required or failed
  - Missing token
  - Invalid token
  - Expired token
  - Action: Provide valid credentials and retry

- **403 Forbidden**: Authentication passed but permission denied
  - Valid token but no access to resource
  - Valid token but no permission for action
  - Action: Use different account or request access

**Example:**
```
401: "Invalid PAT token"
403: "Valid PAT token but no access to this project"
```

**Q17: How would you handle rate limiting (429 error)?**

A: 
```typescript
async function fetchWithRateLimit(url, maxRetries = 3) {
  let attempts = 0;
  
  while (attempts < maxRetries) {
    const response = await fetch(url);
    
    if (response.status === 429) {
      // Rate limited - implement exponential backoff
      const delay = Math.pow(2, attempts) * 1000;  // 1s, 2s, 4s
      console.log(`Rate limited. Waiting ${delay}ms...`);
      
      await new Promise(r => setTimeout(r, delay));
      attempts++;
    } else if (response.ok) {
      return response;
    } else {
      throw new Error(`${response.status}: ${response.statusText}`);
    }
  }
  
  throw new Error(`Failed after ${maxRetries} attempts`);
}
```

**Prevention:**
- Batch requests when possible
- Use `$top` to limit results
- Implement caching
- Stagger parallel requests

**Q18: What is the difference between JSON and XML?**

A:
```json
// JSON (used by ADO)
{
  "id": 123,
  "name": "Test Plan",
  "value": [
    { "id": 1 },
    { "id": 2 }
  ]
}
```

```xml
<!-- XML -->
<plan>
  <id>123</id>
  <name>Test Plan</name>
  <value>
    <item>
      <id>1</id>
    </item>
    <item>
      <id>2</id>
    </item>
  </value>
</plan>
```

**Differences:**
- JSON: Concise, easier to parse, default for modern APIs
- XML: Verbose, strict schema, legacy systems

ADO chose JSON (lighter, faster).

**Q19: How do you handle pagination in REST APIs?**

A: Common patterns:

**1. Offset/Limit** (used by ADO):
```
GET /api/items?$skip=0&$top=100   # First 100
GET /api/items?$skip=100&$top=100  # Next 100
```

**2. Cursor/Token:**
```
GET /api/items?cursor=abc123
Response: { value: [...], nextCursor: "def456" }
GET /api/items?cursor=def456
```

**VALE Implementation:**
```typescript
let skip = 0;
while (true) {
  const url = `...&$skip=${skip}&$top=100`;
  const response = await fetch(url);
  
  if (response.data.value.length < 100) {
    break;  // Last page
  }
  skip += 100;  // Next page
}
```

**Q20: What is Content-Type header and why is it important?**

A: 
```
Content-Type: application/json

Tells server: "I'm sending JSON data"
Tells client: "Response will be JSON"
```

**Common Types:**
- `application/json`: JSON data
- `application/xml`: XML data
- `text/html`: HTML page
- `text/plain`: Plain text
- `image/png`: PNG image
- `application/octet-stream`: Binary data

**VALE Usage:**
```typescript
headers: {
  'Content-Type': 'application/json'  // Expect JSON response
}
```

**Q21: Explain the concept of API versioning.**

A: APIs evolve over time. Versioning allows maintaining multiple versions:

**Types:**
1. **URL Path**: `/api/v1/plans`, `/api/v2/plans`
2. **Query Parameter**: `/api/plans?version=2.0` (ADO uses: `api-version=7.0`)
3. **Header**: `Accept: application/vnd.api+json;version=2`
4. **Domain**: `v1.api.example.com`, `v2.api.example.com`

**Why Important:**
- Backward compatibility (old clients still work)
- Breaking changes don't break production
- Gradual migration path

**ADO Approach:**
```
GET /_apis/testplan/plans?api-version=7.0
                                      ↑ Version required
```

**Q22: What is the difference between PUT and PATCH?**

A:
- **PUT**: Replace entire resource (complete data required)
  ```
  PUT /users/123
  { "name": "John", "email": "john@example.com", "phone": "555-1234" }
  // Replaces entire user object
  ```

- **PATCH**: Partial update (only changed fields)
  ```
  PATCH /users/123
  { "email": "newemail@example.com" }
  // Only updates email, keeps other fields
  ```

VALE uses neither (read-only with GET only).

**Q23: How would you test an API without using a browser?**

A: Several methods:

**1. curl (command-line):**
```bash
curl -X GET "https://dev.azure.com/org/project/_apis/testplan/plans?api-version=7.0" \
  -H "Authorization: Basic {token}" \
  -H "Content-Type: application/json"
```

**2. Postman (GUI tool):**
- Create request
- Set headers
- Execute
- View response

**3. Playwright (programmatically):**
```typescript
const response = await page.request.get(url, { headers });
```

**4. curl via Playwright:**
```bash
npm install --save-dev axios
// Or use built-in fetch in Node
```

VALE uses Playwright's `page.request` (option 3).

---

### Section 3: VALE Project Specific (15 questions)

**Q24: What is the main objective of the VALE project?**

A: Identify and report on test cases that passed but lack evidence:
```
Requirement: Passed tests MUST have attachments
Issue: Some passed tests have 0 attachments
Solution: Automated validation + compliance reports
```

**Metrics:**
```
Total Passed Tests: 847
With Attachments: 840 ✅
Without Attachments: 7 ❌
Compliance Rate: 99.17%
```

**Q25: How does VALE handle the multi-level hierarchy traversal (Plan → Suite → Point → Result)?**

A: Nested loops with sequential processing:

```typescript
// From tests/ado-validation.spec.ts
for (const plan of filteredPlans) {
  const suites = await getSuitesForPlan(plan);  // 10 suites
  
  for (const suite of suites) {
    const points = await getTestPointsForSuite(suite);  // ~80 points per suite
    const passedPoints = filterPassedTestPoints(points);
    
    for (const point of passedPoints) {
      const attachments = await getAttachmentsForTestResult(point);  // ← Critical
      const attachmentCount = attachments.length;
    }
  }
}
```

**Totals:**
- 11 plans × 10 suites × 80 points = ~8,800 API calls
- Actual: 847 passed tests (pre-filtered for status)

**Q26: Why are attachments fetched separately for each test result?**

A: ADO API design:

**URL Pattern:**
```
GET /_apis/testresults/{runId}/attachments?resultId={resultId}
```

**Why separate:**
- Attachments live in different API service (testresults vs testplan)
- Lazy loading (don't fetch unless needed)
- Reduces data transfer (attachments are large)
- Separates concerns (test definition vs execution evidence)

**VALE Approach:**
- Loops through 847+ results
- Makes separate API call for each
- Counts attachments (0 = issue)

**Performance Trade-off:**
- Many API calls (~850)
- Safe sequential processing
- Clear error handling

**Q27: What filters are applied to test plans in VALE and why?**

A: From filterTestPlans():
```
Include: "SIT" or "UAT" in name
├─ SIT 2 - VBM
├─ SIT 2 - Accenture
├─ UAT - Final
└─ ...

Exclude: "Master" or "DO NOT EXECUTE" in name
├─ Master Test Repository (reference, not executable)
└─ DO NOT EXECUTE (placeholder)

Result: 11/14 plans (~79% of total)
```

**Why These Filters?**
- **SIT/UAT**: Active testing phases
- **Master**: Historical, reference only
- **DO NOT EXECUTE**: Explicitly marked as non-executable

**Configuration:** Hardcoded in ADOLoginPage, could be externalized to config file.

**Q28: How does VALE determine if a test has evidence?**

A: 
```typescript
const attachments = await getAttachmentsForTestResult(...);
const attachmentCount = attachments.length;

// Determination:
hasAttachment = attachmentCount > 0;

// Classification:
if (hasAttachment) {
  status = "✅ WITH EVIDENCE";
} else {
  status = "❌ WITHOUT EVIDENCE";
}
```

**Simple Metric:**
- 0 attachments = ❌ No evidence (compliance violation)
- 1+ attachments = ✅ Has evidence (compliant)

**Limitations:**
- Doesn't verify attachment quality (could be corrupted/unreadable)
- Doesn't verify attachment relevance (could be wrong screenshot)
- Just checks existence

**Q29: What data is mapped and transformed from API response to standardized TestResult?**

A: From mapTestPointToResult():

```typescript
Input: Raw API Test Point
{
  id: 12345,
  testCase: { id: 31478, name: "Create PO" },
  results: [{ id: 67890, testRun: { id: 999 }, ... }]
}

Process:
1. Extract test case info
2. Get latest result (results[0])
3. Fetch attachments (separate API call)
4. Count attachments
5. Derive hasAttachment boolean

Output: Standardized TestResult
{
  planName: "SIT 2 - VBM",        // ← From loop parameter
  planId: 29753,
  suiteName: "O2C-00077",         // ← From loop parameter
  suiteId: 31446,
  testCaseId: 31478,              // ← From input
  testCaseName: "Create PO",
  runId: 999,                     // ← From results[0]
  resultId: 67890,
  status: "Passed",
  attachmentCount: 0,             // ← Fetched separately
  hasAttachment: false,           // ← Derived
  executedBy: "Jorge Francisco",  // ← From results[0]
  executedDate: "2024-11-17T20:57:00Z"
}
```

**Key Transformations:**
1. Flatten nested structure
2. Add parent context (plan, suite names)
3. Enrich with attachment count
4. Derive compliance flags

**Q30: Why does VALE use sequential processing instead of parallel?**

A: Configuration: `fullyParallel: false`

**Reasons:**
1. **API Rate Limits**: ADO allows ~1000 calls/minute; sequential is safer
2. **Large Volume**: 850+ API calls; parallel risks throttling
3. **Shared State**: Report logging, file management (not thread-safe)
4. **Deterministic**: Easier to debug sequential flow
5. **Manageable Memory**: Sequential doesn't load all 847 results simultaneously

**Trade-off:**
- Slower (15-20 minutes)
- More reliable
- Better error handling
- Easier to monitor

**Could Parallelize:**
- Batch suites in parallel
- Batch points in parallel
- With rate limiting / retry logic
- Would reduce time to ~5-10 minutes

---

### Section 4: CI/CD Pipeline (10 questions)

**Q31: What are the three stages of the VALE Azure Pipeline?**

A: 
1. **Setup**: Install dependencies (Node 18, Playwright, browsers)
2. **Validation**: Execute VALE test suite (npm test)
3. **Results**: Publish artifacts and summary

**Q32: Why does the pipeline have `continueOnError: true`?**

A:
```yaml
- script: npx playwright test
  continueOnError: true  # ← Don't stop pipeline if tests fail
```

**Reason:**
- Want pipeline to complete even if compliance check fails
- Want to publish reports even if failures found
- Want artifacts available for analysis

**Without it:**
- Pipeline stops on first failure
- No reports generated
- No visibility into issues

**Q33: What happens to pipeline secrets (ADO_TOKEN)?**

A: Azure DevOps secrets are:
1. Encrypted at rest (Azure Key Vault)
2. Masked in logs (`***` replacement)
3. Injected as environment variables
4. Never logged or exposed
5. Available only to authorized pipelines

**Example:**
```
Pipeline output shows:
  ADO_TOKEN: ******* (masked)
  
Actual value: ***MASKED***...
  (hidden, not in logs)
```

**Q34: Why use `dependsOn` in pipeline stages?**

A:
```yaml
- stage: Validation
  dependsOn: Setup   # ← Wait for Setup to complete

- stage: Results
  dependsOn: Validation  # ← Wait for Validation to complete
```

**Purpose:**
- Enforce order (Setup → Validation → Results)
- Parallelize independent jobs
- Clear dependencies
- Fail fast if earlier stage fails

**Q35: What are the three artifacts published by VALE pipeline?**

A: 
1. **junit-results.xml**
   - Standard JUnit format
   - Integration with ADO test results UI
   - Used for pass/fail reporting

2. **playwright-report/**
   - Interactive HTML report
   - Traces, screenshots, videos
   - Useful for debugging failures

3. **ado-validation-reports/**
   - JSON: Raw structured data
   - CSV: Spreadsheet format
   - HTML: Formatted report with compliance metrics
   - old/: Archived reports (>3 recent)

**Q36: How would you trigger the pipeline on a schedule instead of on code push?**

A: Add scheduled trigger to yaml:

```yaml
trigger: none  # Disable push/PR triggers

schedules:
  - cron: "0 2 * * *"       # Daily at 2 AM UTC
    displayName: "Daily ADO validation"
    branches:
      include: [ main ]
    always: true            # Run even if no code changes
```

Alternatively, use ADO UI: Pipeline → Triggers → Scheduled

**Q37: Why is `npx playwright install-deps` necessary?**

A: Playwright needs system dependencies:

```bash
# JavaScript libraries for browser automation
npx playwright install

# System libraries (Linux specific)
npx playwright install-deps
```

**Dependencies include:**
- Fonts (Arial, Times New Roman, etc)
- Graphics libraries (libgtk, libx11)
- SSL/TLS libraries
- Video codecs

Without this:
- Browser fails to start: "libx11-6 not found"
- Text rendering broken
- Video/audio issues

**Q38: How would you add a manual approval step before validation runs?**

A:
```yaml
stages:
  - stage: Setup
    # ...
  
  - stage: Validation
    dependsOn: Setup
    jobs:
      - job: Approval
        pool: server  # ← Special "server" pool for manual approval
        steps:
          - task: ManualValidation@0
            inputs:
              notifyUsers: 'qa-team@company.com'
              instructions: 'Review setup results before validation'
      
      - job: ValidateTests
        dependsOn: Approval
        condition: succeeded()  # ← Only if Approval succeeded
        # ... validation steps ...
```

**Q39: What would happen if the VALE pipeline failed during test execution?**

A: Pipeline behavior:
```
Stage: Validation
  Job: ValidateTests
    Step: Run tests
      Result: Some tests failed (compliance issue)
      
        continueOnError: true  ← Pipeline CONTINUES
        
    Step: Publish test results
      Result: SUCCESS (publishes JUnit report)
      
    Step: Publish Playwright report
      Result: SUCCESS (publishes artifacts)
      
    Step: Publish ADO reports
      Result: SUCCESS (publishes JSON/CSV/HTML)

Overall: Pipeline marked as "PARTIALLY SUCCEEDED"
  - Tests failed (there were compliance issues)
  - Reports published (evidence available for review)
  - Team can analyze and fix
```

**Q40: How would you add email notification on pipeline failure?**

A:
```yaml
jobs:
  - job: ValidateTests
    # ... steps ...
    
  - job: NotifyFailure
    dependsOn: ValidateTests
    condition: failed()  # ← Only if previous failed
    steps:
      - task: SendEmail@1
        inputs:
          subject: 'VALE Pipeline Failed'
          body: |
            ADO validation failed for $(Build.SourceBranchName)
            Run: $(Build.BuildId)
            Check: $(Build.BuildUri)
          recipients: 'qa-team@company.com'
```

Or use built-in notifications in ADO:
- Pipeline → More options → Notifications
- Create notification rule
- Trigger: Release created/failed
- Action: Send email/Slack

---

## Common Patterns & Error Handling

### Pattern 1: Safe API Calls with Fallback

```typescript
async function safeApiCall<T>(
  fn: () => Promise<T>,
  fallback: T,
  context: string
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(`Error in ${context}:`, error);
    return fallback;  // Safe fallback
  }
}

// Usage
const plans = await safeApiCall(
  () => loginPage.getTestPlans(token, org, project),
  [],  // Fallback: empty array
  "getTestPlans"
);
```

### Pattern 2: Validation at Each Layer

```typescript
// API Response Validation
if (!response.ok) return [];
if (!response.data) return [];
if (!Array.isArray(response.data.value)) return [];

// Filtering Validation
if (!plan.name) continue;  // Skip invalid plans
if (!plan.id) continue;    // Skip missing IDs

// Transformation Validation
if (!point.results || point.results.length === 0) {
  return null;  // Skip invalid point
}
if (!point.testCase || !point.testCase.id) {
  return null;  // Skip invalid case
}
```

### Pattern 3: Logging for Debugging

```typescript
logger.section('Fetching Test Plans');
logger.log(`Organization: ${org}`);
logger.log(`Project: ${project}`);

logger.http('GET', url, response.status, duration);

if (error) {
  logger.error(`Failed to fetch plans: ${error.message}`);
} else {
  logger.success(`Found ${plans.length} plans`);
}

logger.stats('Summary', {
  total: plans.length,
  valid: validPlans.length,
  invalid: invalidPlans.length,
});
```

### Pattern 4: Conditional Logging Based on Findings

```typescript
for (const point of passedPoints) {
  const attachmentCount = attachments.length;
  
  if (attachmentCount === 0) {
    // Alert level - evidence missing
    console.log(`⚠️  [${testCaseId}] ${testCaseName} - SEM ATTACHMENT`);
    totalWithoutAttachment++;
  } else if (attachmentCount === 1) {
    // Info level - single attachment
    console.log(`ℹ️  [${testCaseId}] ${testCaseName} - 1 attachment`);
  }
  // Skip logging for >1 attachment (normal case)
}
```

### Error Scenarios

**Scenario 1: Invalid Token**
```
401 Unauthorized
Message: Invalid credentials
Cause: Token expired, invalid, or insufficient scopes
Fix: Generate new PAT with correct scopes
```

**Scenario 2: Insufficient Permissions**
```
403 Forbidden  
Message: Access denied to project
Cause: Token doesn't have permission for project
Fix: Grant user access to project
```

**Scenario 3: Plan Not Found**
```
404 Not Found
Message: Plan {planId} doesn't exist
Cause: Plan deleted, wrong ID, or project context
Fix: Verify plan exists in ADO UI
```

**Scenario 4: Too Many Requests**
```
429 Too Many Requests
Message: Rate limit exceeded
Cause: >1000 calls/minute
Fix: Implement exponential backoff retry
```

**Scenario 5: Malformed JSON**
```
500 Internal Server Error
Message: Unexpected token in JSON
Cause: API returned invalid JSON
Fix: Check API version, verify endpoint
```

---

## Azure DevOps Cheat Sheet

### CLI Commands
```bash
# Install Azure DevOps CLI
npm install -g azure-devops-cli

# Login
az devops login

# List projects
az devops project list

# List test plans
az test plan list --organization {org} --project {project}

# View test results
az test result list --organization {org} --project {project} --run-id {runId}
```

### Common ADO URLs
```
Organization:    https://dev.azure.com/{org}
Project:         https://dev.azure.com/{org}/{project}
Test Plans:      https://dev.azure.com/{org}/{project}/_testplan
Test Results:    https://dev.azure.com/{org}/{project}/_test/results
Pipeline:        https://dev.azure.com/{org}/{project}/_build
Repos:           https://dev.azure.com/{org}/{project}/_git
PAT Creation:    https://dev.azure.com/{org}/_usersettings/tokens
```

### REST API Patterns
```
# Base pattern
https://dev.azure.com/{org}/{project}/_apis/{service}/{resource}?api-version=7.0

# Examples
GET /{org}/{project}/_apis/testplan/plans?api-version=7.0
GET /{org}/{project}/_apis/testplan/{planId}/suites?api-version=7.0
GET /{org}/{project}/_apis/testplan/{planId}/suites/{suiteId}/testpoints?api-version=7.0
GET /{org}/{project}/_apis/testresults/{runId}/attachments?api-version=7.0&resultId={resultId}
```

### Authentication
```
# Basic Auth
Authorization: Basic {Base64(":token")}

# Token Format
{base64_encoded_token}

# Example
Authorization: Basic OmFiYzEyM3h5ejc4OQ==
```

### Response Handling
```
Always access: response.data.value
Never: response.data (might be wrapper)

Pagination:
  $skip=N&$top=M
  Skip N items, return M items

Status Codes:
  2xx: Success
  401: Auth failed
  403: Permission denied
  404: Not found
  429: Rate limited
  5xx: Server error
```

---

**End of ADO_INTERVIEW_GUIDE.md**

---

## References

- [Azure DevOps Documentation](https://docs.microsoft.com/azure/devops/)
- [Azure DevOps REST API](https://docs.microsoft.com/rest/api/azure/devops)
- [Test Plans Documentation](https://docs.microsoft.com/azure/devops/test/overview)
- [REST API Principles](https://restfulapi.net/)
- [HTTP Status Codes](https://httpwg.org/specs/rfc7231.html#status.codes)
- [Personal Access Tokens](https://docs.microsoft.com/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate)
- [Azure Pipelines Documentation](https://docs.microsoft.com/azure/devops/pipelines/)

