import { test } from '@playwright/test';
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

test('DEBUG - Detalhes do Plan', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  const ADO_TOKEN = process.env.ADO_TOKEN || '';
  const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
  const ADO_PROJECT = encodeURIComponent(process.env.ADO_PROJECT || 'SAP S4 - Wave 1');

  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║ 📋 DEBUG - DETALHES DO PLAN                           ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  const auth = Buffer.from(`:${ADO_TOKEN}`).toString('base64');

  // Planos para verificar
  const plansToCheck = [
    { id: 29753, name: 'SIT 2 - VBM' },
    { id: 31210, name: 'SIT 2 - IBM CoE' },
    { id: 31212, name: 'SIT 2 - Accenture' },
    { id: 31408, name: 'SIT 2 - IBM R&A' },
  ];

  for (const plan of plansToCheck) {
    console.log(`\n${'─'.repeat(70)}`);
    console.log(`📋 ${plan.name} (ID: ${plan.id})`);
    console.log(`${'─'.repeat(70)}`);

    try {
      const url = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/plans/${plan.id}?api-version=7.0`;

      const response = await page.request.get(url, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok()) {
        const json = await response.json();

        console.log(`✅ Status: ${response.status()} (Plan acessível)`);
        console.log(`\nDetalhes:`);
        console.log(`  ID: ${json.id}`);
        console.log(`  Name: ${json.name}`);
        console.log(`  State: ${json.state || 'N/A'}`);
        console.log(`  RootSuiteId: ${json.rootSuiteId || 'N/A'}`);
        console.log(`  Description: ${json.description ? json.description.substring(0, 50) : 'N/A'}`);
        console.log(`  IsPublic: ${json.isPublic || 'N/A'}`);
        console.log(`  Revision: ${json.revision || 'N/A'}`);

        // Se tem rootSuiteId, tentar buscar a suite raiz
        if (json.rootSuiteId) {
          console.log(`\n📂 Tentando acessar Root Suite (ID: ${json.rootSuiteId})...`);

          const suiteUrl = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/${plan.id}/suites/${json.rootSuiteId}?api-version=7.0`;
          const suiteResponse = await page.request.get(suiteUrl, {
            headers: {
              'Authorization': `Basic ${auth}`,
              'Content-Type': 'application/json',
            },
          });

          if (suiteResponse.ok()) {
            const suiteJson = await suiteResponse.json();
            console.log(`   ✅ Root Suite encontrada!`);
            console.log(`   Name: ${suiteJson.name}`);
            console.log(`   SuiteType: ${suiteJson.suiteType || 'N/A'}`);
            console.log(`   TestCaseCount: ${suiteJson.testCaseCount || 0}`);
          } else {
            console.log(`   ❌ Erro ao acessar root suite: ${suiteResponse.status()}`);
          }
        }

        // Tentar listar todas as suites
        console.log(`\n📂 Tentando listar todas as suites...`);
        const suitesUrl = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/${plan.id}/suites?api-version=7.0&$top=200`;
        const suitesResponse = await page.request.get(suitesUrl, {
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
        });

        console.log(`   Status: ${suitesResponse.status()}`);
        if (suitesResponse.ok()) {
          const suitesJson = await suitesResponse.json();
          console.log(`   ✅ ${suitesJson.value ? suitesJson.value.length : 0} suites encontradas`);
        } else {
          console.log(`   ❌ Erro ao listar suites`);
        }
      } else {
        console.log(`❌ Status: ${response.status()} (Plan não acessível)`);
      }
    } catch (error) {
      console.log(`❌ Erro: ${(error as Error).message}`);
    }
  }

  console.log(`\n${'═'.repeat(70)}\n`);

  await context.close();
});
