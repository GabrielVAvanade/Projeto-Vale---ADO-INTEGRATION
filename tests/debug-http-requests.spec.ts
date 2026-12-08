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

test('DEBUG - Requisições HTTP Diretas para Suites', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  const ADO_TOKEN = process.env.ADO_TOKEN || '';
  const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
  const ADO_PROJECT = process.env.ADO_PROJECT || 'SAP S4 - Wave 1';

  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║ 🔍 DEBUG - REQUISIÇÕES HTTP DIRETAS                   ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  const auth = Buffer.from(`:${ADO_TOKEN}`).toString('base64');
  const encodedProject = encodeURIComponent(ADO_PROJECT);

  console.log(`🏢 Org: ${ADO_ORG}`);
  console.log(`📦 Project: ${ADO_PROJECT}`);
  console.log(`🔐 Token: ${ADO_TOKEN.substring(0, 20)}...`);
  console.log(`🔐 Auth Header: Basic ${auth.substring(0, 20)}...\n`);

  // Testar diferentes versões da URL
  const planId = 29753; // SIT 2 - VBM

  const urlVariations = [
    // Versão atual (com URL encoding)
    {
      name: 'Com URL Encoding (atual)',
      url: `https://dev.azure.com/${ADO_ORG}/${encodedProject}/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`,
    },
    // Versão sem URL encoding
    {
      name: 'Sem URL Encoding',
      url: `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`,
    },
    // Versão com %20 manualmente
    {
      name: 'Com %20 Manual',
      url: `https://dev.azure.com/${ADO_ORG}/SAP%20S4%20-%20Wave%201/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`,
    },
    // Versão com + (espaço em query string)
    {
      name: 'Com + para espaço',
      url: `https://dev.azure.com/${ADO_ORG}/SAP+S4+-+Wave+1/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`,
    },
  ];

  for (const variation of urlVariations) {
    console.log(`\n${'─'.repeat(70)}`);
    console.log(`📌 Testando: ${variation.name}`);
    console.log(`${'─'.repeat(70)}`);
    console.log(`URL: ${variation.url}`);

    try {
      const response = await page.request.get(variation.url, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      });

      console.log(`\n✅ Status: ${response.status()}`);
      console.log(`✅ OK: ${response.ok()}`);

      const contentType = response.headers()['content-type'] || 'unknown';
      console.log(`✅ Content-Type: ${contentType}`);

      let responseBody = '';
      try {
        const json = await response.json();
        console.log(`✅ JSON válido:`, JSON.stringify(json).substring(0, 150));

        if (json.value) {
          console.log(`✅ Suites encontradas: ${json.value.length}`);
        }
      } catch (e) {
        const text = await response.text();
        responseBody = text.substring(0, 200);
        console.log(`❌ Não é JSON válido`);
        console.log(`   Resposta: ${responseBody}...`);
      }
    } catch (error) {
      console.log(`❌ ERRO: ${(error as Error).message}`);
    }
  }

  console.log(`\n${'═'.repeat(70)}`);
  console.log('📋 RESUMO:');
  console.log('Se TODAS falharem com 404 → Pode ser permissão ou dados deletados');
  console.log('Se UMA funcionar → Use esta variação de URL');
  console.log(`${'═'.repeat(70)}\n`);

  await context.close();
});
