# 🚀 GUIA DE USO RÁPIDO - ADO Test Validation

## ⚡ Começar Agora

### 1. Executar Teste com Dados MOCK (Para Ver o Sistema Funcionando)

```bash
cd c:\VALE
npx playwright test mock-validation.spec.ts
```

**Resultado esperado:**
- ✅ 847 testes simulados processados
- ✅ 7 testes SEM attachments
- ✅ 840 testes COM attachments
- ✅ Relatórios gerados em JSON, CSV, HTML
- ✅ Compliance: 99.17%

**Arquivos gerados:**
```
ado-reports/
├── ado-validation-2026-12-04-MOCK.json
├── ado-validation-2026-12-04-MOCK.csv
└── ado-validation-2026-12-04-MOCK.html  ← Abra isto em um navegador!
```

---

## 📊 Ver Relatório HTML

### Opção 1: Abrir arquivo diretamente
```bash
# No Windows:
start c:\VALE\ado-reports\ado-validation-2026-12-04-MOCK.html

# Ou abrir com Python
python -m http.server 8000
# Depois visite: http://localhost:8000/c:\VALE\ado-reports\
```

### Opção 2: Usar Playwright Reporter
```bash
npx playwright show-report
```

---

## 🔍 Investigar Dados ADO (Quando Estiverem Disponíveis)

### Ver Planos Disponíveis
```bash
npx playwright test debug-list-plans.spec.ts
```

### Validar Planos Específicos
```bash
npx playwright test debug-plans.spec.ts
```

### Ver Detalhes dos Planos
```bash
npx playwright test debug-plan-details.spec.ts
```

---

## 🏃 Executar Teste de Produção

**Uma vez com dados reais no ADO:**

```bash
npm test
```

Isto executará:
1. ✅ Validar conexão com ADO
2. ✅ Buscar e filtrar test plans
3. ✅ Escanear testes e attachments
4. ✅ Arquivar relatórios antigos
5. ✅ Gerar novos relatórios
6. ✅ Exibir compliance rate

---

## 📋 Estrutura de Relatórios

### JSON Report
**Para:** Integração com sistemas, análise de dados  
**Contém:** Dados completos, sem limitações  
**Uso:** APIs, ferramentas de BI, automação

### CSV Report
**Para:** Importação em Excel  
**Contém:** Tabela com todos os testes  
**Uso:** Análise, filtros, gráficos no Excel

### HTML Report
**Para:** Visualização e compartilhamento  
**Contém:**
- 📊 Cards de resumo (total, sem, com attachments)
- ⚠️ Alerta de compliance
- ❌ Tabela com testes SEM attachments
- ✅ Tabela com testes COM attachments (todos)
- 📱 Design responsivo

---

## ⚙️ Customizar Filtros de Planos

**Arquivo:** `c:\VALE\pages\ADOLoginPage.ts`

Localizar método `filterTestPlans()` e modificar:

```typescript
filterTestPlans(plans: any[]): any[] {
  return plans.filter(plan => {
    // Incluir: contém 'SIT' ou 'UAT'
    const isSitOrUat = plan.name.includes('SIT') || plan.name.includes('UAT');
    
    // Excluir: 'Master' ou 'DO NOT EXECUTE'
    const isNotMaster = !plan.name.includes('Master');
    const isNotDoNotExecute = !plan.name.includes('DO NOT EXECUTE');
    
    // Adicione seus filtros aqui:
    // const isMyCustomFilter = plan.name.includes('MEU_FILTRO');
    
    return isSitOrUat && isNotMaster && isNotDoNotExecute;
  });
}
```

---

## 🔧 Troubleshooting

### Problema: "Token não foi carregado"
```
Solução: Verificar se .env existe e contém:
ADO_TOKEN=seu_token
ADO_ORG=VBM-IT-ADO
ADO_PROJECT=SAP S4 - Wave 1
```

### Problema: "Nenhuma suite encontrada"
```
Solução: Os plans estão vazios ou sem acesso
Verificar com tech lead os dados no ADO
```

### Problema: "Relatórios estão vazios"
```
Solução: Verificar se há testes com status "Passed"
Executar teste mock para validar sistema funciona
```

---

## 📊 Exemplo de Saída Console

```
╔════════════════════════════════════════════════════════╗
║ 🎯 TESTE MOCK - VALIDAÇÃO COM DADOS SIMULADOS         ║
╚════════════════════════════════════════════════════════╝

📊 Dados Mock Preparados:
   Total de testes: 847
   Testes SEM attachments: 7
   Testes COM attachments: 840

📊 Resumo Calculado:
   Total: 847
   Com Attachment: 840
   Sem Attachment: 7
   Compliance Rate: 99.17%

📦 Limpando relatórios antigos...
   ✅ Nenhum relatório para arquivar (3/3 recentes)

📄 Gerando relatórios...
✅ Relatório JSON gerado: ado-reports\ado-validation-2026-12-04-MOCK.json
✅ Relatório CSV gerado: ado-reports\ado-validation-2026-12-04-MOCK.csv
✅ Relatório HTML gerado: ado-reports\ado-validation-2026-12-04-MOCK.html

═════════════════════════════════════════════════════════
✅ TESTE MOCK CONCLUÍDO COM SUCESSO!
═════════════════════════════════════════════════════════
```

---

## 📁 Localizações Importantes

```
c:\VALE\
├── .env                     ← Variáveis (NÃO COMMITAR)
├── package.json            ← Dependências
├── DOCUMENTACAO.md         ← Guia técnico completo
├── STATUS_FINAL.md         ← Status e próximas ações
├── RESUMO.md              ← Resumo anterior
├── pages/                  ← Page Objects (POM)
├── tests/                  ← Testes Playwright
│   ├── ado-validation.spec.ts     ← Teste produção
│   └── mock-validation.spec.ts    ← Teste com mock data ✅
├── utils/                  ← Utilitários
├── ado-reports/           ← Relatórios gerados
│   ├── ado-validation-2026-12-04-MOCK.json
│   ├── ado-validation-2026-12-04-MOCK.csv
│   ├── ado-validation-2026-12-04-MOCK.html  ← ABRA ISTO!
│   └── old/               ← Relatórios antigos
└── test-logs/             ← Logs de execução
```

---

## ✅ Checklist de Uso

### Validar Sistema (HOJE):
- [ ] `npm install`
- [ ] `npx playwright install`
- [ ] `npx playwright test mock-validation.spec.ts`
- [ ] Abrir `ado-reports/ado-validation-2026-12-04-MOCK.html`
- [ ] Verificar relatórios JSON/CSV

### Resolver Dados (PRÓXIMO):
- [ ] Contatar tech lead
- [ ] Confirmar dados nos plans
- [ ] Executar `npm test` com dados reais
- [ ] Validar relatórios com dados reais

### Deploy (FUTURO):
- [ ] Configurar Azure Pipelines
- [ ] Integrar notificações
- [ ] Agendar execução periódica

---

## 🎓 Conceitos-Chave

| Termo | Significado |
|-------|------------|
| **Plan** | Plano de teste (ex: "SIT 2 - VBM") |
| **Suite** | Conjunto de testes (ex: "O2C-00077_Dry Bulk") |
| **Test Point** | Teste individual dentro de uma suite |
| **Attachment** | Evidência/artefato de um teste |
| **Compliance** | Percentual de testes com attachments |
| **POM** | Page Object Model - padrão de design |

---

## 📞 Próximos Passos

1. ✅ Execute o teste mock
2. ✅ Verifique os relatórios gerados
3. ⚠️ Contate tech lead sobre dados reais
4. 🚀 Execute com dados reais quando disponível
5. 🔄 Configure CI/CD para execução automática

---

**Versão:** 2.0  
**Data:** 2026-12-04  
**Status:** ✅ **PRONTO PARA USO**
