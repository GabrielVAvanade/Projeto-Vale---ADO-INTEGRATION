import { test, expect } from '@playwright/test';
import { ADOLoginPage } from '../pages/ADOLoginPage';
import { ADOTestPointsPage } from '../pages/ADOTestPointsPage';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

let envPath = '';
const pathOptions = [
  'c:\\VALE\\.env',
  path.join(process.cwd(), '.env'),
];

for (const tryPath of pathOptions) {
  if (fs.existsSync(tryPath)) {
    envPath = tryPath;
    break;
  }
}

if (envPath) {
  dotenv.config({ path: envPath });
}

test.describe('DEBUG - Validar Planos Específicos', () => {
  const ADO_TOKEN = process.env.ADO_TOKEN || '';
  const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
  const ADO_PROJECT = process.env.ADO_PROJECT || 'SAP S4 - Wave 1';

  // Planos que o tech lead indicou para validar
  const PLANS_TO_VALIDATE = [
    { name: 'SIT 2 - Accenture', id: 31212 },
    { name: 'SIT 2 - IBM CoE', id: 31210 },
    { name: 'SIT 2 - VBM', id: 29753 },
    { name: 'SIT 2 - IBM R&A', id: 31408 },
  ];

  test('DEBUG - Verificar Suites de cada plano', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const login = new ADOLoginPage(page);
    const testPoints = new ADOTestPointsPage(page);

    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║ 🔍 DEBUG - VALIDAÇÃO DE PLANOS ESPECÍFICOS            ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    console.log(`📦 Projeto: ${ADO_PROJECT}`);
    console.log(`🏢 Organização: ${ADO_ORG}\n`);

    // Validar token
    const isConnected = await login.validateTokenConnection(ADO_TOKEN, ADO_ORG);
    console.log(`✅ Token validado: ${isConnected ? 'SIM' : 'NÃO'}\n`);

    if (!isConnected) {
      throw new Error('Token inválido');
    }

    for (const plan of PLANS_TO_VALIDATE) {
      console.log(`\n${'─'.repeat(60)}`);
      console.log(`📋 PLAN: ${plan.name} (ID: ${plan.id})`);
      console.log(`${'─'.repeat(60)}`);

      try {
        // Tenta buscar suites
        const suites = await testPoints.getSuitesForPlan(
          ADO_TOKEN,
          ADO_ORG,
          ADO_PROJECT,
          plan.id
        );

        if (suites.length === 0) {
          console.log('❌ PROBLEMA: Nenhuma suite encontrada (404 ou vazio)');
          console.log('   Possíveis causas:');
          console.log('   1. Plano não existe ou está inacessível');
          console.log('   2. Projeto não está correto');
          console.log('   3. Token não tem permissão');
          continue;
        }

        console.log(`✅ ${suites.length} suite(s) encontrada(s):`);

        let totalTestPoints = 0;
        let totalPassed = 0;
        let totalWithoutAttachment = 0;

        for (const suite of suites.slice(0, 3)) {
          console.log(`\n  📂 Suite: ${suite.name} (ID: ${suite.id})`);

          const points = await testPoints.getTestPointsForSuite(
            ADO_TOKEN,
            ADO_ORG,
            ADO_PROJECT,
            plan.id,
            suite.id
          );

          console.log(`     Total de test points: ${points.length}`);

          const passedPoints = testPoints.filterPassedTestPoints(points);
          console.log(`     Com status Passed: ${passedPoints.length}`);

          totalTestPoints += points.length;
          totalPassed += passedPoints.length;

          // Verificar attachments dos primeiros 3 testes Passed
          for (const point of passedPoints.slice(0, 3)) {
            const lastResult = point.results[0];
            const runId = lastResult.testRun.id;
            const resultId = lastResult.id;

            const attachments = await testPoints.getAttachmentsForTestResult(
              ADO_TOKEN,
              ADO_ORG,
              ADO_PROJECT,
              runId,
              resultId
            );

            const status =
              attachments.length > 0
                ? `✅ ${attachments.length} attachment(s)`
                : '❌ SEM attachment';
            console.log(
              `        [${point.testCase.id}] ${point.testCase.name}: ${status}`
            );

            if (attachments.length === 0) {
              totalWithoutAttachment++;
            }
          }

          if (passedPoints.length > 3) {
            console.log(`        ... e mais ${passedPoints.length - 3} testes`);
          }
        }

        console.log(`\n  📊 Resumo do Plan:`);
        console.log(`     Total de test points: ${totalTestPoints}`);
        console.log(`     Status Passed: ${totalPassed}`);
        console.log(`     Sem attachment: ${totalWithoutAttachment}`);
      } catch (error) {
        console.error(`❌ ERRO ao processar plano: ${(error as Error).message}`);
      }
    }

    console.log(`\n${'═'.repeat(60)}`);
    console.log('✅ DEBUG CONCLUÍDO');
    console.log(`${'═'.repeat(60)}\n`);

    await context.close();
  });
});
