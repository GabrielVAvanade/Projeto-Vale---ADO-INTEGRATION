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

test('DEBUG - Testar Diferentes Versões da API', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  const ADO_TOKEN = process.env.ADO_TOKEN || '';
  const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
  const ADO_PROJECT = encodeURIComponent(process.env.ADO_PROJECT || 'SAP S4 - Wave 1');

  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║ 🔍 DEBUG - DIFERENTES VERSÕES DA API                  ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  const auth = Buffer.from(`:${ADO_TOKEN}`).toString('base64');
  const planId = 29753; // SIT 2 - VBM

  // Testar diferentes endpoints e versões
  const endpoints = [
    {
      name: 'Test Suites (v7.0 - atual)',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`,
    },
    {
      name: 'Test Suites (v6.0)',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/${planId}/suites?api-version=6.0`,
    },
    {
      name: 'Test Cases (v7.0)',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/${planId}/testcases?api-version=7.0`,
    },
    {
      name: 'Test Plan Details (v7.0)',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/plans/${planId}?api-version=7.0`,
    },
    {
      name: 'Test Results by Project (v7.0)',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testresults?api-version=7.0`,
    },
    {
      name: 'Legacy Test Management API',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/tests?api-version=5.1`,
    },
  ];

  const results: any[] = [];

  for (const endpoint of endpoints) {
    console.log(`\n📌 ${endpoint.name}`);
    console.log(`   URL: ${endpoint.url.substring(0, 100)}...`);

    try {
      const response = await page.request.get(endpoint.url, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      });

      const status = response.status();
      const isSuccess = status === 200;

      console.log(`   Status: ${status} ${isSuccess ? '✅' : '❌'}`);

      if (isSuccess) {
        try {
          const json = await response.json();
          if (json.value) {
            console.log(`   ✅ ${json.value.length} itens encontrados!`);
            results.push({
              endpoint: endpoint.name,
              status: 200,
              items: json.value.length,
            });
          }
        } catch (e) {
          // JSON parse error
        }
      }
    } catch (error) {
      console.log(`   ❌ Erro: ${(error as Error).message}`);
    }
  }

  console.log(`\n${'═'.repeat(70)}`);
  console.log('📊 RESUMO DOS RESULTADOS:');
  console.log(`${'═'.repeat(70)}\n`);

  if (results.length === 0) {
    console.log('❌ NENHUM ENDPOINT FUNCIONOU');
    console.log('\n⚠️  Possíveis causas:');
    console.log('   1. Token está inválido ou expirado');
    console.log('   2. Permissões foram revogadas');
    console.log('   3. Planos foram deletados ou migrados');
    console.log('   4. Projeto foi renomeado ou removido');
    console.log('\n👉 Próximas ações:');
    console.log('   1. Verificar se o token é ainda válido');
    console.log('   2. Testar acesso manual via browser dev.azure.com');
    console.log('   3. Contatar o tech lead para confirmar os dados');
  } else {
    console.log('✅ ALGUNS ENDPOINTS FUNCIONARAM:\n');
    results.forEach((r) => {
      console.log(`   ${r.endpoint}: ${r.items} itens`);
    });
  }

  console.log(`\n${'═'.repeat(70)}\n`);

  await context.close();
});
