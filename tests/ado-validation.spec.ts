import { test, expect } from '@playwright/test';
import { ADOLoginPage } from '../pages/ADOLoginPage';
import { ADOTestPointsPage } from '../pages/ADOTestPointsPage';
import { ADOReportPage } from '../pages/ADOReportPage';
import { reportManager } from '../utils/reportManager';
import { logger } from '../utils/logger';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Carrega variáveis de ambiente - Tenta múltiplos caminhos
let envPath = '';
const pathOptions = [
  'c:\\VALE\\.env',
  path.join(process.cwd(), '.env'),
  path.join(process.cwd(), '..', '.env'),
  path.join(__dirname, '..', '.env'),
];

console.log(`\n📁 Procurando arquivo .env...`);
for (const tryPath of pathOptions) {
  console.log(`   Tentando: ${tryPath} ... ${fs.existsSync(tryPath) ? '✅ ENCONTRADO' : '❌'}`);
  if (fs.existsSync(tryPath)) {
    envPath = tryPath;
    break;
  }
}

if (envPath) {
  console.log(`\n✅ Carregando .env de: ${envPath}`);
  const result = dotenv.config({ path: envPath });
  if (result.error) {
    console.error(`❌ Erro ao carregar .env:`, result.error);
  } else {
    console.log(`✅ Variáveis carregadas:`, result.parsed ? Object.keys(result.parsed) : 'nenhuma');
  }
} else {
  console.error(`\n❌ ERRO: Arquivo .env não encontrado em nenhum dos caminhos!`);
  console.error(`   Locais procurados:`);
  pathOptions.forEach(p => console.error(`     - ${p}`));
}

test.describe('ADO Test Validation - Testes sem Attachments', () => {
  let loginPage: ADOLoginPage;
  let testPointsPage: ADOTestPointsPage;
  let reportPage: ADOReportPage;

  const ADO_TOKEN = process.env.ADO_TOKEN || '';
  const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
  const ADO_PROJECT = process.env.ADO_PROJECT || 'SAP S4 - Wave 1';

  // Validar se token foi carregado
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔐 VARIÁVEIS DE AMBIENTE CARREGADAS:');
  console.log(`   ADO_TOKEN: ${ADO_TOKEN ? ADO_TOKEN.substring(0, 20) + '...' : '❌ VAZIO'}`);
  console.log(`   ADO_ORG: ${ADO_ORG}`);
  console.log(`   ADO_PROJECT: ${ADO_PROJECT}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  if (!ADO_TOKEN) {
    console.error('❌ ERRO: Token não foi carregado do .env!');
    console.error('Verifique se c:\\VALE\\.env existe e contém ADO_TOKEN=...');
  }

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    loginPage = new ADOLoginPage(page);
    testPointsPage = new ADOTestPointsPage(page);
    reportPage = new ADOReportPage();
  });

  test('Step 1: Validar conexão com ADO usando token', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const login = new ADOLoginPage(page);

    console.log('\n📌 Validando conexão com ADO...');
    console.log(`   🔑 Organização: ${ADO_ORG}`);
    console.log(`   📦 Projeto: ${ADO_PROJECT}`);
    console.log(`   🔐 Token: ${ADO_TOKEN ? 'Presente ✅' : 'VAZIO ❌'}`);

    if (!ADO_TOKEN) {
      console.error('\n❌ ERRO CRÍTICO: Token não foi carregado!');
      console.error('Por favor, verifique:');
      console.error('  1. O arquivo existe em: c:\\VALE\\.env');
      console.error('  2. O arquivo contém: token=SEU_TOKEN_AQUI');
      console.error('  3. Rode: npm test novamente');
      throw new Error('ADO_TOKEN não foi carregado do arquivo .env');
    }

    const isConnected = await login.validateTokenConnection(ADO_TOKEN, ADO_ORG);
    expect(isConnected).toBeTruthy();

    console.log('   ✅ Conexão validada com sucesso!');

    await context.close();
  });

  test('Step 2: Buscar e filtrar Test Plans', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const login = new ADOLoginPage(page);

    console.log('\n📌 Buscando Test Plans...');

    const allPlans = await login.getTestPlans(ADO_TOKEN, ADO_ORG, ADO_PROJECT);
    console.log(`   📋 Total de planos encontrados: ${allPlans.length}`);

    const filteredPlans = login.filterTestPlans(allPlans);
    console.log(`   🎯 Planos SIT/UAT encontrados: ${filteredPlans.length}`);

    filteredPlans.forEach((plan) => {
      console.log(`      • ${plan.name} (ID: ${plan.id})`);
    });

    expect(filteredPlans.length).toBeGreaterThan(0);

    await context.close();
  });

  test('Step 3: Scan completo - Buscar testes Passed sem attachments', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const login = new ADOLoginPage(page);
    const testPoints = new ADOTestPointsPage(page);

    console.log(
      '\n📌 Iniciando scan completo de testes Passed sem attachments...\n'
    );

    const allPlans = await login.getTestPlans(ADO_TOKEN, ADO_ORG, ADO_PROJECT);
    const filteredPlans = login.filterTestPlans(allPlans);

    const resultsArray: any[] = [];
    let totalProcessed = 0;
    let totalPassed = 0;
    let totalWithoutAttachment = 0;

    // Processa cada plano
    for (const plan of filteredPlans) {
      const planId = plan.id;
      const planName = plan.name;

      console.log(`▶ Processando Plan: ${planName} (ID: ${planId})`);

      try {
        const suites = await testPoints.getSuitesForPlan(
          ADO_TOKEN,
          ADO_ORG,
          ADO_PROJECT,
          planId
        );

        console.log(`  ├─ Suites encontradas: ${suites.length}`);

        for (const suite of suites) {
          const suiteId = suite.id;
          const suiteName = suite.name;

          try {
            const points = await testPoints.getTestPointsForSuite(
              ADO_TOKEN,
              ADO_ORG,
              ADO_PROJECT,
              planId,
              suiteId
            );

            const passedPoints =
              testPoints.filterPassedTestPoints(points);

            if (passedPoints.length === 0) {
              continue;
            }

            console.log(
              `    └─ Suite: ${suiteName} | Testes Passed: ${passedPoints.length}`
            );

            // Processa cada test point passed
            for (const point of passedPoints) {
              totalProcessed++;
              totalPassed++;

              const testCaseId = point.testCase.id;
              const testCaseName = point.testCase.name;
              const lastResult = point.results[0];
              const runId = lastResult.testRun.id;
              const resultId = lastResult.id;

              // Busca attachments
              const attachments = await testPoints.getAttachmentsForTestResult(
                ADO_TOKEN,
                ADO_ORG,
                ADO_PROJECT,
                runId,
                resultId
              );

              const attachmentCount = attachments.length;

              const result = testPoints.mapTestPointToResult(
                point,
                planName,
                suiteName,
                attachmentCount
              );

              resultsArray.push(result);

              if (attachmentCount === 0) {
                totalWithoutAttachment++;
                console.log(
                  `       ⚠️  [${testCaseId}] ${testCaseName} - SEM ATTACHMENT`
                );
              }
            }
          } catch (error) {
            console.error(
              `       ❌ Erro ao processar suite: ${(error as Error).message}`
            );
            continue;
          }
        }
      } catch (error) {
        console.error(
          `  ❌ Erro ao processar plano: ${(error as Error).message}`
        );
        continue;
      }

      console.log('');
    }

    // Gera relatórios
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 RESULTADO FINAL DO SCAN');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    console.log(`Total de test points processados: ${totalProcessed}`);
    console.log(`Total com status Passed: ${totalPassed}`);
    console.log(
      `Total Passed SEM attachments: ${totalWithoutAttachment} ❌`
    );
    console.log(
      `Total Passed COM attachments: ${totalPassed - totalWithoutAttachment} ✅\n`
    );

    // Calcula summary e gera relatórios
    const summary = reportPage.calculateSummary(resultsArray);
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .split('T')[0];

    // Arquiva relatórios antigos antes de gerar novos
    reportManager.archiveOldReports();

    console.log('📄 Gerando relatórios...\n');

    reportPage.generateJsonReport(resultsArray, summary, timestamp);
    reportPage.generateCsvReport(resultsArray, timestamp);
    reportPage.generateHtmlReport(resultsArray, summary, timestamp);

    console.log('\n✅ Validação concluída!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Falha o teste se houver testes sem attachment
    if (totalWithoutAttachment > 0) {
      console.log(
        `\n❌ FALHA: Encontrados ${totalWithoutAttachment} teste(s) com status Passed mas SEM attachments!\n`
      );
      expect(totalWithoutAttachment, 'Existem testes Passed sem attachments').toBe(0);
    } else {
      console.log(
        '\n✅ SUCESSO: Todos os testes Passed possuem attachments!\n'
      );
    }

    await context.close();
  });
});
