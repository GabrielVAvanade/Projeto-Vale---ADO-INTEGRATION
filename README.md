# 🧪 ADO Test Validation - Playwright + POM

Validação automática de testes no Azure DevOps que tiveram status "Passed" mas não possuem attachments (evidências).

## 🚀 Quick Start

### 1. Instalar Dependências
```bash
npm install
npx playwright install
```

### 2. Configurar Token
Criar arquivo `.env` na raiz:
```env
ADO_TOKEN=seu_token_aqui
ADO_ORG=VBM-IT-ADO
ADO_PROJECT=SAP S4 - Wave 1
```

### 3. Rodar Teste
```bash
# Modo padrão (headless)
npm test

# Com UI interativo
npm run test:ui

# Em modo debug
npm run test:debug

# Ver relatório
npm run report
```

## 📊 Relatórios Gerados

Após a execução, encontre em `ado-reports/`:
- 📄 `ado-validation-YYYY-MM-DD.json` - Dados estruturados
- 📋 `ado-validation-YYYY-MM-DD.csv` - Para Excel
- 🎨 `ado-validation-YYYY-MM-DD.html` - Visualização bonita

## 🏗️ Arquitetura POM

```
pages/
├── ADOLoginPage.ts         → Autenticação & Plans
├── ADOTestPointsPage.ts    → Test Points & Attachments  
└── ADOReportPage.ts        → Relatórios

tests/
└── ado-validation.spec.ts  → Teste principal (3 steps)
```

## 📖 Documentação Completa

Veja `DOCUMENTACAO.md` para:
- ✅ Explicação detalhada do POM
- ✅ Fluxo de dados
- ✅ Integração CI/CD
- ✅ Métricas e KPIs
- ✅ Troubleshooting

## 🔧 CI/CD - Azure Pipelines

Arquivo `azure-pipelines.yml` configura:
1. Setup de dependências
2. Execução de testes
3. Publicação de relatórios

## 🛠️ Troubleshooting

| Problema | Solução |
|----------|---------|
| Token inválido | Verificar `.env` e gerar novo token |
| Sem relatórios | Confirmar permissões e diretório `ado-reports/` |
| Testes lentos | Normal - analisa 1000+ test points |

## 📝 License

MIT

---

**Padrão utilizado:** Page Object Model (POM)  
**Framework:** Playwright + TypeScript  
**Versão:** 1.0.0
