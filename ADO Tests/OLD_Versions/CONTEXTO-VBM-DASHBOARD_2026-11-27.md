# Contexto do Projeto — VBM SIT Dashboard

> Documento de handoff. Serve para retomar o trabalho numa nova conversa com o Claude e para
> passar o projeto a outra pessoa. Cobre **dois dashboards** que vivem nesta pasta.
> Projeto: **VBM IT Foundation Project — SAP S4 Wave 1** (Vale, com Accenture, IBM CoE e SNP)
> Entregáveis atuais: **`vbm-sit-dashboard_SIT2_19.html`** e **`vbm-bug-tracking_07.html`**
> Atualizado em **27 de novembro de 2026**
> A versão anterior deste documento (9/nov, descrevia o `SIT2_02`) está em
> `OLD_Versions/CONTEXTO-VBM-DASHBOARD_2026-11-09.md`.

---

## 1. O que é este projeto

Dois dashboards HTML de **arquivo único**, que leem dados **ao vivo** do Azure DevOps (ADO).
Sem servidor e sem build: chamam a API REST do ADO direto do navegador. Abre-se o arquivo e
informa-se um token. As únicas bibliotecas externas (PptxGenJS, html2canvas, SheetJS) vêm de CDN.

| Dashboard | Para quê |
|---|---|
| **SIT2 Execution Dashboard** (`vbm-sit-dashboard_SIT2_NN.html`) | Acompanhar a execução do SIT Cycle 2: cenários, test cases, curvas S, defeitos, critérios de saída. Substituiu um PowerPoint montado à mão e **gera esse PowerPoint sozinho** |
| **Bug Tracking** (`vbm-bug-tracking_NN.html`) | Usado na **reunião diária de 30 min** para cobrar a resolução de defeitos dos pontos focais de cada área. Prioriza por severidade (S1/S2), test cases impactados, aging, responsável e organização. **Também escreve de volta no ADO** (ver seção 11) |

### Qual arquivo é qual

| Arquivo | O que é |
|---|---|
| **`vbm-sit-dashboard_SIT2_19.html`** | **Dashboard SIT2 ativo.** A versão numerada mais alta da pasta é sempre a corrente |
| `vbm-sit-dashboard_SIT2_01…18.html` | Histórico do SIT2. Cada número é um passo; ver seção 14 |
| **`vbm-bug-tracking_07.html`** | **Bug Tracking ativo** (`_01…_06` são o histórico) |
| `vbm-sit-dashboard_147.html` / `_146.html` | SIT Cycle 1 (referência histórica; só correções pontuais) |
| `vbm-sit-dashboard_COUPA_03.html` | Recorte do Coupa, derivado do SIT1 |
| `APP_Capacity_graph.xlsx` (em `Documents/`, fora desta pasta) | Planilha com as datas planejadas por aplicação; já está embutida no código como `APP_PLAN` (seção 9) |
| `OLD_Versions/` | Versões e documentos anteriores |

> **Regra de versionamento:** ao alterar um dashboard, **grava-se uma versão nova numerada**
> (`_18` → `_19`), copiada da anterior. Não se edita a anterior no lugar, **a menos que a pessoa
> peça explicitamente "atualizar a mesma versão"**. Permite voltar atrás sem git — a pasta não é
> um repositório. O `_09` é idêntico ao `_08` (cópia); a numeração pode ter saltos.

---

## 2. Como trabalhar neste projeto (convenções)

- **Idioma:** conversa e documentação em **português**; o texto da interface e os comentários
  do código estão em **inglês**.
- **Fluxo de uma mudança:** copiar a versão corrente para o próximo número → editar a cópia →
  validar (seção 13) → entregar o arquivo. Quem pediu abre o HTML e confere.
- **Edição do código:** o HTML é grande (600 KB). Mudanças pequenas com busca-e-troca de trecho
  único; mudanças maiores com um script Python que **falha se o trecho não for encontrado
  exatamente uma vez** (`assert s.count(a)==1`). Isso evita editar a ocorrência errada.
- **Pedido ambíguo?** Quando o pedido é de **proposta** ("antes de adicionar me mostre uma
  prévia"), apresentar o desenho e esperar o OK. Foi assim com o forecast e com o painel Baseline.
- **Premissas viram texto na entrega:** toda decisão tomada por suposição é dita ao final
  (ex.: "assumi que Pending App/Report conta como bloqueio ativo").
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
| Test Plans (SIT2) | `PLAN_IDS = [31212, 31210, 29753, 31408]` |

O `31408` é o plano **IBM R&A**: fonte de dados como as outras, sem tratamento especial.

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
`response.ok` é `true`. A guarda `adoCheck()` cobre isso, e `adoGet` / `adoPost` / `adoGetFull`
passam por ela.

> **Ao adicionar uma chamada à API, use os helpers.** Um `fetch` direto reintroduz o bug. (A
> única exceção é o `PATCH` do modo de edição do Bug Tracking, que passa por `adoCheck` também.)

---

## 4. Descoberta de campos customizados — não adivinhe

Vários campos têm reference name desconhecido. `resolveField(candidates, regex, ids, label, valueRe)`
tenta, em ordem:

1. Nomes candidatos via `probeField` — um campo inexistente devolve **400 e zera o lote inteiro**
2. **Verifica se o campo tem valores** — um nome pode existir e estar vazio em tudo
3. Lê até 12 work items e procura por regex no nome (**só aparecem campos preenchidos**)
4. Procura pelo **valor** conhecido (ex.: `V360`)

| Campo | Constante | Onde |
|---|---|---|
| SIT Scope | `SIT_SCOPE_CANDIDATES` | Test Case (e Suite como fallback) |
| Responsible Org | `ORG_FIELD_CANDIDATES` | Test Case e Bug (`Assigned Organization for Defect Fix`) |
| APP / Integration | `APP_FIELD_CANDIDATES` | Test Case (`Custom.Apps`) — **ver aviso abaixo** |
| Business Group | `BIZ_GROUP_CANDIDATES` | Test Case (e Suite) |
| **E2E Macro Scenario** | `E2E_FIELD_CANDIDATES` | Test Case; valor da Suite como fallback |
| Root Cause | `ROOT_CAUSE_CANDIDATES` | Bug |
| **Blocker Reason** | `BLOCKER_FIELD_CANDIDATES` | Bug — alimenta o donut de Block Reason |
| Assigned Work Stream | `WS_CANDIDATES` | Bug (só no Bug Tracking) |
| **Target Resolution Date** | `TARGET_CANDIDATES` | Bug (só no Bug Tracking) |

**Campo quase sempre vazio** (como o Blocker Reason): ler um work item só devolve campos com
valor, então a descoberta por nome em poucos itens falha. O Blocker Reason é procurado em até
60 defeitos, em lotes de 12, antes de desistir.

> **Aviso sobre o campo `Apps`:** é texto livre e as pessoas o preenchem fora do padrão ou com
> vários apps. **Por isso o filtro App da barra, os cards da aba Applications, o Forecast e os
> defeitos por aplicação usam a pasta `App - <nome>` da suite, não esse campo** (seção 5). O
> campo ainda alimenta a lista de test cases por app em algumas telas do Period Report.

> **Organização:** o campo antigo era texto livre e virou drop-down "Assigned Organization for
> Defect Fix". O formulário tem **dois** campos de organização — o outro é "Created By
> Organization" — então a regra exige *organização* **e** *defeito*.

> **Lições das regex, todas pagas caro:** `Apps` no plural não casava com `app|application`.
> `Integração` não casava com `integration`. Quando falhar, use `_dumpFields()` (SIT2) em vez de
> ampliar a regra às cegas. O console mostra, ao carregar, o campo escolhido para cada um
> (`🔎 …resolved to`).

### Campos rich-text

Vários chegam como HTML: `<div>Bank Integration ; Control-M </div><br>`. O helper
**`plainText()`** limpa; aplicado a SIT Scope, Business Group, Root Cause, Apps, E2E e Blocker
Reason. **`splitApps()`** divide por `;`.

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
mantida para não reescrever metade do dashboard, mas a chave de agrupamento é outra.

`SIT2_BG_LIST` é a **ordem de exibição**, não um portão:

```
Commercial · Procurement and Logistics · HSE and ESG · Operations and Asset Management ·
Finance and Others · IT · Energy
```

Um grupo que aparece em `Custom.Group` e não está na lista (o **HR** foi o caso) era **descartado
em silêncio**. Hoje `discoverExtraBgs()` os descobre nos dados e os lista depois dos conhecidos
(`BG_EXTRA` / `allBgNames()`), com aviso na tela. **Nenhum business group novo exige editar a lista.**

Os nomes têm prefixo numérico nas pastas do ADO (`2-Procurement & Logistics`).
`stripBgPrefix()` tira o prefixo (por isso a tela mostra "Comercial", não "1-Comercial");
`shortGroupLabel()` abrevia para os eixos dos gráficos.

### Aplicação = pasta `App - "Nome"` (a única definição de "aplicação" válida)

```
Business Group
  └─ E2E Macro Scenario
       └─ App - "Nome do App"      ← APP_FOLDER_RE aceita "App" ou "Apps", hífen ou travessão
            ├─ Cenário 1
            └─ Cenário 2
```

`appFromHierarchy(id)` sobe até 12 níveis e devolve o nome capturado em `sc.appName`. Nomes
repetidos em grupos diferentes **consolidam** num só. Cenário **fora** de pasta `App - ` não tem
app e some da aba Applications (decisão explícita: a aba responde "o que está organizado por
aplicação"). O console lista as pastas com "cara de app" que a regex não pega.

> **As abas Execution e Applications se sobrepõem de propósito.** A Execution é o consolidado e
> conta todos os cenários. Houve uma tentativa de excluir um do outro e ela foi **revertida a
> pedido**: somar as duas abas não faz sentido.

### E2E Macro Scenario = campo customizado, não pasta

Havia uma leitura pela pasta entre o Business Group e a pasta de App. **Foi substituída pelo
campo customizado do ADO** (`e2eFieldTC`, na seção 4), por pedido. O valor fica em `tc.e2e`.

### A semana vem dos test cases

`Custom.PlannedWeek` existe na suite e no test case. **No SIT2 a semana não define o
agrupamento**, mas define **as curvas S** e a visão "Consolidated — by Week". `scPlannedWeek(sc)`
decide a semana de um cenário por **maioria entre as semanas dos seus test cases** — empate fica
com a semana mais cedo.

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

O responsável vem de `System.AssignedTo` do work item.

### Evidência — não é legível pela API

A evidência fica em "Test result attachments"; nesta organização a API devolve `count: 0` para
eles, enquanto a interface os mostra. **O critério de evidência é confirmado à mão** — uma
caixa, como o Go/No-Go. A contagem automática fica ao lado só como referência.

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

Substituiu o antigo `_tcScope` (que **não existe mais**). É um menu de checkboxes na barra; o
estado fica em `SCOPE = {valid, carry, na, deferred, sit2plus}`.

| Caixa | Marca | Padrão |
|---|---|---|
| **Valid scope** | test cases que **não** são N/A, Deferred, SIT2+ nem Carry Over | marcada |
| **Carry Over** | tag `sit1_carryover` | marcada |
| **+ Deferred** | tag `move to uat` | desmarcada |
| **+ Not Applicable** | outcome `NotApplicable` | desmarcada |
| **+ SIT2+** | tag `sit2+` | desmarcada |

Todas podem ser desmarcadas. A regra tem **dois modos** (`tcInValidScope`):

- **Valid marcado:** as outras caixas *somam* à base. Um test case com várias exclusões
  (Carry Over **e** Deferred) só aparece se **todas** estiverem liberadas.
- **Valid desmarcado:** cada caixa marcada nomeia um grupo e o test case aparece se pertencer a
  **qualquer** grupo marcado. (Sem isso, "só +SIT2+" mostrava 1 dos 32 test cases do grupo,
  porque os demais eram também Carry Over/Deferred/N/A.)

O contador ao lado de cada opção é **bruto** (conta sobreposições), de propósito. Os totais, as
abas e o Exit Criteria acompanham a seleção. O **Exit Criteria sempre mede o escopo válido**:
exclui N/A, Deferred e SIT2+ mesmo que as caixas mostrem outra coisa.

`plannedTc(tc)` / `plannedSc(sc)` dizem o que conta como planejado (N/A só conta se a caixa N/A
estiver marcada). Cenário e test case em **dois** grupos contam nos dois.

> **Cuidado ao buscar e substituir.** Existem *motivos de bloqueio* que contêm o texto "move to
> SIT2" (`App Related - VBM Approval required to move to SIT2`). São outra taxonomia e **devem
> ficar como estão** — não são a regra de deferred.

### Executado, pass rate, execution rate

```
Executado  = Passed + Failed
Pass Rate  = Passed / (Passed + Failed)
Exec Rate  = (Passed + Failed) / total planejado
```

> Um cenário com 19 TCs aprovados e 1 bloqueado tem outcome Blocked e **não** conta como executado.

Consolidated e Detailed View fecham: `Passed + Failed + Blocked + Remaining + N/A = Total`, com
Remaining = Pending + Ongoing.

### Estado × evento — a distinção central

Quase tudo conta **estado atual**. Só três lugares contam **eventos datados** (usam
`lastRunDate`): as curvas S (executado), Daily Progress / Tester Ranking, e a aba Period Report.
**É por isso que o seletor de período existe só no Period Report**: um pending não tem data de
execução.

Na **curva S**, o planejado é agrupado pela semana comprometida (`scPlannedWeek`) e o executado
pela semana em que a execução **ocorreu** (`weekOfDate`).

### O balde TBD

Trabalho sem semana no calendário vai para um balde **TBD** depois da última semana, com
divisória tracejada e rótulo âmbar. `weekBucket(w)` é a **regra única** (curva e drill-down
passam por ela). O TBD **soma nos totais** mas **não tem meta** (`expectedPctForWeek('TBD')` é
`null`): trabalho sem data não pode estar atrasado. Some quando vazio.

### A barra de progresso — `advBar`

O preenchimento é o **executado**, o marcador é o **devido até agora**, a cor é a **distância**.

```
esperado = expectedPctForWeek(semana, agora)
real     = planejado ? executado / planejado * 100 : 0
delta    = real − esperado
```

| Condição | Leitura |
|---|---|
| `real >= esperado` | **verde** — em dia ou adiantado |
| `real >= esperado × 0.90` | **laranja** — ligeiramente atrás |
| `real < esperado × 0.90` | **vermelho** — atrás |
| `esperado = 0` **e nada executado** | neutro, "not started" |
| `esperado = 0` **e já há execução** | verde, "x pts ahead" (adiantado — **não** "not started") |

`ADV_WARN_RATIO = 0.90` é **razão, não diferença de pontos**. A cor só reforça: o estado está
por extenso e por símbolo, e o déficit é hachurado (legível em preto e branco).

Abaixo do `target X%` a barra mostra **"N of M TC due"** (`nf(planned*e/100) of nf(planned)`),
para o percentual poder ser conferido em test cases.

**Meta dentro da semana:** 10 slots de 10%, dois por dia útil, às **13h e 18h BRT**. Sexta 18h =
100%; sábado e domingo ficam em 100% (folga de recuperação). **A meta é propriedade da semana,
não do dia de hoje.** A cumulativa é **ponderada pelo volume** de cada semana (média simples
dá resultado errado). `_explainTarget()` imprime a decomposição.

### Defeitos

```
Inválido  = Rejected ou Cancelled
Válido    = o resto
Aberto    = válido e não Closed/Done
Densidade = válidos / TC executados
```

Defeitos com tag `demo`, `test data` ou `sample` são **removidos na origem** (`EXCLUDED_BUG_TAGS`),
com a quantidade declarada na tela. Os defeitos do SIT2 vêm de uma consulta por
`System.IterationPath = 'SAP S4 - Wave 1\SIT Cycle 2'` (já aplicado; no SIT1 o corte equivalente
usa `BUG_ITERATION` e é **tolerante a maiúsculas e espaços** — um `===` na string crua esvaziaria
a aba inteira, e um zero silencioso lê-se como "ainda não há defeitos").

### Block Reason — vem do campo **Blocker Reason**, não de tags

O donut **BY BLOCK REASON** (aba Defects) conta, por motivo, os **test cases distintos
pendentes** ligados a defeitos **ativos** com aquele motivo.

- **Fonte:** o campo customizado **Blocker Reason** do bug (`b.blockerReason`). **As tags não são
  mais lidas** para isso (eram até a v16).
- **Lista de motivos:** `BLOCK_REASON_TAGS` (nome mantido por histórico) fixa a **ordem** da
  legenda. Um valor do campo que **não** está na lista aparece mesmo assim, depois dos
  listados (`blockReasonList()`), para uma opção nova no ADO nunca sumir do gráfico.
- **Comparação:** sem diferenciar maiúsculas e com espaços colapsados; **pontuação diferente
  (travessão × hífen) continua sendo um motivo diferente** de propósito.
- **Estados "ativos"** (`BLOCK_ACTIVE_STATES`): New, Active, **Reopened**, In Analysis, Fix in
  Progress, Awaiting Information, **Pending App/Report** (também é um *estado* de bug) e
  Deferred. **Ready for Retest, Rejected, Closed e Cancelled não bloqueiam.**
- **Sobreposição:** um test case com defeitos em mais de um motivo conta em cada um; as fatias
  somam mais que os test cases bloqueados. O **centro do donut mostra os test cases distintos** e
  há uma nota no card dizendo isso.
- **Por que um motivo some do gráfico:** só aparece se contagem > 0, e a contagem é de **test
  cases pendentes**, não de defeitos. Cai por: valor não igual ao configurado; defeito em estado
  não ativo; defeito sem test case ligado; test cases já Passed/N/A; filtros da barra.
  **`_blockReasonDiag()`** no console diz em qual etapa cada motivo se perde.

### Critérios de saída nas projeções

```
meta de execução  = planejado x 95%
meta de aprovação = planejado x 95% x 85%
```

**Ambos arredondam por business group e somam.** Aplicar a porcentagem sobre o total dava
números diferentes nos dois painéis.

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
| `LOAD_STEP_COUNTS` | `true` | contagem de passos (XML pesado) |

```
Week 1  Nov 11-15 (curta)   Week 3  Nov 23-29    Week 5  Dec 7-13  <- fechamento
Week 2  Nov 16-22           Week 4  Nov 30-Dec 6
```

> Qualquer cálculo que assumia "sete dias a partir de uma segunda, cinco úteis" consulta agora
> `weekSpanDays()` e `weekSlotDays()`. Deixar a suposição antiga faria a Week 1 engolir 16–17/nov.

> **A armadilha do fuso:** `tzNow()` **não pode somar `getTimezoneOffset()`** — o timestamp já é
> absoluto. Invisível num navegador em UTC; de Montreal deslocava quatro horas.

> **Prazo vencido:** passada a data-alvo, o Trend to Close entra em modo próprio ("CLOSE DATE
> PASSED"). Antes dividia por zero dias e pedia o backlog inteiro por dia, para sempre.

---

## 8. Estrutura do dashboard SIT2

### Barra de filtros (global)

`Plan | SIT Scope | Resp.Org | E2E M. Scenario | Bus.Grp | App | Weeks | Valid / Invalid Scope`

Todos multi-seleção com Select all / Clear e contagem por opção.

| Filtro | Nível | Origem |
|---|---|---|
| Plan | **cenário** (derruba cenários inteiros) | plano do cenário |
| App | **cenário** | **pasta `App - …`** (`sc.appName`); sem pasta = "(not set)" |
| SIT Scope | test case | campo SIT Scope |
| Resp.Org | test case | campo de organização |
| **E2E M. Scenario** | test case | **campo customizado E2E Macro Scenario** (rótulo abreviado de propósito) |
| Bus.Grp | test case | Custom.Group / Area Path |
| Weeks | semana | controla o cumulativo da Consolidated View, **não** o Scenarios Overview |
| Valid / Invalid Scope | test case | modelo de escopo (seção 6) |

- **Valores novos entram marcados**; desmarcações sobrevivem ao refresh.
- **Layout:** cada rótulo + seu filtro formam um bloco (`.gfb-grp`). A barra fica numa linha
  enquanto couber e **quebra por blocos** (nunca rótulo separado do filtro). Já houve rótulo
  sobrepondo o botão vizinho porque os filtros encolhiam abaixo do próprio mínimo.
- Um cenário ou test case em dois grupos (ou dois apps) conta nos dois; **a soma das seleções
  pode passar do total**.

**Como os dados circulam:** `allWeeksData` é a cópia mestre; `buildFilteredData()` produz
`weeksData`; `scopeAllWeeks` é a versão que **ignora o filtro de semana** (cumulativo do ciclo
inteiro). O painel Baseline e o Forecast leem `allWeeksData`/`scopeAllWeeks` (seções 9 e 10).

### Abas

| Aba | Seções (na ordem da tela) |
|---|---|
| **Leadership Review** | **Baseline SIT2** · Productivity by Resp.Org · Daily Progress · Trend to Close · Completion Forecast · Participation & Capacity · First-Pass Rate · Key Issues & Blockers · Areas Not Advancing · TC by Business Group and Resp.Org · Test Cases by Tester · Tester Ranking |
| **Execution** | Cumulative S-Curve **(no topo)** · Scenarios Overview · Consolidated — by Business Group · Consolidated — by Week · Execution Charts · Detailed — by Week · Detailed — by Business Group |
| **Applications** | **Forecast — Capacity vs Deadline** · Scenarios Overview · Consolidated by Application · S-Curve · Execution Charts · Detailed View |
| **Defects** | Overview · Analytics (KPIs · **Block Reason** · Open: State/Severity/Org/Area/**Application** · Closed: Org/Area/Root Cause/**Application**) · By Week & Aging · Defect Register |
| **Exit Criteria Overview** | Exit Gate Readiness · Criteria (7 gates) |
| **Insights** | What the Numbers Say · Findings |
| **Key Highlights** | Por business group, com comentário editável |
| **Period Report** | Period · Execution · Defects |

Abre por padrão na **Execution**. A exportação para PowerPoint segue **a mesma ordem da tela**
(ao mover uma seção, mover também a lista `S('aba',[ids],…)` do export).

### Cores das organizações

`orgBase(org)` é a **fonte única**: o selo da tabela e as barras/legenda do gráfico "Test Cases
Executed per Day, by Responsible Org" usam a mesma cor. Accenture roxo · IBM azul · VBM
Functional verde escuro · **VBM Key User verde mais claro** (para distinguir numa barra
empilhada) · demais orgs cinza (tons diferentes no gráfico se houver várias).

### Tabelas de test cases nos modais

Os modais de test cases mostram **Execution Date** (dd/mm/aaaa hh:mm, horário de Brasília)
**antes** da coluna Tags (`execDateCell(tc)`).

### Cards da Consolidated View (Applications)

Os nomes de aplicação são longos. A coluna do nome é mais larga e **corta em 4 linhas** (nome
completo no tooltip); os cards **não repetem mais o nome** e são menores. Nada dentro de um card
pode ultrapassar a borda (checar com nome de 100+ caracteres).

### Gráficos de barra — rótulos do eixo X

`shortGroupLabel()` abrevia pelo mapa `GROUP_SHORT`; rótulo longo rotaciona **−40°** e o `% exec.`
abaixo também (antes eram +40° e −40° e se cruzavam num X). O nome completo fica no `<title>`.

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

### Defect Register, Key Highlights, Period Report, Drilldowns

- **Defect Register:** uma linha por responsável e estado, só defeitos **abertos**, com test
  cases **distintos** impactados (por isso o total do cabeçalho é menor que a soma das linhas).
- **Key Highlights:** cards por business group; **o comentário é escrito à mão**, em
  `localStorage` (`vbm-sit-highlights`), com Export/Import em JSON (Import mescla).
- **Period Report:** o ADO guarda só a **última** execução de cada test point; a aba responde
  "test cases cuja última execução caiu no período".
- **Drilldowns:** todo card, barra, fatia e ponto abre um modal com **Export XLSX** e colunas
  ordenáveis. O relatório de **Blocked** ganha Blocked since, Days blocked e Linked defects.

### Export PowerPoint

Slides no template Vale, na ordem das abas. Bibliotecas de **três hosts em sequência** — PptxGenJS
**não está no cdnjs**. `trimCanvas()` recorta a margem branca de cada captura.

---

## 9. Aba Applications — o Forecast "Capacity vs Deadline"

Gráfico de barras de intervalo, uma linha por aplicação, com três datas:

| Data | Origem |
|---|---|
| **Planned Start** | tabela `APP_PLAN` embutida (da planilha `APP_Capacity_graph.xlsx`) |
| **Capacity End** | **calculada ao vivo** a partir do ritmo real de execução |
| **Planned End** | tabela `APP_PLAN` (hoje 18/dez para todos) |

O objetivo é ver o desvio entre quando se consegue terminar **com a capacidade atual** e o prazo,
para decidir por mais gente, hora extra ou fim de semana.

**Regras (todas em `computeAppForecast`):**

- **Casamento por nome completo normalizado** (`fcKey`: minúsculas, sem acento, só letras e
  números) com o `sc.appName` (**pasta**, não o campo Apps). A planilha tinha 8 nomes com acento
  corrompido; foram **corrigidos no código**. Apps da tabela sem test cases, e apps com test
  cases fora da tabela, são **listados no rodapé do gráfico** — nunca somem em silêncio.
- **Capacity End** = início + `ceil(TCs pendentes ÷ ritmo)` dias úteis, **a mesma regra da
  planilha** (início + duração). Início = hoje, ou o Planned Start se ainda estiver à frente.
- **Dias úteis:** segunda a sexta, **sem 25/12 e 1/1** (`FC_HOLIDAYS`).
- **Ritmo:** o do próprio app nos últimos `PROGRESS_DAYS` dias, **a partir de 3 execuções**
  (`FC_MIN_OBS`); antes disso, o ritmo do plano (TCs do app ÷ duração planejada). Duração 0
  **e** sem ritmo = assume-se que termina até o Planned End; vira barra hachurada "No capacity
  measure" e fica recolhida no botão "Show N application(s)…".
- **Status:** `late` (Capacity End > Planned End) · `risk` (bloqueado) · `tight` (folga ≤
  `FC_TIGHT_DAYS` = 2 dias úteis) · `ok` · `done` · `empty` · `unmeasured`.
- **Bloqueado por defeito:** o app tem test case **ainda por executar** ligado a defeito em
  estado ativo (mesma regra do Block Reason). Mostra o selo "BLOCKED · N bugs · N TCs", contorno
  laranja pontilhado e vira "At risk" mesmo com a data boa.
- **Alavanca** (`FC_LEVERS`), pela razão capacidade necessária ÷ atual: até ×1,2 "Overtime /
  Saturday" · até ×1,4 "Saturday + Sunday" · acima, "More testers". (Sábado = +20 %; sáb+dom =
  +40 %.) **Os limites são sugestão do Claude, aprovada, não regra do cliente.**
- Respeita os filtros da barra, **exceto o de semana**. Clicar numa linha abre os detalhes e os
  defeitos que bloqueiam.

Para mudar uma data, editar `APP_PLAN`. Para dar um planned end diferente por app, é só
preencher a coluna correspondente (hoje todas iguais).

---

## 10. Painel Baseline SIT2 (Leadership Review)

Primeira seção da aba. Tabela de **test cases por TC Group, separados em SI e BC**.

- **Baseline** = ciclo inteiro no **escopo válido (Valid + Carry Over)**: tudo menos N/A,
  Deferred e SIT2+. **Ignora a barra de filtros e os checkboxes de escopo** — lista todos os
  business groups, e um filtro faria os números destoarem da referência.
- **TC Group** (cada test case conta **uma vez**, no primeiro que servir): **Carry Over** (tag)
  → **Apps** (cenário sob pasta `App - …`) → **BC SIT2** (o resto).
- **SI / BC** = valor do campo **SIT Scope** (Solution Integrity / Business Critical).
  `SI+BC` conta **nas duas** colunas; `TBD` ou vazio só entra no **Total**, então
  Total pode ser maior que SI + BC (uma nota abaixo da tabela diz quantos).
- **Duas visões** (seletor no topo): **uma linha por business group** (padrão) ou **grupos lado
  a lado** (formato do exemplo original, com rolagem horizontal).
- Colunas "Origem" e "ADO status" do exemplo da planilha **não** são mostradas (o dashboard
  não conhece as planilhas de origem).

---

## 11. Dashboard de Bug Tracking (`vbm-bug-tracking_07.html`)

Pensado para a reunião diária: cada **área** tem um ponto focal e o objetivo é cobrar posição
sobre os defeitos, priorizando S1/S2.

**Estrutura da tela:** filtros no topo (severidade, S1+S2, busca, incluir
closed/rejected/cancelled, **Exclude Ready for Retest**, Edit mode) → Work Stream por **área**
→ Severidade → Aging (mais velhos primeiro) → Assigned To → Assigned Organization → **Defect list**.

**Conceitos:**

- **Área** = agrupamento do *Assigned Work Stream* pela tabela `STREAM_MAP` (Work Stream →
  Agrupador Área → Responsáveis). Work Stream sem entrada é avisado no console (`Work Stream
  value(s) with no entry in STREAM_MAP`) e **fica sem dono**. `S4>SAP>R2R/FSCM` foi mapeado a
  Finance **por suposição**.
- **ABAP** ainda não existe como Work Stream no ADO: um defeito atribuído a um dos e-mails em
  `AREA_BY_ASSIGNEE` conta na área **ABAP**, mesmo com outro Work Stream. Na lista, um `↪` marca
  essas linhas. Quando o ABAP existir como Work Stream, basta apagar a entrada.
- **TCs impacted** = test cases ligados ao defeito, nos planos SIT2, que **não** estão
  Passed/N-A. Vem dos test points; o bulk (`/testplan/Plans/{id}/suites/TestPoint`) responde 404
  nesta organização, então cai para suite a suite. Só uma falha real nesse caminho gera aviso.
- **Limiares:** `AGING_ALERT = 14` e `AGING_WATCH = 7` (cor do aging), `STALE_DAYS = 3` ("sem
  atualização").
- **Target resolution** (v07): coluna na lista, em vermelho com os "dias de atraso" quando a data
  passou e o defeito segue aberto. Ordenável; vai no export. Data convertida para o dia de
  **Brasília** (campo só-data fica à meia-noite de lá = 03:00 UTC).
- **Filtros são "facetados"**: cada painel ignora o próprio filtro para continuar mostrando as
  outras opções.

**Modo de edição (escreve no ADO):** State, Organization e Assigned To podem ser editados na
lista. Cada mudança é **um PATCH** (`application/json-patch+json`) com `test` em `/rev`
(concorrência otimista: se alguém mexeu antes, a edição é recusada). Os valores permitidos vêm
do próprio ADO. **Requer token com Work Items (Read & write)**. ⚠️ **Só foi testado contra
respostas simuladas**, nunca contra o ADO real — fazer o primeiro teste num defeito sem
importância.

---

## 12. Armadilhas da API do ADO

| Situação | O que fazer |
|---|---|
| `$expand` com `fields` | duas chamadas separadas |
| Campo inexistente | 400 e **zera o lote todo** — use `resolveField` |
| WIQL não vê Test Suites | use a API de Test Plans |
| Paginação | `continuationToken` pode vir **no header** (`x-ms-continuationtoken`) |
| `/test/Plans/{id}/suites` | 404 — use `/testplan/...` |
| Bulk de test points | **404 nesta organização**; cai para suite a suite (e isso **não** é erro) |
| Anexos de execução | API devolve vazio nesta organização |
| `Microsoft.VSTS.TCM.Steps` | XML de vários KB por TC — passada separada |

> `processPoints` **acumula** em `sc.counts` sem zerar, então cada cenário tem de ser
> processado **exatamente uma vez** — processar duas dobra os números.

---

## 13. Validar uma mudança (checklist)

1. **Sintaxe:** extrair o maior `<script>` e rodar `node --check`. Contar `<div` × `</div>`.
2. **Abrir no navegador e olhar.** Rótulos cruzados, barras sobrepostas e texto vazando de card
   não aparecem em teste de sintaxe. Servir a pasta (`python -m http.server 8777`) e abrir
   `http://localhost:8777/<arquivo>`.
3. **Dados simulados:** sem token não há dados. Esconder o overlay de login
   (`#overlay { display:none }`) e injetar dados sintéticos nas variáveis globais
   (`allWeeksData`, `weeksData`, `bugsData`, `tcBugMap`…), chamar a função de render e **medir**
   (contagens, textos, `getBoundingClientRect` para sobreposição). Para descoberta de campo,
   substituir `adoPost`/`adoGet` por stubs.
4. **Larguras:** testar a barra de filtros e as tabelas em ~1100 e ~1500 px.
5. **Tabela alterada?** Conferir **cabeçalho contra célula** — vários bugs foram colunas
   desalinhadas.
6. **Quando um número parecer errado, olhar a tela do ADO antes de testar endpoints.**
7. **Dizer o que não foi testado** (em geral: os dados reais do ADO).

### Helpers de console

| Comando | Para que |
|---|---|
| `_dumpFields(id)` / `_dumpFields(id,'texto')` | campos preenchidos de um work item (**o atalho para achar um campo**) — só no SIT2 |
| `_blockReasonDiag()` | por que cada motivo de bloqueio some do donut |
| `_explainTarget()` / `_cumTarget` | decomposição do alvo cumulativo |
| `_listPlans()` · `_netCheck()` · `_reconcile` · `_rawSample` | planos, rede×token, total de test points, um ponto cru |

Ao carregar, o console mostra: reconciliação de test points, suites por plano, **reference name
de cada campo descoberto**, aplicações (`📱`), business groups, E2E macro scenarios (`🔗`),
cenários sem `Custom.PlannedWeek` (`⚠️`), fontes de nome de tester, evidências, defeitos
excluídos por tag e avisos.

### Antes de mexer no código

- `adoGet` / `adoPost` / `adoGetFull`, **nunca** `fetch` direto.
- Campo customizado novo? `resolveField`, **nunca** um nome fixo.
- Dados de todos os planos? Percorra `PLAN_IDS`, **não** `PLAN_ID`.
- Valor para atributo HTML? `jsArg` **uma vez só** (confira se o helper já escapa por dentro).
- Texto vindo do ADO? `plainText`.
- Aplicação? **Pasta `App - …`** (`sc.appName`), não o campo Apps.
- Função nova? Confira se o nome já existe — **`node --check` não pega função sobrescrita**.
- Moveu uma seção de lugar? Mova também o slide correspondente no export PowerPoint.

---

## 14. Histórico das versões do SIT2 (resumo)

| Versão | O que entrou |
|---|---|
| `_02` | base descrita no documento de 9/nov |
| `_06` | escopo vira **checkboxes** (Valid + Deferred / N/A / SIT2+) |
| `_07` | **Carry Over** como caixa (padrão marcada); descoberta automática de business groups (HR) |
| `_08` | lista de Block Reason ampliada; estados Pending App/Report e Reopened como bloqueio; nota e total distinto no donut |
| `_10` | **Valid scope** passa a poder ser desmarcado |
| `_11` | cores do gráfico de produtividade alinhadas aos selos da tabela |
| `_12` | com Valid desmarcado, as caixas viram **união** de grupos ("só +SIT2+" = 32, não 1) |
| `_13` | curva S no topo; Consolidated by Business Group antes de by Week |
| `_14` | **Forecast Capacity vs Deadline**; barra "not started" corrigida; filtro **E2E M. Scenario** (campo); barra de filtros sem sobreposição |
| `_15` | filtro **App** e Forecast passam a usar a **pasta** `App - …` |
| `_16` | layout dos cards de aplicação com nome longo |
| `_17` | **Block Reason vem do campo Blocker Reason**; "N of M TC due" na barra; Execution Date nos modais |
| `_18` | painel **Baseline SIT2** na Leadership Review |
| `_19` | **Defeitos por aplicação** (Open e Closed) na aba Defects |

Bug Tracking: `_01` primeira versão · `_02` área por tabela de responsáveis · `_03` TC impactados
(fallback suite a suite) · `_04` Exclude Ready for Retest · `_05` edição no ADO · `_06` regra do
ABAP · `_07` Target resolution.

---

## 15. Bugs corrigidos — registro para não repetir

| Sintoma | Causa | Correção |
|---|---|---|
| **Curva S ≠ Consolidated View** (34×53 TCs) | cenário sem `PlannedWeek` descartado | balde **TBD** |
| **Modal por grupo vazio** | **escape duplo** de `jsArg` | passar o valor cru |
| **Bulk de pontos zerava 3 planos** | usava só `PLAN_ID` | percorrer `PLAN_IDS` |
| **371 test cases faltando** | filtro descartava suites antes de contar | consultar todas |
| **`Unexpected token '<'`** | 203 + HTML é 2xx | guarda `adoCheck()` |
| **"Failed to fetch"** | token recusado, não rede | mensagem com as duas causas |
| **Hora e dias errados fora do Brasil** | `tzNow` somava `getTimezoneOffset()` | remover |
| **HTML vazando no filtro App** | campo rich-text + `jsArg` inseguro | `plainText()` + escape de atributo |
| **HR não aparecia no consolidado** | `SIT2_BG_LIST` fechado descartava o grupo | descoberta dinâmica (`_07`) |
| **"Only +SIT2+" mostrava 1 de 32** | exclusões sobrepostas exigiam todas liberadas | união com Valid desmarcado (`_12`) |
| **Barra dizia "not started" com cenários executados** | alvo 0 % tratado como "nada começou" | só "not started" se nada executado (`_14`) |
| **Pending App/Report não aparecia no Block Reason** | era também um *estado* e não estava nos ativos | `BLOCK_ACTIVE_STATES` (`_08`) |
| **Filtro App "sujo"** (nomes fora do padrão, vários apps) | campo `Apps` é texto livre | pasta `App - …` (`_15`) |
| **Rótulo do filtro sobrepondo o botão vizinho** | filtros encolhiam abaixo do mínimo | blocos rótulo+filtro que quebram de linha (`_14`) |
| **Texto do card de app sobrepondo o número** | o card repetia o nome inteiro | nome só na coluna da esquerda (`_16`) |
| **"Test execution status could not be read"** (Bug Tracking) | bulk de test points dá 404 e era tratado como falha | fallback silencioso; só falha real avisa (`bug_03`) |
| **Legenda do gráfico com cor diferente do selo** | paleta própria do gráfico | `orgBase()` única (`_11`) |
| **PAT exposto** | token embutido | formulário + `sessionStorage` |
| **PPTX não exportava** | PptxGenJS no cdnjs | jsDelivr + 3 hosts |

(Os bugs mais antigos — tester vazio, evidência zerada, Linked defects vazio, alvo cumulativo
inflado, rótulos de eixo cruzados, etc. — estão no documento de 9/nov em `OLD_Versions/`.)

---

## 16. O que ainda não foi feito / pontos em aberto

- **Edição no ADO (Bug Tracking)** nunca testada contra o ADO real.
- **Forecast:** limites das alavancas (×1,2 / ×1,4), mínimo de 3 execuções para confiar no ritmo
  e "apertado = 2 dias úteis" são **premissas** a validar; `APP_PLAN` tem um único Planned End.
- **Baseline:** não mostra "Origem"/"ADO status"; precisa dos totais esperados de cada planilha
  para calcular um "% carregado no ADO".
- **Mapeamento** `S4>SAP>R2R/FSCM` → Finance (Bug Tracking) foi suposição; ABAP só por
  Assigned To.
- **Burndown com histórico real** — exigiria snapshots diários.
- **Readiness report** (8º exit criterion).
- **Confirmações manuais fora do navegador.** Evidência, S2, Go/No-Go e comentários dos Key
  Highlights vivem em `localStorage`: só quem marcou enxerga. O caminho limpo é um campo no ADO.
- **Separar o export PowerPoint em dois decks** — o deck só cresce.
- **Alerta** para cenário com test cases em mais de um business group, e para cenários fora de
  pasta `App - ` (hoje somem da aba Applications sem sinalização).
- **Defeitos por aplicação:** um defeito ligado a test cases de dois apps conta nos dois; o
  centro do donut mostra o total distinto. Se isso confundir, trocar por barras ou por regra de
  "app principal".

---

## 17. Como retomar

1. Diga que o projeto é o **VBM SIT Dashboard** e anexe este documento.
2. Anexe o HTML corrente (a versão numerada mais alta da pasta) — o do dashboard que será mexido.
3. Tenha um **PAT válido** à mão (Work Items Read & write só se for testar a edição do Bug Tracking).
4. Combine o idioma (português) e a regra de **versão nova numerada**.
