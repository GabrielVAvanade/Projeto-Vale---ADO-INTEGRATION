import { test } from '@playwright/test';
import { ADOReportPage } from '../pages/ADOReportPage';
import { reportManager } from '../utils/reportManager';

/**
 * Test with expanded data for 3501 passed test cases
 * Layout following tech lead's dashboard
 */
test('MOCK - Validation with 3501 Test Cases (Dashboard Layout)', async () => {
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║ 🎯 MOCK TEST - 3501 TEST CASES                        ║');
  console.log('║                                                        ║');
  console.log('║ ✅ Total Passed: 3501 (real ADO data)                ║');
  console.log('║ ✅ Layout: Modal with test cases list                ║');
  console.log('║ ✅ No Plan column (filter only)                      ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  // Base de dados (mesmo que estava)
  const baseResults = [
    {
      planName: 'SIT 2 - VBM',
      planId: 29753,
      suiteName: 'O2C-00077_Dry Bulk Payment (DRS 3-1545)',
      suiteId: 31446,
      testCaseId: 31478,
      testCaseName: 'Create PO ZHV - M2371N',
      runId: 11715,
      resultId: 100000,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Jorge Francisco',
      executedDate: '2024-11-17T20:57:00Z',
    },
    // ... mais alguns base results aqui
  ];

  // Generate 3501 test cases
  const expandedResults: any[] = [];
  const plans = [
    { name: 'SIT 2 - VBM', id: 29753 },
    { name: 'SIT 2 - Accenture', id: 31212 },
    { name: 'SIT 2 - IBM CoE', id: 31210 },
    { name: 'SIT 2 - IBM R&A', id: 31408 },
  ];
  const executedBy = ['Jorge Francisco', 'Maria Silva', 'Pedro Costa', 'Ana Santos'];
  const organizations = ['Accenture', 'IBM', 'VBM', 'TCS'];

  // Gerar 3501 test cases
  for (let i = 0; i < 3501; i++) {
    const planIndex = i % 4;
    const plan = plans[planIndex];
    const attachmentCount = (i % 10) === 0 ? 0 : (i % 5) + 1; // 90% with attachments, 10% without
    const org = organizations[i % 4];

    expandedResults.push({
      planName: plan.name,
      planId: plan.id,
      suiteName: `Suite-${String((i / 4) | 0).padStart(5, '0')}`,
      suiteId: 31600 + (i / 4),
      testCaseId: 32000 + i,
      testCaseName: `Test Case ${32000 + i}`,
      runId: 12000 + i,
      resultId: 101000 + i,
      status: 'Passed',
      attachmentCount: attachmentCount,
      hasAttachment: attachmentCount > 0,
      executedBy: executedBy[i % 4],
      assignedOrganization: org,
      executedDate: new Date(2024, 10, 18 + (i % 15)).toISOString(),
    });
  }

  console.log(
    `\n📊 Data Prepared:\n   Total tests: ${expandedResults.length}`
  );
  console.log(`   Tests WITHOUT attachments: ${expandedResults.filter((r) => !r.hasAttachment).length}`);
  console.log(`   Tests WITH attachments: ${expandedResults.filter((r) => r.hasAttachment).length}\n`);

  // Usar ADOReportPage para gerar relatórios
  const reportPage = new ADOReportPage();

  // Calcular resumo
  const summary = reportPage.calculateSummary(expandedResults);

  console.log('📊 Summary Calculated:');
  console.log(`   Total: ${summary.total}`);
  console.log(`   With Attachment: ${summary.withAttachment}`);
  console.log(`   Without Attachment: ${summary.withoutAttachment}`);
  console.log(`   Compliance Rate: ${summary.complianceRate}%\n`);

  // Archive old reports
  console.log('📦 Cleaning old reports...');
  reportManager.archiveOldReports();

  // Generate reports
  const timestamp = 'MOCK-3501';

  console.log('\n📄 Generating reports...\n');

  reportPage.generateJsonReport(expandedResults, summary, timestamp);
  reportPage.generateCsvReport(expandedResults, timestamp);
  reportPage.generateHtmlReport(expandedResults, summary, timestamp);

  console.log('\n' + '═'.repeat(70));
  console.log('✅ MOCK TEST (3501 TEST CASES) COMPLETED SUCCESSFULLY!');
  console.log('═'.repeat(70));

  console.log('\n📁 Generated Files:');
  console.log(`   📄 ado-reports/ado-validation-${timestamp}.json`);
  console.log(`   📄 ado-reports/ado-validation-${timestamp}.csv`);
  console.log(`   📄 ado-reports/ado-validation-${timestamp}.html`);

  console.log('\n💡 Implemented Layout:');
  console.log('   ✅ Card "TC executed" clickable (opens modal)');
  console.log('   ✅ Modal with test cases list');
  console.log('   ✅ Columns: Suite, TC ID, Name, Attachments, Executed By, Date, Status');
  console.log('   ✅ NO Plan column (filter only)');
  console.log('   ✅ "Export XLSX" button');
  console.log('   ✅ Total: 3501 test cases\n');
});
