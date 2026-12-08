# 📋 Documentação - ADO Test Validation System v2.0

## 📌 Visão Geral

Sistema automatizado de validação de testes do Azure DevOps (ADO) que identifica testes com status **"Passed"** que carecem de **attachments** (evidências/artefatos), gerando relatórios detalhados em múltiplos formatos com **limpeza automática de relatórios antigos**.

**Versão:** 2.0  
**Data:** 2026-12-04  
**Padrão:** Page Object Model (POM)  
**Linguagem:** TypeScript + Playwright

## 🎯 Objetivo Principal

Validar a conformidade dos testes executados no ADO:
- ✅ Identificar testes Passed COM attachments
- ❌ Identificar testes Passed SEM attachments  
- 📊 Gerar relatórios detalhados (JSON, CSV, HTML)
- 📦 Manter histórico organizado com limpeza automática
- 🔄 Executar no CI/CD (Azure Pipelines)

## 🏗️ Arquitetura - Page Object Model (POM)

```
c:\VALE\
├── pages/                                # Page Objects (POM)
│   ├── ADOLoginPage.ts                  # Login e gerenciamento de plans
│   ├── ADOTestPointsPage.ts             # Test points e attachments
│   └── ADOReportPage.ts                 # Geração de relatórios detalhados
├── utils/                                # Utilitários
│   ├── logger.ts                        # Logging com arquivo
│   └── reportManager.ts                 # Gerenciamento de relatórios antigos ⭐ NEW
├── tests/
│   └── ado-validation.spec.ts           # Teste principal Playwright
├── ado-reports/                         # Relatórios gerados
│   ├── ado-validation-2026-12-04.json   # JSON (dados brutos)
│   ├── ado-validation-2026-12-04.csv    # CSV (Excel)
│   ├── ado-validation-2026-12-04.html   # HTML (visualização)
│   └── old/                             # Relatórios antigos (arquivados)
│       ├── ado-validation-2024-12-04.json
│       ├── ado-validation-2024-12-04.csv
│       ├── ado-validation-2024-12-04.html
│       └── ...
├── test-logs/                           # Logs de execução
│   └── test-2026-12-04T...log
├── .env                                 # Variáveis (NÃO COMMITAR)
├── .gitignore                           # Exclui .env, node_modules, etc
├── playwright.config.ts
├── tsconfig.json
├── package.json
├── azure-pipelines.yml
└── DOCUMENTACAO.md                      # Este arquivo
```

## 🔑 Setup Inicial

### 1. Variáveis de Ambiente

Criar arquivo `.env` na raiz:

```bash
ADO_TOKEN=seu_pat_token_aqui
ADO_ORG=VBM-IT-ADO
ADO_PROJECT=SAP S4 - Wave 1
```

**Importância:** Nunca commitar este arquivo! Já está em `.gitignore`.

---

### 🔒 ⚠️ SEGURANÇA - Configuração de Tokens

**IMPORTANTE:** Personal Access Tokens (PAT) NUNCA devem ser:
- ❌ Hardcoded no código
- ❌ Commitados no Git
- ❌ Incluídos em exemplos de documentação
- ❌ Compartilhados em texto puro

**Padrões de Configuração de Tokens (Recomendado):**

#### 1. **Variáveis de Ambiente (Recomendado)**
```bash
# Windows PowerShell
$env:AZURE_DEVOPS_PAT = "sua_chave_aqui"
$env:ADO_ORG = "VBM-IT-ADO"
$env:ADO_PROJECT = "SAP S4 - Wave 1"

# Linux/Mac
export AZURE_DEVOPS_PAT="sua_chave_aqui"
export ADO_ORG="VBM-IT-ADO"
export ADO_PROJECT="SAP S4 - Wave 1"
```

#### 2. **Arquivo .env Local (Projeto)**
- Criar arquivo `.env` na raiz do projeto
- NUNCA fazer commit deste arquivo
- Já está em `.gitignore` do projeto
- Carregado automaticamente pelo dotenv

#### 3. **Azure Key Vault (Produção)**
```typescript
// Para ambientes de produção usar Azure Key Vault
const credential = new DefaultAzureCredential();
const client = new SecretClient(vaultUrl, credential);
const token = await client.getSecret("ADO-PAT");
```

#### 4. **CI/CD Pipeline Secrets**
```yaml
# azure-pipelines.yml
variables:
  - group: ADO_Credentials  # Group de variáveis do Azure DevOps

jobs:
  - job: Test
    pool:
      vmImage: 'windows-latest'
    steps:
      - script: npm test
        env:
          AZURE_DEVOPS_PAT: $(AZURE_DEVOPS_PAT)  # Variable protegida
```

**Como Obter um Token PAT:**
1. Acesse: https://dev.azure.com/
2. Click no ícone de perfil → Personal access tokens
3. Clique em "New Token"
4. Escopo necessário: `vso.test_write`
5. Copie o token (aparece uma única vez)
6. Nunca compartilhe publicamente

**Verificação de Segurança:**
- ✅ `.env` está em `.gitignore`
- ✅ Token carregado via `process.env` ou `os.getenv()`
- ✅ Git hooks bloqueiam commits com secrets
- ✅ Logs nunca exibem tokens completos (mascarados com `...`)

---

### 2. Instalar Dependências

```bash
cd c:\VALE
npm install
npx playwright install
```

### 3. Executar Testes

```bash
npm test
```

## 📋 Componentes Principais

### 1. ADOLoginPage.ts ⭐ Autenticação

**Responsabilidades:**
- Validar conexão com ADO usando token PAT
- Buscar todos os test plans
- Filtrar planos contendo 'SIT' ou 'UAT'
- **REMOVER automaticamente:** "Master", "DO NOT EXECUTE"

**Métodos:**
```typescript
validateTokenConnection(token, org): Promise<boolean>
getTestPlans(token, org, project): Promise<Plan[]>
filterTestPlans(plans): Plan[]  // Remove Master e DO NOT EXECUTE ✅
```

**Planos Filtrados:**

| Excluídos | Razão |
|-----------|-------|
| Master Test Repository | Referência, não executável |
| **DO NOT EXECUTE ** | Plano de teste apenas |

### 2. ADOTestPointsPage.ts ⭐ Test Points

**Responsabilidades:**
- Buscar suites de cada plan
- Buscar test points de cada suite
- Filtrar apenas testes com status "Passed"
- Buscar attachments de cada resultado
- Mapear dados para resultado padronizado

**Métodos:**
```typescript
getSuitesForPlan(token, org, project, planId): Promise<Suite[]>
getTestPointsForSuite(token, org, project, planId, suiteId): Promise<TestPoint[]>
filterPassedTestPoints(testPoints): TestPoint[]  // Apenas status Passed
getAttachmentsForTestResult(token, org, project, runId, resultId): Promise<Attachment[]>
mapTestPointToResult(point, planName, suiteName, attachmentCount): Result
```

**Dados Mapeados:**
```typescript
{
  planName: string              // Ex: "SIT 2 - VBM"
  planId: number
  suiteName: string             // Ex: "O2C-00077_Dry Bulk"
  suiteId: number
  testCaseId: number            // Ex: 31478
  testCaseName: string          // Ex: "Create PO ZHV - M2371N"
  runId: number
  resultId: number
  status: "Passed"              // Status exato
  attachmentCount: number       // 0 = sem evidência ❌, >0 = com evidência ✅
  hasAttachment: boolean
  executedBy: string            // Ex: "Jorge Francisco"
  executedDate: string          // ISO format: 2024-11-17T20:57:00Z
}
```

### 3. ADOReportPage.ts ⭐ Relatórios Detalhados

**Responsabilidades:**
- Calcular estatísticas de compliance
- Gerar relatório JSON (dados brutos)
- Gerar relatório CSV (Excel)
- Gerar relatório HTML (visualização)
- Detalhar TODOS os testes com/sem attachments

**Métodos:**
```typescript
calculateSummary(results): Summary
generateJsonReport(results, summary, timestamp): string
generateCsvReport(results, timestamp): string
generateHtmlReport(results, summary, timestamp): string
```

**Relatório JSON - Estrutura:**
```json
{
  "timestamp": "2026-12-04",
  "summary": {
    "total": 847,
    "withAttachment": 840,
    "withoutAttachment": 7,
    "complianceRate": "99.17",
    "plansSummary": {
      "SIT 2 - VBM": {
        "total": 450,
        "with": 445,
        "without": 5
      },
      "SIT 2 - Accenture": {
        "total": 320,
        "with": 318,
        "without": 2
      }
    }
  },
  "results": [
    {
      "planName": "SIT 2 - VBM",
      "testCaseId": 31478,
      "testCaseName": "Create PO ZHV - M2371N",
      "attachmentCount": 0,
      "hasAttachment": false,
      "executedBy": "Jorge Francisco",
      "executedDate": "2024-11-17T20:57:00Z"
    }
  ]
}
```

**Relatório HTML:**
- 📊 Cards de resumo com cores
- ⚠️ Alerta de compliance
- ❌ Tabela com testes SEM attachments
- ✅ Tabela com testes COM attachments (todos os detalhes)
- 📱 Design responsivo

**Relatório CSV:**
```csv
planName,suiteName,testCaseId,testCaseName,attachmentCount,hasAttachment,executedBy,executedDate
SIT 2 - VBM,O2C-00077_Dry Bulk,31478,Create PO ZHV - M2371N,0,false,Jorge Francisco,2024-11-17T20:57:00Z
SIT 2 - VBM,O2C-00077_Dry Bulk,31479,Approve workflow,0,false,Jorge Francisco,2024-11-17T21:05:00Z
```

### 4. ReportManager.ts ⭐ NEW - Gerenciamento Automático

**Novo em v2.0!** Limpeza automática de relatórios antigos.

**Responsabilidades:**
- Arquivar automaticamente relatórios antigos
- Manter apenas últimos 3 relatórios recentes
- Mover excedentes para pasta `old/`
- Listar relatórios recentes

**Métodos:**
```typescript
archiveOldReports(): void              // Chamado antes de gerar novos
listRecentReports(): string[]
getReportsDir(): string
getOldReportsDir(): string
```

**Comportamento:**
```
Execução 1: ado-validation-2026-12-04.json
Execução 2: ado-validation-2026-12-05.json + anterior
Execução 3: ado-validation-2026-12-06.json + 2 anteriores
Execução 4: ado-validation-2026-12-07.json + 2 anteriores + 1 arquivado ✅
            ↓
            Mantém 3 recentes
            Move 1 antigo → old/
```

**Output Console:**
```
📦 Limpando relatórios antigos...
   📁 Movido: ado-validation-2024-12-04.csv → old/
   📁 Movido: ado-validation-2024-12-04.json → old/
   ✅ 2 relatório(s) arquivado(s)
```

### 5. FileLogger.ts - Logging

**Responsabilidades:**
- Registrar eventos de execução
- Salvar logs em arquivo
- Timestamps automáticos

**Arquivos Gerados:**
```
test-logs/
├── test-2026-12-04T20-15-30-219Z.log
├── test-2026-12-04T20-30-45-512Z.log
└── ...
```

## 🚀 Fluxo de Execução

### Step 1: Validar Conexão
```
1. ✅ Carrega variáveis de .env
2. ✅ Valida token PAT no ADO
3. ✅ Verifica acesso à organização
4. ✅ Exibe credenciais (token mascarado)
```

### Step 2: Buscar e Filtrar Test Plans
```
1. ✅ Busca TODOS os 14 plans
2. ✅ Filtra: Contém 'SIT' ou 'UAT'
3. ✅ Remove: "Master", "DO NOT EXECUTE"
4. ✅ Resultado: 11 plans válidos
```

### Step 3: Scan Completo com Detalhes
```
Para cada plan válido:
  → Busca suites
  → Para cada suite:
    → Busca test points
    → Filtra status = "Passed"
    → Para cada Passed:
      ✅ Busca attachments
      ✅ Conta attachments
      ✅ Registra dados completos
      
↓ Arquiva relatórios antigos (> 3 recentes)
↓ Gera novos relatórios (JSON, CSV, HTML)
↓ Exibe resumo de compliance
```

**Exemplo de Output:**
```
📊 RESULTADO FINAL DO SCAN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total de test points processados: 847
Total com status Passed: 847
Total Passed SEM attachments: 7 ❌
Total Passed COM attachments: 840 ✅

Taxa de Compliance: 99.17% ✅

📦 Limpando relatórios antigos...
   ✅ 4 relatório(s) arquivado(s)
   
📄 Gerando relatórios...
✅ Relatório JSON gerado: ado-reports\ado-validation-2026-12-04.json
✅ Relatório CSV gerado: ado-reports\ado-validation-2026-12-04.csv
✅ Relatório HTML gerado: ado-reports\ado-validation-2026-12-04.html
```

## 🔗 ADO Interaction & API Endpoints

### ADO REST API Endpoints Utilizados

#### 1. Plans API - Buscar Todos os Test Plans
- **Endpoint:** `GET /org/{org}/{project}/_apis/testplan/plans?api-version=7.0`
- **Autenticação:** Basic Auth (PAT Token)
- **Implementação:** `pages/ADOLoginPage.ts:75` → `getTestPlans()`
- **URL Example:**
  ```
  https://dev.azure.com/VBM-IT-ADO/SAP%20S4%20-%20Wave%201/_apis/testplan/plans?api-version=7.0&$top=100
  ```

#### 2. Suites API - Buscar Suites de um Plan
- **Endpoint:** `GET /org/{org}/{project}/_apis/testplan/{planId}/suites?api-version=7.0`
- **Autenticação:** Basic Auth (PAT Token)
- **Implementação:** `pages/ADOTestPointsPage.ts:63` → `getSuitesForPlan()`
- **URL Encoding:** Projeto com espaços → `encodeURIComponent("SAP S4 - Wave 1")`
- **URL Example:**
  ```
  https://dev.azure.com/VBM-IT-ADO/SAP%20S4%20-%20Wave%201/_apis/testplan/29753/suites?api-version=7.0&$top=200
  ```

#### 3. Test Points API - Buscar Test Points de uma Suite
- **Endpoint:** `GET /org/{org}/{project}/_apis/testplan/{planId}/suites/{suiteId}/testpoints?api-version=7.0`
- **Autenticação:** Basic Auth (PAT Token)
- **Implementação:** `pages/ADOTestPointsPage.ts:104` → `getTestPointsForSuite()`
- **Response:** Array com status (Passed, Failed, Blocked, etc.)

#### 4. Attachments API - Buscar Attachments de um Test Result
- **Endpoint:** `GET /org/{org}/{project}/_apis/testresults/{runId}/attachments?resultId={resultId}&api-version=7.0`
- **Autenticação:** Basic Auth (PAT Token)
- **Implementação:** `pages/ADOTestPointsPage.ts:142` → `getAttachmentsForTestResult()`
- **Returns:** Array com attachment count (0 = sem evidência)

---

### Authentication Implementation

**Token Format & Encoding:**
```typescript
// Implementação em ADOLoginPage.ts:19
const auth = Buffer.from(`:${token}`).toString('base64');

// Exemplo:
// Token: "AypVKB5bkgpCD0IKnLnu..."
// Encoded: "Ok"[token_base64]"
// Header: Authorization: Basic Ok[token_base64]
```

**Security Considerations:**
- PAT (Personal Access Token) é sensitive → Nunca logado completo
- Sempre usar HTTPS com dev.azure.com
- Tokens devem ser armazenados em `.env` (nunca em código)
- Base64 encoding não é segurança, apenas formato padrão HTTP Basic Auth

---

### HTML Locators & Selectors

**Dashboard Modal (Novo Layout):**

| Elemento | Locador | Tipo | Arquivo |
|----------|---------|------|---------|
| Modal Container | `#testsModal` | CSS ID | ADOReportPage.ts:555 |
| Modal Header | `.modal-header` | CSS Class | ADOReportPage.ts:140 |
| Close Button | `.close-btn` | CSS Class | ADOReportPage.ts:177 |
| Export Button | `.export-btn` | CSS Class | ADOReportPage.ts:200 |
| Summary Cards | `.card` | CSS Class | ADOReportPage.ts:67 |
| Card "Com Attachment" | `.card.with` | CSS Selector | ADOReportPage.ts:72 |
| Card "Sem Attachment" | `.card.without` | CSS Selector | ADOReportPage.ts:71 |
| Modal Table | `#modalTable` | CSS ID | ADOReportPage.ts:560 |
| Table Body | `#modalTableBody` | CSS ID | ADOReportPage.ts:570 |

**Interactivity:**
- Click no `.card` → `openModal(type)` dispara
- Click no `.close-btn` → `closeModal()` fecha
- Click no `.export-btn` → `exportToXLSX()` baixa arquivo

---

### API Response Data Structure

**Test Point Object:**
```typescript
{
  id: number,                    // Test point ID
  planId: number,               // Plan ID (29753 = SIT 2 - VBM)
  suiteId: number,              // Suite ID
  testCase: {
    id: number,                 // Test case ID (Ex: 31478)
    name: string                // Test case name (Ex: "Create PO ZHV - M2371N")
  },
  results: [                     // Array de execuções
    {
      id: number,              // Result ID
      outcome: "Passed",       // Status (Passed/Failed/Blocked/etc)
      testRun: { id: number }, // Run ID
      completedDate: string    // ISO format date
      lastRunBy: string        // Executed by user
    }
  ]
}
```

**Attachment Object:**
```typescript
{
  id: number,
  filename: string,
  size: number,
  url: string,
  contentType: string
}
```

---

## 📊 Formato dos Relatórios

### 1. JSON Report
**Arquivo:** `ado-validation-YYYY-MM-DD.json`

Contém dados completos para integração com sistemas externos.

**Resumo (summary):**
```json
{
  "total": 847,                    // Total de testes Passed
  "withAttachment": 840,           // Com attachments
  "withoutAttachment": 7,          // Sem attachments
  "complianceRate": "99.17",       // % de conformidade
  "plansSummary": {                // Breakdown por plan
    "SIT 2 - VBM": {"total": 450, "with": 445, "without": 5}
  }
}
```

**Resultados (results[]):**
Cada teste Passed com todos os detalhes.

### 2. CSV Report
**Arquivo:** `ado-validation-YYYY-MM-DD.csv`

Headers:
```
planName,planId,suiteName,suiteId,testCaseId,testCaseName,runId,resultId,status,attachmentCount,hasAttachment,executedBy,executedDate
```

**Uso:** Importação direta em Excel, análise em BI tools.

### 3. HTML Report
**Arquivo:** `ado-validation-YYYY-MM-DD.html`

**Seções:**
1. **Header** - Título e data
2. **Summary Cards** - Total, sem, com attachments
3. **Alert** - Status de compliance
4. **❌ Tabela SEM Attachments** - Todos os testes sem evidência
5. **✅ Tabela COM Attachments** - Todos os testes com evidência (detalhes)
6. **Footer** - Metadados

**Interatividade:**
- Tabelas com scroll horizontal
- Cores temáticas (gradientes)
- Responsive design (mobile-friendly)

## 🔄 Exemplo de Execução Completa

```bash
$ npm test

✅ Variáveis carregadas: ADO_TOKEN, ADO_ORG, ADO_PROJECT

▶ Step 1: Validar conexão
  📌 Validando token para organização: VBM-IT-ADO
     Status: 200
     ✅ Token válido!
  ok 1 - Conexão validada com sucesso!

▶ Step 2: Buscar e filtrar Test Plans
  📌 Buscando Test Plans para projeto: SAP S4 - Wave 1
     ✅ 14 planos encontrados
     🎯 Planos SIT/UAT filtrados: 11 ✅ (removeu 2 Master + DO NOT EXECUTE)
     • SIT 2 - VBM (ID: 29753)
     • SIT 2 - Accenture (ID: 31212)
     ...
  ok 2 - Test Plans filtrados com sucesso!

▶ Step 3: Scan completo
  📌 Iniciando scan completo...
  
  ▶ Processando Plan: SIT 2 - VBM (ID: 29753)
     📋 Buscando suites para plan 29753...
     ✅ 10 suite(s) encontrada(s)
     
     └─ Suite: O2C-00077_Dry Bulk (ID: 31446)
        Testes Passed: 50
        ⚠️ [31478] Create PO ZHV - SEM ATTACHMENT
        ✅ [31479] Approve workflow - COM 3 attachments
        ...
  
  ... (mais plans)
  
  📊 RESULTADO FINAL DO SCAN
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Total de test points: 847
  Total Passed: 847
  SEM attachments: 7 ❌
  COM attachments: 840 ✅
  Compliance: 99.17% ✅
  
  📦 Limpando relatórios antigos...
     📁 Movido: ado-validation-2024-12-04.csv → old/
     📁 Movido: ado-validation-report.html → old/
     ✅ 2 relatório(s) arquivado(s)
  
  📄 Gerando relatórios...
  ✅ Relatório JSON: ado-reports\ado-validation-2026-12-04.json
  ✅ Relatório CSV: ado-reports\ado-validation-2026-12-04.csv
  ✅ Relatório HTML: ado-reports\ado-validation-2026-12-04.html
  
  ✅ Validação concluída!
  ✅ SUCESSO: 99.17% compliance!

  3 passed (12.2s)
```

## 🔐 Segurança

### Proteções Implementadas

1. **Token mascarado em logs:**
   - Exibido: `***MASKED***...` (truncado)
   - Nunca há token completo exibido
   - Git hooks bloqueiam commits contendo secrets

2. **.env não é commitado:**
   - `.gitignore` exclui `.env`
   - `.env` NUNCA deve ser compartilhado
   - Configure tokens via variáveis de ambiente

3. **Autenticação robusta:**
   - Basic Auth com encoding Base64
   - HTTPS (dev.azure.com)
   - PAT tokens com expiração configurável
   - Tokens carregados via `process.env` ou `os.getenv()` (não hardcoded)

4. **Relatórios podem ser públicos:**
   - Contêm nomes de testes (não sensível)
   - Não contêm tokens ou credenciais
   - HTML é estático (sem código executável)

5. **Padrões de Configuração de Tokens:**
   - ✅ Variáveis de ambiente (recomendado)
   - ✅ Arquivo `.env` local (projeto)
   - ✅ Azure Key Vault (produção)
   - ✅ CI/CD Pipeline Secrets (automatização)
   - ❌ Nunca hardcoded no código
   - ❌ Nunca em exemplos de documentação
   - ❌ Nunca compartilhado em texto puro

**Referência:** Veja seção "🔒 ⚠️ SEGURANÇA - Configuração de Tokens" no Setup Inicial para padrões completos.

## ⚙️ Customizações

### Alterar número de relatórios recentes

`c:\VALE\utils\reportManager.ts`
```typescript
export const reportManager = new ReportManager('ado-reports', 5);  // 5 ao invés de 3
```

### Alterar filtro de planos

`c:\VALE\pages\ADOLoginPage.ts`
```typescript
filterTestPlans(plans: any[]): any[] {
  return plans.filter(plan => {
    // Incluir: contém 'SIT' ou 'UAT'
    // Excluir: contém 'Master' ou 'DO NOT EXECUTE'
    // Adicionar seu próprio filtro aqui
  });
}
```

### Adicionar novos campos aos relatórios

`c:\VALE\pages\ADOTestPointsPage.ts`
```typescript
mapTestPointToResult(...) {
  return {
    // Novos campos
    customField: 'valor',
    duration: calculateDuration(),
    ...
  };
}
```

## 🐛 Troubleshooting

| Problema | Causa | Solução |
|----------|-------|---------|
| "Token não foi carregado" | .env não existe ou está vazio | Criar `.env` com ADO_TOKEN= |
| "404 - Page not found" | Plano sem acesso ou vazio | Pulado automaticamente ✅ |
| "Executable doesn't exist" | Browsers não instalados | `npx playwright install` |
| Relatórios vazios (0 testes) | Nenhum teste Passed ou filtro muito restritivo | Verificar planos ativos |

## 📈 Métricas Esperadas

**Baseado em dados de 2024-12-04:**

| Métrica | Valor |
|---------|-------|
| Total de Plans | 14 |
| Plans Válidos (SIT/UAT) | 11-13 |
| Total de Testes Passed | ~847 |
| Taxa de Compliance | ~99% |
| Tempo de Execução | ~12-15s |

## 🔗 Próximos Passos

- [ ] Integração com Azure Pipelines (yaml configurado)
- [ ] Notificações (Slack/Email)
- [ ] Dashboard em tempo real
- [ ] Histórico de compliance
- [ ] Análise de tendências

## 📚 Referências

- [Azure DevOps REST API](https://docs.microsoft.com/rest/api/azure/devops)
- [Playwright](https://playwright.dev)
- [TypeScript](https://www.typescriptlang.org/docs)

---

**Versão:** 2.0  
**Data:** 2026-12-04  
**Status:** ✅ Produç