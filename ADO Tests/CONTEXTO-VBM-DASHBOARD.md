# Contexto do Projeto — VBM SIT Dashboard

> Documento de handoff. Serve para retomar o trabalho numa nova conversa com o Claude e para
> passar o projeto a outro profissional. Cobre **dois dashboards** que vivem nesta pasta.
> Projeto: **VBM IT Foundation Project — SAP S4 Wave 1** (Vale, com Accenture, IBM CoE e SNP)
> Entregáveis atuais: **`vbm-sit-dashboard_SIT2_26.html`** e **`vbm-bug-tracking_07.html`**
> Atualizado em **4 de dezembro de 2026**
> Versões anteriores deste documento: `OLD_Versions/CONTEXTO-VBM-DASHBOARD_2026-11-09.md`
> (descrevia o `SIT2_02`) e `..._2026-11-27.md` (descrevia o `SIT2_19`).

---

## 1. O que é este projeto

Dois dashboards HTML de **arquivo único**, que leem dados **ao vivo** do Azure DevOps (ADO).
Sem servidor e sem build: chamam a API REST do ADO direto do navegador. Abre-se o arquivo e
informa-se um token. As únicas bibliotecas externas (PptxGenJS, html2canvas, SheetJS) vêm de CDN.

| Dashboard | Para quê |
|---|---|
| **SIT2 Execution Dashboard** (`vbm-sit-dashboard_SIT2_NN.html`) | Acompanhar a execução do SIT Cycle 2: cenários, test cases, curvas S, defeitos, critérios de saída. Substituiu um PowerPoint montado à mão e **gera esse PowerPoint sozinho** |
| **Bug Tracking** (`vbm-bug-tracking_NN.html`) | Usado na **reunião diária de 30 min** para cobrar a resolução de defeitos dos pontos focais de cada área. Prioriza por severidade (S1/S2), test cases impactados, aging, responsável e organização. **Também escreve de volta no ADO** (seção 12) |

### Qual arquivo é qual

| Arquivo | O que é |
|---|---|
| **`vbm-sit-dashboard_SIT2_26.html`** | **Dashboard SIT2 ativo.** A versão numerada mais alta da pasta é sempre a corrente |
| `vbm-sit-dashboard_SIT2_01…25.html` | Histórico do SIT2. Cada número é um passo; ver seção 15 |
| **`vbm-bug-tracking_07.html`** | **Bug Tracking ativo** (`_01…_06` são o histórico) |
| `vbm-sit-dashboard_147.html` / `_146.html` | SIT Cycle 1 (referência histórica; só correções pontuais) |
| `vbm-sit-dashboard_COUPA_03.html` | Recorte do Coupa, derivado do SIT1 |
| `APP_Capacity_graph.xlsx` (em `Documents/`, fora desta pasta) | Planilha com as datas planejadas por aplicação; já está embutida no código como `APP_PLAN` (seção 10) |
| `OLD_Versions/` | Versões e documentos anteriores |

> **Existe uma pasta irmã, `Documents/ADO_State_Update/`**, com scripts **PowerShell** de manutenção
> do ADO (exportar test points, aplicar tags de motivo, fechar defeitos já retestados, etc.) e os
> logs deles. **Não faz parte dos dashboards e este documento não a cobre.** Esses scripts
> **escrevem no ADO**: ler e entender antes de rodar qualquer um.

> **Regra de versionamento:** ao alterar um dashboard, **grava-se uma versão nova numerada**
> (`_25` → `_26`), copiada da anterior. Não se edita a anterior no lugar, **a menos que a pessoa
> peça explicitamente "atualizar a mesma versão"**. Permite voltar atrás sem git — a pasta não é
> um repositório. A numeração pode ter saltos ou cópias idênticas (`_09` = `_08`).

---

## 2. Como trabalhar neste projeto (convenções)

- **Idioma:** conversa e documentação em **português**; o texto da interface e os comentários
  do código estão em **inglês**.
- **Fluxo de uma mudança:** copiar a versão corrente para o próximo número → editar a cópia →
  validar (seção 14) → entregar o arquivo. Quem pediu abre o HTML e confere.
- **Edição do código:** o HTML é grande (600 KB+). Mudanças pequenas com busca-e-troca de trecho
  único; mudanças maiores com um script Python que **falha se o trecho não for encontrado
  exatamente uma vez** (`assert s.count(a)==1`). Isso evita editar a ocorrência errada.
- **Cuidado com trechos repetidos:** várias tabelas de test cases têm colunas parecidas (modal
  do cenário, modal por business group/Cumulative, modal da aba Applications). Ao alterar uma,
  confirmar que a outra não foi alterada por engano — e dizer ao final **quais modais mudaram**.
- **Pedido ambíguo?** Quando o pedido é de **proposta** ("antes de adicionar me mostre uma
  prévia"), apresentar o desenho e esperar o OK. Foi assim com o forecast e com o painel Baseline.
- **Pergunta de investigação ("por que…?") não é pedido de alteração.** Responder com o que o
  código faz e como conferir, sem mexer em nada, e oferecer a mudança.
- **Premissas viram texto na entrega:** toda decisão tomada por suposição é dita ao final.
- **Nada de segredo no arquivo.** O PAT nunca é gravado no HTML (seção 3).

---

## 3. Autenticação

O PAT **não está no arquivo**.

> **Não tente "esconder" o token no arquivo.** Criptografar ou ofuscar não resolve: para o
> navegador desfazer, a chave viaja junto. É segurança de fachada.

Ao abrir, um formulário pede o PAT, validado contra o ADO antes de qualquer carga. Token
inválido nunca é gravado; o válido vai para `sessionStorage` (ou `localStorage` com "Keep me
signed in", chave `vbm-sit-pat`). O botão **Sign out** limpa. Os dois dashboards compartilham o
mesmo mecanismo e a mesma chave.

**Escopos do token:**

| Dashboard | Escopos |
|---|---|
| SIT2 | Test Management (read) · Work Items (read) |
| Bug Tracking | os mesmos **+ Work Items (Read & write)**, só necessário para o modo de edição |

| Item | Valor |
|---|---|
| Organização | `VBM-IT-ADO` |
| Projeto | `SAP S4 - Wave 1` |
| Iteração do ciclo | `SAP S4 - Wave 1\SIT Cycle 2` |
| Test Plans (SIT2) | `PLAN_IDS = [31212, 31210, 29753, 31408, 41720]` |

`31408` = plano **IBM R&A**. **`41720` = SIT 2 PLUS** (entrou na `_21`): é um plano à parte, que
**abre desmarcado** no filtro Plan e tem tratamento próprio (seção 6).

> **`PLAN_ID` é só `PLAN_IDS[0]`**, usado na checagem de login e nas mensagens. Qualquer busca de
> dados tem de percorrer `PLAN_IDS` inteiro. Já quebrou: o bulk de test points usava só
> `PLAN_ID` e zerava três planos em silêncio.

### "Failed to fetch" tem duas causas

O navegador não as distingue, e confundi-las custou meio dia:

- **Token recusado.** O ADO responde com um redirecionamento ao host de login, que não tem
  CORS; o navegador bloqueia e reporta erro de rede em vez do 401.
- **Rede.** VPN desligada, proxy, firewall.

O teste que separa: abrir `https://dev.azure.com/VBM-IT-ADO` numa aba. Carregou? É o token.
Não carregou? É a rede. Há também `_netCheck()` no console.

### A armadilha do HTTP 203

O ADO responde **203 com uma página HTML de login** quando não aceita o token. 203 é 2xx, então
`response.ok` é `true`. A guarda `adoCheck()` cobre isso, e `adoGet` / `adoPost` /
`adoGetFull` passam por ela.

> **Ao adicionar uma chamada à API, use os helpers.** Um `fetch` direto reintroduz o bug. (A
> única exceção é o `PATCH` do modo de edição do Bug Tracking, que passa por `adoCheck` também.)

---

## 4. Descoberta de campos customizados — não adivinhe

`resolveField(candidates, regex, ids, label, valueRe)` tenta, em ordem:

1. Nomes candidatos via `probeField` — um campo inexistente devolve **400 e zera o lote inteiro**
2. **Verifica se o campo tem valores** — um nome pode existir e estar vazio em tudo
3. Lê até 12 work items e procura por regex no nome (**só aparecem campos preenchidos**)
4. Procura pelo **valor** conhecido

Quando o **reference name é conhecido**, usa-se só `probeField` (sem regex): amostrar poucos
work items pode não achar um campo que só poucas centenas de itens preenchem.

| Campo | Constante | Onde |
|---|---|---|
| SIT Scope | `SIT_SCOPE_CANDIDATES` | Test Case (e Suite como fallback) |
| Responsible Org | `ORG_FIELD_CANDIDATES` | Test Case e Bug (`Assigned Organization for Defect Fix`) |
| **Applications** (picklist) | `APP_FIELD_CANDIDATES = ['Custom.Applications','Custom.Application']` | **Test Case (`appFieldTC`) e Bug (`appFieldBug`)** — ver aviso abaixo |
| Business Group | `BIZ_GROUP_CANDIDATES` | Test Case (e Suite) |
| E2E Macro Scenario | `E2E_FIELD_CANDIDATES` | Test Case; valor da Suite como fallback |
| Root Cause | `ROOT_CAUSE_CANDIDATES` | Bug |
| Blocker Reason | `BLOCKER_FIELD_CANDIDATES` | Bug — alimenta o donut de Block Reason |
| Assigned Work Stream | `WS_CANDIDATES` | Bug (só no Bug Tracking) |
| Target Resolution Date | `TARGET_CANDIDATES` | Bug (só no Bug Tracking) |

**Campo quase sempre vazio** (Blocker Reason): ler um work item só devolve campos com valor, então
a descoberta por nome em poucos itens falha. O Blocker Reason é procurado em até 60 defeitos, em
lotes de 12, antes de desistir.

> **Aviso sobre aplicação — a regra mudou três vezes, a vigente é a `_25`:**
> 1. até a `_20`: pasta `App - <nome>` da suite;
> 2. `_21`: campo `Apps` (texto livre) casado por **substring** com a lista `APP_PLAN`;
> 3. **`_25` (vigente): o campo picklist `Custom.Applications`, de cada TEST CASE e de cada
>    DEFEITO.** Substituiu o texto livre `Custom.Apps`, que vinha com erros de grafia e vários
>    apps no mesmo valor. **O valor do picklist É o nome** (sem casamento por substring).
>    `canonApp()` só troca a grafia pela de `APP_PLAN` quando diferem em caixa, acento ou
>    pontuação, para o Forecast e as abas nunca partirem um app em dois.
>
> A pasta `App - …` **não define mais aplicação** (`sc.appName` ficou vazio de propósito).

> **Organização:** o campo antigo era texto livre e virou drop-down "Assigned Organization for
> Defect Fix". O formulário tem **dois** campos de organização — o outro é "Created By
> Organization" — então a regra exige *organização* **e** *defeito*.

> **Lições das regex, todas pagas caro:** `Apps` no plural não casava com `app|application`.
> `Integração` não casava com `integration`. Quando falhar, use `_dumpFields()` (SIT2) em vez de
> ampliar a regra às cegas. O console mostra, ao carregar, o campo escolhido para cada um
> (`🔎 …resolved to`) e avisa se não achar.

### Campos rich-text

Vários chegam como HTML: `<div>Bank Integration ; Control-M </div><br>`. O helper
**`plainText()`** limpa; aplicado a SIT Scope, Business Group, Root Cause, Applications, E2E e
Blocker Reason. **`splitApps()`** divide por `;` (um picklist traz um valor só, mas uma lista
separada por `;` continua funcionando).

> **`jsArg()` escapa para atributo HTML, não só para JavaScript.** Uma aspa dupla no dado
> fechava o `onclick` e o resto vazava como markup.
>
> **E escapar duas vezes é tão ruim quanto não escapar.** Vários helpers de card (`rc`, por
> exemplo) já chamam `jsArg` internamente — passar `jsArg(valor)` para eles produz o valor
> **com aspas dentro do dado**, e nenhum filtro casa. Foi assim que todo modal por business
> group voltava "No test cases match". **Passe o valor cru para quem já escapa.**

---

## 5. Como os dados estão no ADO

### SIT2 agrupa por Area Path / Custom.Group, não por semana

**No SIT2 `weeksData` é uma lista de business groups** — a estrutura do array do SIT1 foi
mantida para não reescrever metade do dashboard, mas a chave de agrupamento é outra. **Por isso o
nome `allWeeksData`/`weeksData` engana**: não use `w.id`/`w.name` como se fosse uma semana (o
filtro Weeks já listou business groups por causa disso — seção 8).

`SIT2_BG_LIST` é a **ordem de exibição**, não um portão:

```
Commercial · Procurement and Logistics · HSE and ESG · Operations and Asset Management ·
Finance and Others · IT · Energy
```

Um grupo que aparece em `Custom.Group` e não está na lista (o **HR** foi o caso) era **descartado
em silêncio**. Hoje `discoverExtraBgs()` os descobre nos dados e os lista depois dos conhecidos
(`BG_EXTRA` / `allBgNames()`), com aviso na tela.

Os nomes têm prefixo numérico nas pastas do ADO (`2-Procurement & Logistics`).
`stripBgPrefix()` tira o prefixo (a tela mostra "Comercial", não "1-Comercial");
`shortGroupLabel()` abrevia para os eixos dos gráficos.

### A semana de um cenário vem dos test cases

`Custom.PlannedWeek` existe na suite e no test case. **No SIT2 a semana não define o
agrupamento**, mas define as curvas S, a visão "Consolidated — by Week" e o **filtro Weeks**.
`scPlannedWeek(sc)` decide a semana de um cenário por **maioria entre as semanas dos seus test
cases** (empate: a semana mais cedo) e `weekBucket()` a coloca em `Week 1…5` ou **TBD**.
`scWeekBucket(sc)` é a regra única — todo painel que fala de semana passa por ela.

### Plano `41720` — SIT 2 PLUS

- **Está em `PLAN_IDS`**, mas o filtro Plan **abre sem ele** (`PLANS_OFF_BY_DEFAULT`). Marcar o
  plano traz os cenários dele para os números; a escolha da pessoa sobrevive a um refresh.
- **Os test cases dele não são "SIT2+"**: a tag `sit2+` não os exclui do escopo
  (`isSit2Plus` ignora `planId === 41720`), eles contam nos totais principais.
- **O painel Baseline SIT2 não inclui o plano 41720**, nem com o filtro Plan marcado (seção 11).
- O bulk de test points agora **segue o token de continuação**: antes cortava cada plano em
  ~2000 pontos, e o SIT 2 PLUS tem ~4000.
- **Se o total de cenários cair de uma versão para outra**, compare o filtro Plan: o menu mostra
  "N sc · N tc" por plano. Um cenário **movido** (não copiado) para o 41720 some do plano antigo.

### Nenhuma suite é descartada antes de buscar os pontos

Um filtro descartava suites por quatro condições e, com elas, os test points: **371 test cases
desapareciam em silêncio.** Hoje toda suite é consultada e só descartada depois, se não tiver
pontos.

### Area Path não está na Suite

O `System.AreaPath` das suites é sempre a raiz. A área real está nos **Test Cases**.

### O nome do tester

1. O campo no test point chama **`tester`**, não `assignedTo`
2. Vem zerado (GUID `00000000-...`)
3. **`lastResultDetails` fica aninhado em `results`**

O responsável vem de `System.AssignedTo` do work item. Quem **executou** é `lastRunBy`.

### Data de execução de um test case pendente

O ADO preenche a data de um test case que nunca rodou com um valor falso (`0001-01-01`).
`execDateCell` mostra **em branco** quando o test case está Pending ou a data é anterior a 2000.

### Evidência — não é legível pela API

A evidência fica em "Test result attachments"; nesta organização a API devolve `count: 0`. **O
critério de evidência é confirmado à mão** — uma caixa, como o Go/No-Go.

---

## 6. Regras de negócio

### Status de um cenário

Pior status entre seus test cases: **Failed** > **Blocked** > **Ongoing** > **Passed** (todos
passed ou N/A) > **Pending**.

### Status de um test point

| `outcome` | `lastResultState` | Significa |
|---|---|---|
| `passed`/`failed`/`blocked`/`notApplicable` | `completed` | resultado final |
| `unspecified` | `ready` | **Pending** |
| `unspecified` | `pending` | **Ongoing** |

Ler só o `outcome` zera o Ongoing.

### O modelo de escopo — Valid / Invalid Scope (checkboxes)

Estado em `SCOPE = {valid, carry, na, deferred, sit2plus}`.

| Caixa | Marca | Padrão |
|---|---|---|
| **Valid scope** | test cases que **não** são N/A, Deferred, SIT2+ nem Carry Over | marcada |
| **Carry Over** | tag `sit1_carryover` | marcada |
| **+ Deferred** | tag `move to uat` | desmarcada |
| **+ Not Applicable** | outcome `NotApplicable` | desmarcada |
| **+ SIT2+** | tag `sit2+` (**exceto** test cases do plano 41720) | desmarcada |

Todas podem ser desmarcadas. A regra tem **dois modos** (`tcInValidScope`):

- **Valid marcado:** as outras caixas *somam* à base. Um test case com várias exclusões
  (Carry Over **e** Deferred) só aparece se **todas** estiverem liberadas.
- **Valid desmarcado:** cada caixa marcada nomeia um grupo e o test case aparece se pertencer a
  **qualquer** grupo marcado.

O contador ao lado de cada opção é **bruto** (conta sobreposições), de propósito. A nota
"Outside the selected scope: …" foi **removida da barra** a pedido (o contador por opção fica).
O **Exit Criteria sempre mede o escopo válido**.

> **Cuidado ao buscar e substituir.** Existem *motivos de bloqueio* que contêm o texto "move to
> SIT2" (`App Related - VBM Approval required to move to SIT2`). São outra taxonomia e **devem
> ficar como estão**.

### Executado, pass rate, execution rate

```
Executado  = Passed + Failed
Pass Rate  = Passed / (Passed + Failed)
Exec Rate  = (Passed + Failed) / total planejado
```

> Um cenário com 19 TCs aprovados e 1 bloqueado tem outcome Blocked e **não** conta como executado.

### Estado × evento

Quase tudo conta **estado atual**. Só três lugares contam **eventos datados** (`lastRunDate`):
as curvas S (executado), Daily Progress / Tester Ranking, e a aba Period Report.

### O balde TBD

Trabalho sem semana no calendário vai para um balde **TBD**. `weekBucket(w)` é a **regra única**.
O TBD soma nos totais mas **não tem meta** (trabalho sem data não pode estar atrasado). Some
quando vazio.

### A barra de progresso — `advBar`

O preenchimento é o **executado**, o marcador é o **devido até agora**, a cor é a **distância**.

| Condição | Leitura |
|---|---|
| `real >= esperado` | **verde** — em dia ou adiantado |
| `real >= esperado × 0.90` | **laranja** — ligeiramente atrás |
| `real < esperado × 0.90` | **vermelho** — atrás |
| `esperado = 0` **e nada executado** | neutro, "not started" |
| `esperado = 0` **e já há execução** | verde, "x pts ahead" (adiantado — **não** "not started") |

`ADV_WARN_RATIO = 0.90` é **razão, não diferença de pontos**.

Abaixo do `target X%` a barra mostra **"N of M TC due"** — **sempre que há alvo > 0**, esteja
adiantada, no alvo ou atrasada (só some com alvo 0 % ou sem data). No SIT1 (`_145`) só o
Cumulative recebia esse texto, **e com um tooltip com a conta semana a semana**
(`weightedExpectedTC`); a conta por semana **não** existe no SIT2.

**Meta dentro da semana:** 10 slots de 10%, dois por dia útil, às **13h e 18h BRT**. Sexta 18h =
100%; sábado e domingo ficam em 100%. A cumulativa é **ponderada pelo volume** de cada semana.
`_explainTarget()` imprime a decomposição.

### Defeitos

```
Inválido  = Rejected ou Cancelled
Válido    = o resto
Aberto    = válido e não Closed/Done
Densidade = válidos / TC executados
```

Defeitos com tag `demo`, `test data` ou `sample` são **removidos na origem** (`EXCLUDED_BUG_TAGS`),
com a quantidade declarada na tela. Os defeitos do SIT2 vêm de uma consulta por
`System.IterationPath = 'SAP S4 - Wave 1\SIT Cycle 2'`.

### Block Reason — vem do campo **Blocker Reason**, não de tags

O donut **BY BLOCK REASON** conta, por motivo, os **test cases distintos pendentes** ligados a
defeitos **ativos** com aquele motivo.

- **Fonte:** o campo **Blocker Reason** do bug (`b.blockerReason`). **As tags não são mais lidas**.
- **Lista de motivos:** `BLOCK_REASON_TAGS` (nome mantido por histórico) fixa a **ordem** da
  legenda. Um valor do campo **fora** da lista aparece mesmo assim, depois dos listados
  (`blockReasonList()`).
- **Comparação:** sem diferenciar maiúsculas e com espaços colapsados; **pontuação diferente
  (travessão × hífen) é um motivo diferente** de propósito.
- **Estados "ativos"** (`BLOCK_ACTIVE_STATES`): New, Active, **Reopened**, In Analysis, Fix in
  Progress, Awaiting Information, **Pending App/Report** (também é um *estado*) e Deferred.
  **Ready for Retest, Rejected, Closed e Cancelled não bloqueiam.**
- **Sobreposição:** um test case com defeitos em mais de um motivo conta em cada um; o **centro
  do donut mostra os test cases distintos**, com nota no card.
- **Por que um motivo some:** só aparece com contagem > 0 de **test cases pendentes**. Cai por:
  valor diferente do configurado; defeito em estado não ativo; defeito sem test case ligado;
  test cases já Passed/N-A; filtros da barra. **`_blockReasonDiag()`** diz em qual etapa.

### Critérios de saída nas projeções

```
meta de execução  = planejado x 95%
meta de aprovação = planejado x 95% x 85%
```

**Ambos arredondam por business group e somam.**

---

## 7. Calendário do SIT2

| Constante | Valor | Para que |
|---|---|---|
| `WEEK_TZ_OFFSET` | `-3` | BRT |
| `WEEK_ANCHOR` | `{week:2, monday:'2026-11-16'}` | **Week 2 = seg 16/nov/2026** |
| `WEEK_MONDAY_OVERRIDE` | `{'Week 1':'2026-11-11'}` | **Week 1 começa numa quarta, 11/nov** (semana curta) |
| `WEEK_SPANS` | por semana | substitui duração e dias com meta de uma semana especial |
| `WEEK_LENGTH` / `WEEK_SLOT_DAYS` | `7` / `5` | semana seg–dom; só dias úteis carregam meta |
| `CYCLE_WEEKS` | `5` | semanas desenhadas |
| `TARGET_WEEK` | `5` | fechamento comprometido (Week 5 = 7–13/dez) |
| `PROGRESS_DAYS` | `10` | janela dos gráficos diários e do ritmo do Forecast |
| `EXIT_EXEC_PCT` / `EXIT_PASS_PCT` | `95` / `85` | critérios de saída |

```
Week 1  Nov 11-15 (curta)   Week 3  Nov 23-29    Week 5  Dec 7-13  <- fechamento
Week 2  Nov 16-22           Week 4  Nov 30-Dec 6
```

> Qualquer cálculo que assumia "sete dias a partir de uma segunda, cinco úteis" consulta
> `weekSpanDays()` e `weekSlotDays()`. A `APP_PLAN` do Forecast tem **fim planejado em 18/dez** —
> é outro calendário (da planilha), não o fechamento da Week 5.

> **A armadilha do fuso:** `tzNow()` **não pode somar `getTimezoneOffset()`** — o timestamp já é
> absoluto. Invisível num navegador em UTC; de Montreal deslocava quatro horas.

> **Prazo vencido:** passada a data-alvo, o Trend to Close entra em modo próprio ("CLOSE DATE PASSED").

---

## 8. Estrutura do dashboard SIT2

### Barra de filtros (global)

`Plan | SIT Scope | Resp.Org | E2E M. Scenario | Bus.Grp | App | Weeks | Valid / Invalid Scope`

Todos multi-seleção com Select all / Clear e contagem por opção.

| Filtro | Nível | Origem |
|---|---|---|
| Plan | **cenário** (derruba cenários inteiros) | plano do cenário; **41720 abre desmarcado** |
| **Weeks** | **cenário** | a **semana planejada** (`scWeekBucket`): Week 1…5 sempre, mais TBD se houver; mostra as datas |
| App | **test case** | campo **`Applications`** do test case; opções = valores encontrados + "(not set)" |
| SIT Scope | test case | campo SIT Scope |
| Resp.Org | test case | campo de organização |
| E2E M. Scenario | test case | campo E2E Macro Scenario (rótulo abreviado de propósito) |
| Bus.Grp | test case | Custom.Group / Area Path |
| Valid / Invalid Scope | test case | modelo de escopo (seção 6) |

- **Weeks** controla o cumulativo da Consolidated View e **não** o Scenarios Overview. Como o
  filtro é por cenário, um cenário sem `PlannedWeek` cai em TBD.
- **Valores novos entram marcados** (exceto `PLANS_OFF_BY_DEFAULT`); desmarcações sobrevivem ao refresh.
- **Layout:** cada rótulo + seu filtro formam um bloco (`.gfb-grp`). A barra fica numa linha
  enquanto couber e **quebra por blocos**.
- Um test case em dois valores de App (ou grupos) conta nos dois; **a soma das seleções pode
  passar do total**.

**Como os dados circulam:** `allWeeksData` é a cópia mestre; `buildFilteredData(org,weeks)`
produz `weeksData` (o 2º parâmetro é o conjunto de **semanas**, aplicado por cenário);
`scopeAllWeeks` ignora o filtro de semana. O painel Baseline e o Forecast leem `allWeeksData` /
`scopeAllWeeks`.

### Abas

| Aba | Seções (na ordem da tela) |
|---|---|
| **Leadership Review** | **Baseline SIT2** · Productivity by Resp.Org · Daily Progress · Trend to Close · Completion Forecast · Participation & Capacity · First-Pass Rate · Key Issues & Blockers · Areas Not Advancing · TC by Business Group and Resp.Org · Test Cases by Tester · Tester Ranking |
| **Execution** | Cumulative S-Curve **(no topo)** · Scenarios Overview · Consolidated — by Business Group · Consolidated — by Week · Execution Charts · Detailed — by Week · Detailed — by Business Group |
| **Applications** | **Forecast — Capacity vs Deadline** · Scenarios Overview · Consolidated by Application · S-Curve · Execution Charts · Detailed View |
| **Defects** | Overview · Analytics (KPIs · **Block Reason** · Open: State/Severity/Org/Area · **Open defects by application (tabela)** · Closed: Org/Area/Root Cause/**Application** donut) · By Week & Aging · Defect Register |
| **Exit Criteria Overview** | Exit Gate Readiness · Criteria (7 gates) |
| **Insights** | What the Numbers Say · Findings |
| **Key Highlights** | Por business group, com comentário editável |
| **Period Report** | Period · Execution · Defects |

Abre por padrão na **Execution**. A exportação para PowerPoint segue **a mesma ordem da tela**
(ao mover uma seção, mover também a lista `S('aba',[ids],…)` do export).

### Cores das organizações

`orgBase(org)` é a **fonte única**: o selo da tabela e as barras/legenda do gráfico de
produtividade usam a mesma cor. Accenture roxo · IBM azul · VBM Functional verde escuro · **VBM
Key User verde mais claro** · demais orgs cinza.

### Modais de lista de test cases — quem mostra o quê

Há **três** tabelas de test cases e elas **não têm as mesmas colunas**:

| Modal | Aberto por | Colunas (resumo) |
|---|---|---|
| **Cenário** (`openScenario`) | clicar no nome de um cenário | … Estado · Week · **Defect(s) Associated** · **Bug Status** · **Executed By** · Assigned Org · Execution Date · Tags. Carrega os defeitos na hora |
| **Consolidated** (`_openConsolidatedDrill`) | cards por **business group, by week e Cumulative** da aba Execution | TC ID · Title · Status · Scenario · **Assigned To** · **Executed By** *(só no filtro Executed)* · E2E · Week · Business Group · App · Org · **Defect(s) Associated** · **Bug Status** · **Assigned to (Bug)** · **Assigned Organization for Defect Fix** · Execution Date · Tags |
| **Applications** (`openAppConsolidatedDrill`) | cards da aba Applications | TC ID · Title · Status · Scenario · Assigned To · **Executed By** *(só Executed)* · E2E · Application · Business Group · Org · Execution Date · Tags — **sem colunas de defeito** |

- Os defeitos da tabela **Consolidated** vêm do mapa `tcBugMap` + `bugsData` (`bugCellsFor`), não
  de `tc.bugs` (que só existe depois de abrir o cenário). Só aparecem defeitos do ciclo e não
  excluídos por tag. Com 2+ defeitos, as quatro colunas de defeito trazem **uma linha por defeito,
  na mesma ordem**.
- Se for pedido "colunas de defeito" também na aba Applications, é uma mudança igual à da
  Consolidated, mas **nunca foi feita**.

### Gráficos de barra, cards, tabelas

- `shortGroupLabel()` abrevia rótulos de eixo; rótulo longo rotaciona **−40°** e o `% exec.` também.
- Cards da Consolidated View (Applications): nome da app na coluna da esquerda (largura 170 px,
  corta em 4 linhas, nome completo no tooltip); os cards **não repetem o nome** e são menores.

### Exit criteria — 7 gates

| Gate | Regra | Meta |
|---|---|---|
| `scope` | executado / total | >= 95% |
| `pass` | passed / executado | >= 85% |
| `critical` | críticos aprovados | 100% |
| `evidence` | **confirmação manual** | — |
| `s1` | S1 abertos | 0 |
| `s2` | checkbox manual + S2+ abertos | — |
| `gonogo` | checkbox manual + aprovador | — |

Os três manuais ficam em `localStorage` (`vbm-sit-exit-gates`) — **só naquele navegador**. O
oitavo critério (readiness report) **não foi implementado**.

### Defect Register, Key Highlights, Period Report, Drilldowns, Export PowerPoint

- **Defect Register:** uma linha por responsável e estado, só defeitos **abertos**, com test
  cases **distintos** impactados.
- **Key Highlights:** **o comentário é escrito à mão**, em `localStorage` (`vbm-sit-highlights`),
  com Export/Import em JSON.
- **Period Report:** o ADO guarda só a **última** execução de cada test point.
- **Drilldowns:** modal com **Export XLSX** e colunas ordenáveis (`MutationObserver` em
  `#modal-body`).
- **Export PowerPoint:** template Vale, na ordem das abas. Bibliotecas de **três hosts em
  sequência** (PptxGenJS **não está no cdnjs**). `trimCanvas()` recorta a margem branca.

---

## 9. Aba Defects — defeitos por aplicação (`_25`)

O defeito **tem aplicação própria**: o picklist `Applications` do **defeito** (`b.apps`,
`appFieldBug`). **Não herda mais** a aplicação dos test cases ligados (a `_19`–`_24` herdava, pela
pasta). Defeito sem valor = `(not set)`.

- **Open defects by application:** **tabela** (não donut), uma linha por aplicação com defeito
  aberto: defeitos abertos · S1–S4 · **TCs impactados** (test cases pendentes **distintos** atrás
  desses defeitos) · quem são os responsáveis, com a contagem de cada um. Ordenada por TCs
  impactados; clicar numa linha abre a lista de defeitos (`openBugByApp`).
- **Closed defects:** donut **BY APPLICATION** com as `APP_TOP = 10` mais frequentes e o resto em
  "Other (N apps)"; o centro mostra os defeitos distintos.
- Respeita os filtros da barra. Se o campo `Applications` não for achado nos defeitos, tudo cai
  em "(not set)" (aviso no console).

---

## 10. Aba Applications

**Aplicação = valor do picklist `Applications` do test case** (`tc.apps`, seção 4). **Só os test
cases que carregam o valor** entram: cada cenário aparece **fatiado** (`scSlice`) só com esses
test cases, com contagens e status recalculados — **nunca o cenário inteiro**. Um cenário com
test cases de apps diferentes aparece em cada um. Test case **sem** o campo preenchido **não
pertence a nenhuma aplicação** e fica fora da aba. Um mesmo nome em business groups diferentes é
uma aplicação só.

> As abas **Execution e Applications se sobrepõem de propósito**: a Execution é o consolidado.

### Forecast "Capacity vs Deadline"

Gráfico de barras de intervalo, uma linha por aplicação, com três datas:

| Data | Origem |
|---|---|
| **Planned Start** | tabela `APP_PLAN` embutida (da planilha `APP_Capacity_graph.xlsx`) |
| **Capacity End** | **calculada ao vivo** a partir do ritmo real de execução |
| **Planned End** | tabela `APP_PLAN` (hoje 18/dez para todos) |

**Regras (`computeAppForecast`):**

- **Casamento por nome completo normalizado** (`fcKey`) com o valor do campo `Applications`
  (`tc.apps`). A planilha tinha 8 nomes com acento corrompido, **corrigidos no código**. Apps da
  tabela sem test cases, e apps com test cases fora da tabela, são **listados no rodapé do
  gráfico**. Três apps achados no campo e **ausentes do plano** foram acrescentados com datas
  **padrão** (30/nov → 18/dez, duração 0) na `_25` — **ajustar quando o plano real vier**:
  `SAP SCP Mobile Stock and Inventory Apps (foundry)`, `GED SAP 24.2 (OpenText)`, `V-TAX`.
- **Capacity End** = início + `ceil(TCs pendentes ÷ ritmo)` dias úteis (mesma regra da planilha).
  Início = hoje, ou o Planned Start se estiver à frente. **Dias úteis:** segunda a sexta, **sem
  25/12 e 1/1** (`FC_HOLIDAYS`).
- **Ritmo:** o do próprio app nos últimos `PROGRESS_DAYS` dias, **a partir de 3 execuções**
  (`FC_MIN_OBS`); antes disso, o do plano (TCs ÷ duração planejada). **`FC_FEW_LEFT = 5`
  (`_25`):** sem ritmo medido nem duração planejada, um app com **5 test cases pendentes ou
  menos** assume **1 dia útil** de trabalho. Com mais que isso, fica "No capacity measure" e a
  linha **diz o motivo** (`why`).
- **Status:** `late` · `risk` · `tight` (folga ≤ `FC_TIGHT_DAYS` = 2) · `ok` · `done` · `empty` ·
  `unmeasured`.
- **Bloqueio (regra da `_21`, combinada com o responsável):** um test case pendente conta como
  bloqueado **só se** o resultado dele é **Blocked ou Failed** **e** está ligado a um defeito
  aberto em estado ativo. O app fica **BLOCKED** apenas quando **todos** os test cases pendentes
  estão bloqueados; se só alguns estão, a linha mostra "x of y TCs blocked" (aviso, não bloqueio).
- **Alavanca** (`FC_LEVERS`), pela razão capacidade necessária ÷ atual: até ×1,2 "Overtime /
  Saturday" · até ×1,4 "Saturday + Sunday" · acima, "More testers". **Limites sugeridos pelo
  Claude e aprovados — não são regra do cliente.**
- Respeita os filtros da barra, **exceto o de semana**. Clicar numa linha abre os detalhes.

Para mudar uma data, editar `APP_PLAN`.

---

## 11. Painel Baseline SIT2 (Leadership Review)

Primeira seção da aba. Tabela de **test cases por TC Group, separados em SI e BC**.

- **Baseline** = ciclo inteiro no **escopo válido (Valid + Carry Over)**: tudo menos N/A,
  Deferred e SIT2+. **Ignora a barra de filtros e os checkboxes de escopo**.
- **Exclui o plano `41720`** (SIT 2 PLUS), mesmo com ele marcado no filtro Plan — a nota do
  painel diz isso.
- **TC Group** (cada test case conta **uma vez**, no primeiro que servir): **Carry Over** (tag)
  → **Apps** (o test case tem o campo `Applications` preenchido) → **BC SIT2** (o resto).
- **SI / BC** = valor do campo **SIT Scope** (Solution Integrity / Business Critical). `SI+BC`
  conta **nas duas** colunas; `TBD` ou vazio só no **Total** (uma nota diz quantos).
- **Duas visões** (seletor no topo): **uma linha por business group** (padrão) ou **grupos lado
  a lado**.
- As colunas "Origem" e "ADO status" do exemplo original **não** são mostradas.

---

## 12. Dashboard de Bug Tracking (`vbm-bug-tracking_07.html`)

Pensado para a reunião diária: cada **área** tem um ponto focal e o objetivo é cobrar posição
sobre os defeitos, priorizando S1/S2.

**Estrutura da tela:** filtros no topo (severidade, S1+S2, busca, incluir
closed/rejected/cancelled, **Exclude Ready for Retest**, Edit mode) → Work Stream por **área**
→ Severidade → Aging (mais velhos primeiro) → Assigned To → Assigned Organization → **Defect list**.

- **Área** = agrupamento do *Assigned Work Stream* pela tabela `STREAM_MAP` (Work Stream →
  Agrupador Área → Responsáveis). Work Stream sem entrada é avisado no console e **fica sem
  dono**. `S4>SAP>R2R/FSCM` foi mapeado a Finance **por suposição**.
- **ABAP** ainda não existe como Work Stream: um defeito atribuído a um dos e-mails em
  `AREA_BY_ASSIGNEE` conta na área **ABAP**. Na lista, um `↪` marca essas linhas. Quando o ABAP
  existir como Work Stream, basta apagar a entrada.
- **TCs impacted** = test cases ligados ao defeito, nos planos SIT2, que **não** estão
  Passed/N-A. Vem dos test points; o bulk responde 404 nesta organização, então cai para suite a
  suite (**isso não é erro**). O Bug Tracking ainda usa `PLAN_IDS=[31212,31210,29753,31408]` —
  **sem o 41720** (ver pendências).
- **Limiares:** `AGING_ALERT = 14`, `AGING_WATCH = 7`, `STALE_DAYS = 3`.
- **Target resolution:** coluna na lista, em vermelho com os dias de atraso quando a data passou
  e o defeito segue aberto. Dia convertido para **Brasília**.
- **Filtros "facetados":** cada painel ignora o próprio filtro.

**Modo de edição (escreve no ADO):** State, Organization e Assigned To editáveis na lista. Cada
mudança é **um PATCH** (`application/json-patch+json`) com `test` em `/rev` (concorrência
otimista). **Requer token com Work Items (Read & write)**. ⚠️ **Só foi testado contra respostas
simuladas**, nunca contra o ADO real — fazer o primeiro teste num defeito sem importância.

---

## 13. Armadilhas da API do ADO

| Situação | O que fazer |
|---|---|
| `$expand` com `fields` | duas chamadas separadas |
| Campo inexistente | 400 e **zera o lote todo** — use `resolveField`/`probeField` |
| WIQL não vê Test Suites | use a API de Test Plans |
| Paginação | `continuationToken` pode vir **no header** (`x-ms-continuationtoken`) |
| `/test/Plans/{id}/suites` | 404 — use `/testplan/...` |
| Bulk de test points | pode responder **404** (cai para suite a suite, não é erro); quando funciona, **seguir o token**, senão corta em ~2000 |
| Anexos de execução | API devolve vazio nesta organização |
| `Microsoft.VSTS.TCM.Steps` | XML de vários KB por TC — passada separada |

> `processPoints` **acumula** em `sc.counts` sem zerar: cada cenário deve ser processado
> **exatamente uma vez**.

---

## 14. Validar uma mudança (checklist)

1. **Sintaxe:** extrair o maior `<script>` e rodar `node --check`. Contar `<div` × `</div>`.
2. **Abrir no navegador e olhar.** Servir a pasta (`python -m http.server 8777`) e abrir
   `http://localhost:8777/<arquivo>`.
3. **Dados simulados:** sem token não há dados. Esconder o overlay de login
   (`#overlay { display:none }`), injetar dados sintéticos nas variáveis globais
   (`allWeeksData`, `weeksData`, `bugsData`, `tcBugMap`…), chamar a função de render e **medir**
   (contagens, textos, `getBoundingClientRect` para sobreposição). Para descoberta de campo,
   substituir `adoPost`/`adoGet` por stubs. Chamar as funções `populate*Filter()` antes de
   `applyFilters()`, ou os filtros ficam "vazios" e escondem tudo.
4. **Larguras:** testar a barra de filtros e as tabelas em ~1100 e ~1500 px.
5. **Tabela alterada?** Conferir **cabeçalho contra célula** (mesmo número de colunas) — vários
   bugs foram colunas desalinhadas.
6. **Quando um número parecer errado, olhar a tela do ADO antes de testar endpoints.**
7. **Dizer o que não foi testado** (em geral: os dados reais do ADO).

### Helpers de console

| Comando | Para que |
|---|---|
| `_dumpFields(id)` / `_dumpFields(id,'texto')` | campos preenchidos de um work item — só no SIT2 |
| `_blockReasonDiag()` | por que cada motivo de bloqueio some do donut |
| `_explainTarget()` / `_cumTarget` | decomposição do alvo cumulativo |
| `_listPlans()` · `_netCheck()` · `_reconcile` · `_rawSample` | planos, rede×token, total de test points, um ponto cru |

Ao carregar, o console mostra: reconciliação de test points, suites por plano
(`📋 Plan <id> "…": N suite(s)`), **reference name de cada campo descoberto**, aplicações (`📱`),
business groups, E2E (`🔗`), cenários sem `PlannedWeek` (`⚠️`), fontes de nome de tester,
defeitos excluídos por tag e avisos.

### Antes de mexer no código

- `adoGet` / `adoPost` / `adoGetFull`, **nunca** `fetch` direto.
- Campo customizado novo? `resolveField`/`probeField`, **nunca** um nome fixo sem checar.
- Dados de todos os planos? Percorra `PLAN_IDS`, **não** `PLAN_ID`.
- Valor para atributo HTML? `jsArg` **uma vez só**. Texto do ADO? `plainText`.
- **Aplicação?** Campo `Applications` (`tc.apps` / `b.apps`) — **não** pasta `App - …`, não `sc.appName`.
- **Semana?** `scWeekBucket(sc)` — **não** `w.id`/`w.name` de `weeksData`.
- Função nova? Confira se o nome já existe — **`node --check` não pega função sobrescrita**.
- Moveu uma seção de lugar? Mova também o slide correspondente no export PowerPoint.

---

## 15. Histórico das versões

### SIT2

| Versão | O que entrou |
|---|---|
| `_02` | base descrita no documento de 9/nov |
| `_06` | escopo vira **checkboxes** (Valid + Deferred / N/A / SIT2+) |
| `_07` | **Carry Over** como caixa; descoberta automática de business groups (HR) |
| `_08` | lista de Block Reason ampliada; Pending App/Report e Reopened como bloqueio; total distinto no donut |
| `_10` | **Valid scope** pode ser desmarcado |
| `_11` | cores do gráfico de produtividade alinhadas aos selos |
| `_12` | com Valid desmarcado, as caixas viram **união** ("só +SIT2+" = 32, não 1) |
| `_13` | curva S no topo; Consolidated by Business Group antes de by Week |
| `_14` | **Forecast Capacity vs Deadline**; barra "not started" corrigida; filtro **E2E M. Scenario**; barra de filtros sem sobreposição |
| `_15` | filtro **App** e Forecast pela pasta `App - …` |
| `_16` | layout dos cards de aplicação com nome longo |
| `_17` | **Block Reason pelo campo Blocker Reason**; "N of M TC due" na barra; Execution Date nos modais |
| `_18` | painel **Baseline SIT2** |
| `_19` | defeitos por aplicação (Open e Closed), herdando dos test cases |
| `_20` | Execution Date em branco para pendentes; Assigned To e E2E nos modais |
| `_21` | **plano 41720 (SIT 2 PLUS)** em `PLAN_IDS`, desmarcado no filtro; aplicação pelo campo `Apps` × `APP_PLAN`; regra de bloqueio do Forecast (Blocked/Failed + defeito, "todos" para bloquear); paginação do bulk de pontos; nota "Outside the selected scope" removida |
| `_22` | **Executed By** nos modais Executed TCs (ao lado de Assigned To); Baseline **sem o plano 41720** |
| `_23` | filtro **Weeks** lista as **semanas** (não mais os business groups) |
| `_24` | colunas **Defect(s) Associated** e **Bug Status** no modal por business group / Cumulative |
| `_25` | **aplicação = picklist `Custom.Applications`** (test case e defeito); cenários fatiados por aplicação; defeitos abertos por aplicação em tabela; `FC_FEW_LEFT`; 3 apps acrescentados ao `APP_PLAN` |
| `_26` | **Assigned to (Bug)** e **Assigned Organization for Defect Fix** nos mesmos modais |

### Bug Tracking

`_01` primeira versão · `_02` área por tabela de responsáveis · `_03` TCs impactados (fallback suite
a suite) · `_04` Exclude Ready for Retest · `_05` edição no ADO · `_06` regra do ABAP · `_07`
Target resolution.

---

## 16. Bugs corrigidos — registro para não repetir

| Sintoma | Causa | Correção |
|---|---|---|
| **Curva S ≠ Consolidated View** (34×53 TCs) | cenário sem `PlannedWeek` descartado | balde **TBD** |
| **Modal por grupo vazio** | **escape duplo** de `jsArg` | passar o valor cru |
| **Bulk de pontos zerava 3 planos** | usava só `PLAN_ID` | percorrer `PLAN_IDS` |
| **Bulk cortava em ~2000 pontos** (SIT 2 PLUS) | não seguia o token de continuação | paginar (`_21`) |
| **371 test cases faltando** | filtro descartava suites antes de contar | consultar todas |
| **`Unexpected token '<'`** | 203 + HTML é 2xx | guarda `adoCheck()` |
| **"Failed to fetch"** | token recusado, não rede | mensagem com as duas causas |
| **Hora e dias errados fora do Brasil** | `tzNow` somava `getTimezoneOffset()` | remover |
| **HR não aparecia no consolidado** | `SIT2_BG_LIST` fechado descartava o grupo | descoberta dinâmica |
| **"Only +SIT2+" mostrava 1 de 32** | exclusões sobrepostas exigiam todas liberadas | união com Valid desmarcado |
| **Barra dizia "not started" com cenários executados** | alvo 0 % tratado como "nada começou" | só "not started" se nada executado |
| **Pending App/Report não aparecia no Block Reason** | era também um *estado* | `BLOCK_ACTIVE_STATES` |
| **Filtro App "sujo"** | campo `Apps` era texto livre | `Custom.Applications` (picklist) |
| **Filtro Weeks listava business groups** | lia a lista interna, que no SIT2 é de grupos | opções vindas de `scWeekBucket` (`_23`) |
| **Rótulo do filtro sobrepondo o botão** | filtros encolhiam abaixo do mínimo | blocos rótulo+filtro que quebram de linha |
| **Texto do card de app sobrepondo o número** | o card repetia o nome inteiro | nome só na coluna da esquerda |
| **"Test execution status could not be read"** (Bug Tracking) | bulk 404 tratado como falha | fallback silencioso |
| **Legenda do gráfico com cor diferente do selo** | paleta própria do gráfico | `orgBase()` única |
| **Total de cenários menor após adicionar plano** | cenário **movido** para o plano novo e plano novo desmarcado | conferir o menu do filtro Plan |
| **PAT exposto** | token embutido | formulário + `sessionStorage` |
| **PPTX não exportava** | PptxGenJS no cdnjs | jsDelivr + 3 hosts |

(Os bugs mais antigos — tester vazio, evidência zerada, Linked defects vazio, alvo cumulativo
inflado, rótulos de eixo cruzados — estão no documento de 9/nov em `OLD_Versions/`.)

---

## 17. O que ainda não foi feito / pontos em aberto

- **Edição no ADO (Bug Tracking)** nunca testada contra o ADO real.
- **Bug Tracking sem o plano 41720:** o cálculo de "TCs impacted" ainda lê só os 4 planos antigos.
  Defeito ligado só a test cases do SIT 2 PLUS não conta impacto lá. Decidir se entra.
- **Bug Tracking e o campo `Applications`:** o dashboard de bugs ainda agrupa por Work Stream /
  área, não por aplicação.
- **Colunas de defeito no modal da aba Applications** (existem só no modal Consolidated).
- **Forecast:** limites das alavancas (×1,2 / ×1,4), mínimo de 3 execuções, "apertado = 2 dias
  úteis" e `FC_FEW_LEFT = 5` são **premissas** a validar. As datas dos 3 apps acrescentados na
  `_25` são **provisórias**. `APP_PLAN` tem um único Planned End (18/dez).
- **Baseline:** não mostra "Origem"/"ADO status"; faltam os totais esperados de cada planilha.
- **Mapeamento** `S4>SAP>R2R/FSCM` → Finance (Bug Tracking) foi suposição; ABAP só por Assigned To.
- **Defeito na aba Applications:** o app do defeito vem do campo dele; defeito sem o campo vira
  "(not set)" — pode ser muito se o preenchimento não for obrigatório.
- **Burndown com histórico real** — exigiria snapshots diários. **Readiness report** (8º exit
  criterion).
- **Confirmações manuais fora do navegador.** Evidência, S2, Go/No-Go e comentários dos Key
  Highlights vivem em `localStorage`: só quem marcou enxerga. O caminho limpo é um campo no ADO.
- **Separar o export PowerPoint em dois decks** — o deck só cresce.
- **Alerta** para cenário com test cases em mais de um business group.

---

## 18. Como retomar

1. Diga que o projeto é o **VBM SIT Dashboard** e anexe este documento.
2. Anexe o HTML corrente (a versão numerada mais alta da pasta) — o do dashboard que será mexido.
3. Tenha um **PAT válido** à mão (Work Items Read & write só se for testar a edição do Bug Tracking).
4. Combine o idioma (português) e a regra de **versão nova numerada**.
