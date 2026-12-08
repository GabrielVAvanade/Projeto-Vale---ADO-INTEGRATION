import { test } from '@playwright/test';
import { ADOLoginPage } from '../pages/ADOLoginPage';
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

test('DEBUG - Listar todos os Plans', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const login = new ADOLoginPage(page);

  const ADO_TOKEN = process.env.ADO_TOKEN || '';
  const ADO_ORG = process.env.ADO_ORG || 'VBM-IT-ADO';
  const ADO_PROJECT = process.env.ADO_PROJECT || 'SAP S4 - Wave 1';

  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║ 📋 DEBUG - LISTAR TODOS OS PLANS                      ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  const allPlans = await login.getTestPlans(ADO_TOKEN, ADO_ORG, ADO_PROJECT);

  console.log(`\n📌 Total de Plans encontrados: ${allPlans.length}\n`);
  console.log('ID'.padEnd(10) + 'Nome do Plan');
  console.log('─'.repeat(80));

  const targetIds = [31212, 31210, 29753, 31408];

  allPlans.forEach((plan) => {
    const isTarget = targetIds.includes(plan.id);
    const marker = isTarget ? ' ⭐' : '   ';
    console.log(`${marker} ${plan.id.toString().padEnd(8)} ${plan.name}`);
  });

  console.log('\n' + '═'.repeat(80));
  console.log('⭐ = Planos indicados pelo tech lead\n');

  await context.close();
});
