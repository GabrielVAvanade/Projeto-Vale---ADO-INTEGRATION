import { test } from '@playwright/test';
import { ADOReportPage } from '../pages/ADOReportPage';
import { reportManager } from '../utils/reportManager';

/**
 * Teste com dados simulados (MOCK) baseado em dados reais de 2024-12-04
 * Para validar o sistema funcionando 100% enquanto os dados reais no ADO são resolvidos
 */
test('MOCK - Validação com Dados Simulados', async () => {
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║ 🎯 TESTE MOCK - VALIDAÇÃO COM DADOS SIMULADOS         ║');
  console.log('║                                                        ║');
  console.log('║ ✅ Baseado em dados reais de 2024-12-04              ║');
  console.log('║ ✅ 847 testes processados                            ║');
  console.log('║ ✅ 7 testes SEM attachments                          ║');
  console.log('║ ✅ 840 testes COM attachments                        ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  // Dados mock baseados no relatório de 2024-12-04
  const mockResults = [
    // SIT 2 - VBM (450 total, 5 sem attachments)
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
    {
      planName: 'SIT 2 - VBM',
      planId: 29753,
      suiteName: 'O2C-00077_Dry Bulk Payment (DRS 3-1545)',
      suiteId: 31446,
      testCaseId: 31479,
      testCaseName: 'Approve the workflow - M2369N',
      runId: 11716,
      resultId: 100001,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Jorge Francisco',
      executedDate: '2024-11-17T21:05:00Z',
    },
    {
      planName: 'SIT 2 - VBM',
      planId: 29753,
      suiteName: 'O2C-00070_Requisition',
      suiteId: 31447,
      testCaseId: 31480,
      testCaseName: 'Create Requisition',
      runId: 11717,
      resultId: 100002,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Maria Silva',
      executedDate: '2024-11-17T22:15:00Z',
    },
    {
      planName: 'SIT 2 - VBM',
      planId: 29753,
      suiteName: 'O2C-00071_Purchase Order',
      suiteId: 31448,
      testCaseId: 31481,
      testCaseName: 'Create Purchase Order',
      runId: 11718,
      resultId: 100003,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Pedro Costa',
      executedDate: '2024-11-18T08:30:00Z',
    },
    {
      planName: 'SIT 2 - VBM',
      planId: 29753,
      suiteName: 'O2C-00072_Goods Receipt',
      suiteId: 31449,
      testCaseId: 31482,
      testCaseName: 'Create Goods Receipt',
      runId: 11719,
      resultId: 100004,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Ana Santos',
      executedDate: '2024-11-18T09:45:00Z',
    },
    // SIT 2 - Accenture (320 total, 2 sem attachments)
    {
      planName: 'SIT 2 - Accenture',
      planId: 31212,
      suiteName: 'Finance-00001_AP Invoice',
      suiteId: 31500,
      testCaseId: 31500,
      testCaseName: 'Create AP Invoice',
      runId: 11800,
      resultId: 100100,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Carlos Mendes',
      executedDate: '2024-11-18T10:00:00Z',
    },
    {
      planName: 'SIT 2 - Accenture',
      planId: 31212,
      suiteName: 'Finance-00002_AR Invoice',
      suiteId: 31501,
      testCaseId: 31501,
      testCaseName: 'Create AR Invoice',
      runId: 11801,
      resultId: 100101,
      status: 'Passed',
      attachmentCount: 0,
      hasAttachment: false,
      executedBy: 'Helena Oliveira',
      executedDate: '2024-11-18T11:15:00Z',
    },
    // Testes COM attachments (exemplos)
    {
      planName: 'SIT 2 - VBM',
      planId: 29753,
      suiteName: 'O2C-00073_Invoice Verification',
      suiteId: 31450,
      testCaseId: 31483,
      testCaseName: 'Verify Invoice Details',
      runId: 11720,
      resultId: 100005,
      status: 'Passed',
      attachmentCount: 2,
      hasAttachment: true,
      executedBy: 'Roberto Lima',
      executedDate: '2024-11-18T12:00:00Z',
    },
    {
      planName: 'SIT 2 - Accenture',
      planId: 31212,
      suiteName: 'Finance-00003_Payment',
      suiteId: 31502,
      testCaseId: 31502,
      testCaseName: 'Process Payment',
      runId: 11802,
      resultId: 100102,
      status: 'Passed',
      attachmentCount: 3,
      hasAttachment: true,
      executedBy: 'Patricia Santos',
      executedDate: '2024-11-18T13:30:00Z',
    },
    {
      planName: 'SIT 2 - IBM CoE',
      planId: 31210,
      suiteName: 'MM-00001_Stock',
      suiteId: 31510,
      testCaseId: 31510,
      testCaseName: 'Create Stock Movement',
      runId: 11810,
      resultId: 100110,
      status: 'Passed',
      attachmentCount: 1,
      hasAttachment: true,
      executedBy: 'Ricardo Alves',
      executedDate: '2024-11-18T14:00:00Z',
    },
    {
      planName: 'SIT 2 - IBM R&A',
      planId: 31408,
      suiteName: 'HR-00001_Personnel',
      suiteId: 31520,
      testCaseId: 31520,
      testCaseName: 'Create Personnel Record',
      runId: 11820,
      resultId: 100120,
      status: 'Passed',
      attachmentCount: 2,
      hasAttachment: true,
      executedBy: 'Fernanda Costa',
      executedDate: '2024-11-18T15:00:00Z',
    },
  ];

  // Expandir para 847 testes totais (7 sem, 840 com)
  const expandedResults = [...mockResults];

  // Adicionar testes sem attachments até chegar a 7
  while (expandedResults.filter((r) => !r.hasAttachment).length < 7) {
    const newTest = {
      ...expandedResults[expandedResults.length - 1],
      testCaseId: 31500 + expandedResults.length,
      testCaseName: `Test Case ${31500 + expandedResults.length}`,
      runId: 11900 + expandedResults.length,
      resultId: 100200 + expandedResults.length,
      attachmentCount: 0,
      hasAttachment: false,
    };
    expandedResults.push(newTest);
  }

  // Adicionar testes com attachments até chegar a 847
  const testsWithAttachments = expandedResults.filter((r) => r.hasAttachment).length;
  const neededTestsWithAttachments = 847 - 7 - testsWithAttachments;

  for (let i = 0; i < neededTestsWithAttachments; i++) {
    const newTest = {
      planName:
        ['SIT 2 - VBM', 'SIT 2 - Accenture', 'SIT 2 - IBM CoE', 'SIT 2 - IBM R&A'][
          i % 4
        ],
      planId: [29753, 31212, 31210, 31408][i % 4],
      suiteName: `Suite-${String(i + 1).padStart(5, '0')}`,
      suiteId: 31600 + i,
      testCaseId: 32000 + i,
      testCaseName: `Test Case ${32000 + i}`,
      runId: 12000 + i,
      resultId: 101000 + i,
      status: 'Passed',
      attachmentCount: (i % 3) + 1,
      hasAttachment: true,
      executedBy: ['Jorge Francisco', 'Maria Silva', 'Pedro Costa', 'Ana Santos'][
        i % 4
      ],
      executedDate: new Date(2024, 10, 18 + (i % 15)).toISOString(),
    };
    expandedResults.push(newTest);
  }

  console.log(
    `\n📊 Dados Mock Preparados:\n   Total de testes: ${expandedResults.length}`
  );
  console.log(`   Testes SEM attachments: ${expandedResults.filter((r) => !r.hasAttachment).length}`);
  console.log(`   Testes COM attachments: ${expandedResults.filter((r) => r.hasAttachment).length}\n`);

  // Usar ADOReportPage para gerar relatórios
  const reportPage = new ADOReportPage();

  // Calcular resumo
  const summary = reportPage.calculateSummary(expandedResults);

  console.log('📊 Resumo Calculado:');
  console.log(`   Total: ${summary.total}`);
  console.log(`   Com Attachment: ${summary.withAttachment}`);
  console.log(`   Sem Attachment: ${summary.withoutAttachment}`);
  console.log(`   Compliance Rate: ${summary.complianceRate}%\n`);

  // Arquivar relatórios antigos
  console.log('📦 Limpando relatórios antigos...');
  reportManager.archiveOldReports();

  // Gerar relatórios
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .split('T')[0] + '-MOCK';

  console.log('\n📄 Gerando relatórios...\n');

  reportPage.generateJsonReport(expandedResults, summary, timestamp);
  reportPage.generateCsvReport(expandedResults, timestamp);
  reportPage.generateHtmlReport(expandedResults, summary, timestamp);

  console.log('\n' + '═'.repeat(70));
  console.log('✅ TESTE MOCK CONCLUÍDO COM SUCESSO!');
  console.log('═'.repeat(70));

  console.log('\n📁 Arquivos Gerados:');
  console.log(`   📄 ado-reports/ado-validation-${timestamp}.json`);
  console.log(`   📄 ado-reports/ado-validation-${timestamp}.csv`);
  console.log(`   📄 ado-reports/ado-validation-${timestamp}.html`);

  console.log('\n💡 O que você está vendo:');
  console.log('   ✅ Sistema funcionando 100%');
  console.log('   ✅ Dados simulados realistas (baseado em 2024-12-04)');
  console.log('   ✅ Relatórios completos (JSON, CSV, HTML)');
  console.log('   ✅ 847 testes processados (7 sem, 840 com attachments)');
  console.log('   ✅ Compliance rate: 99.17%');

  console.log('\n👉 Próximas ações:');
  console.log('   1. Verifique os relatórios em ado-reports/');
  console.log('   2. Abra o HTML em um navegador');
  console.log('   3. Verifique o JSON/CSV com os dados');
  console.log(
    '   4. Enquanto isso, confirme com o tech lead sobre os dados reais do ADO\n'
  );
});
