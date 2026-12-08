# Contexto do Projeto — VBM SIT Dashboard

> Documento de handoff. Serve tanto para retomar o trabalho numa nova conversa com o Claude
> quanto para passar o projeto a outra pessoa.
> Projeto: **VBM IT Foundation Project — SAP S4 Wave 1**
> Entregável atual: **`vbm-sit-dashboard_SIT2_02.html`** (arquivo único, standalone)
> Atualizado em **9 de novembro de 2026**

---

## 1. O que é este projeto

Dashboard HTML de página única que lê dados **ao vivo** do Azure DevOps e reporta o andamento
do SIT do projeto VBM (Vale), com Accenture, IBM CoE e SNP.

Substituiu um PowerPoint montado à mão todo dia — e hoje gera esse PowerPoint sozinho.

**Como funciona:** HTML puro, sem servidor e sem build. Chama a API REST do ADO direto do
navegador. Abre-se o arquivo e informa-se um token. Não há dependência instalada; as únicas
bibliotecas externas (PptxGenJS e html2canvas) são baixadas de CDN só na hora de exportar.

### Qual arquivo é qual

| Arquivo | O que é |
|---|---|
| **`vbm-sit-dashboard_SIT2_02.html`** | **O dashboard ativo — SIT Cycle 2.** É este que se usa e se edita |
| `vbm-sit-dashboard_147.html` | **SIT Cycle 1, versão corrente.** Só recebe correções pontuais; é a referência histórica |
| `vbm-sit-dashboard_146.html` | SIT1 anterior à filtragem de defeitos por iteration path |
| `vbm-sit-dashboard_COUPA_03.html` | Recorte do Coupa, derivado do SIT1 |
| `OLD_Versions/` | Versões anteriores |

> **Regra de versionamento:** ao alterar um dashboard, **grava-se uma versão nova numerada**
> (`_146` → `_147`), não se edita a anterior no lugar. Permite voltar atrás sem git — a pasta
> não é um repositório.

---

## 2. Autenticação

O PAT **não está no arquivo**.

> **Não tente "esconder" o token no arquivo.** Criptografar ou ofuscar não resolve: para o
> navegador desfazer, a chave viaja junto. É segurança de fachada.

Ao abrir, um formulário pede o PAT, validado contra o ADO antes de qualquer carga. Token
inválido nunca é gravado; o válido vai para `sessionStorage` (ou `localStorage` com
"Keep me signed in"). O botão **Sign out** limpa.

**Escopos:** Test Management (read) e Work Items (read).

| Item | Valor |
|---|---|
| Organização | `VBM-IT-ADO` |
| Projeto | `SAP S4 - Wave 1` |
| Test Plans (SIT2) | `PLAN_IDS = [31212, 31210, 29753, 31408]` |

O `31408` é o plano **IBM R&A**. Ele chegou a sair do escopo e voltou — é uma fonte de dados
como as outras, sem tratamento especial.

> **`PLAN_ID` é só `PLAN_IDS[0]`**, usado na checagem de login e nas mensagens. Qualquer busca
> de dados tem de percorrer `PLAN_IDS` inteiro. Isso já quebrou uma vez: `fetchAllPointsBulk`
> usava só `PLAN_ID` e zerava três planos em silêncio.

### "Failed to fetch" tem duas causas

O navegador não as distingue, e confundi-las custou meio dia:

- **Token recusado.** O ADO responde com um redirecionamento ao host de login, que não tem
  CORS; o navegador bloqueia e reporta erro de rede em vez do 401.
- **Rede.** VPN desligada, proxy, firewall.

O teste que separa: abrir `https://dev.azure.com/VBM-IT-ADO` numa aba. Carregou? É o token.
Não carregou? É a rede. Há também `_netCheck()` no console.

### A armadilha do HTTP 203

O ADO responde **203 com uma página HTML de login** quando não aceita o token. 203 é 2xx,
então `response.ok` é `true`. A guarda `adoCheck()` cobre isso, e `adoGet` / `adoPost` /
`adoGetFull` passam por ela.

> **Ao adicionar uma chamada à API, use os helpers.** Um `fetch` direto reintroduz o bug.

---

## 3. Descoberta de campos customizados — não adivinhe

Cinco campos têm reference name desconhecido. `resolveField(candidates, regex, ids, label, valueRe)`
tenta quatro coisas:

1. Nomes candidatos via `probeField` — um campo inexistente devolve **400 e zera o lote inteiro**
2. **Verifica se o campo tem valores** — um nome pode existir e estar vazio em tudo
3. Lê até 12 work items e procura por regex no nome
4. Procura pelo **valor** conhecido (ex.: `V360`)

| Campo | Constante | Onde |
|---|---|---|
| SIT Scope | `SIT_SCOPE_CANDIDATES` | Test Case |
| Responsible Org | `ORG_FIELD_CANDIDATES` | Test Case e Bug |
| APP / Integration | `APP_FIELD_CANDIDATES` | Test Case (`Custom.Apps`) |
| Business Group | `BIZ_GROUP_CANDIDATES` | Test Case |
| Root Cause | `ROOT_CAUSE_CANDIDATES` | Bug |

> **Organização:** o campo antigo era texto livre e virou drop-down "Assigned Organization for
> Defect Fix". O formulário tem **dois** campos de organização — o outro é "Created By
> Organization" — então a regra exige *organização* **e** *defeito*.

> **Lições das regex, todas pagas caro:** `Apps` no plural não casava com `app|application`.
> `Integração` não casava com `integration`. Quando falhar, use `_dumpFields()` em vez de
> ampliar a regra às cegas.

### Campos rich-text

Vários chegam como HTML: `<div>Bank Integration ; Control-M </div><br>`. O helper
**`plainText()`** limpa; aplicado a SIT Scope, Business Group, Root Cause e Apps.

**`splitApps()`** divide por `;` — um test case pode citar várias aplicações e aparece em todas.

> **`jsArg()` escapa para atributo HTML, não só para JavaScript.** Uma aspa dupla no dado
> fechava o `onclick` e o resto vazava como markup.
>
> **E escapar duas vezes é tão ruim quanto não escapar.** Vários helpers de card (`rc`, por
> exemplo) já chamam `jsArg` internamente — passar `jsArg(valor)` para eles produz
> `'Finance and Others'` **com as aspas dentro do dado**, e aí nenhum filtro casa. Foi assim
> que todo modal por business group voltava "No test cases match". **Passe o valor cru para
> quem já escapa.**

---

## 4. Como os dados estão no ADO

### SIT2 agrupa por Area Path, não por semana

Esta é a maior diferença estrutural em relação ao SIT1. No SIT1, `weeksData` era, como o nome
diz, uma lista de semanas. **No SIT2 `weeksData` é uma lista de business groups** — a estrutura
do array foi mantida para não reescrever metade do dashboard, mas a chave de agrupamento é
outra.

`extractAreaGroup(areaPath)` resolve o grupo olhando os segmentos do Area Path do mais
específico para o menos, procurando um nome conhecido de `SIT2_BG_LIST` ou `SIT2_APPS`; se não
achar, cai no último segmento não-trivial.

```
SIT2_BG_LIST = Commercial · Procurement and Logistics · HSE and ESG ·
               Operations and Asset Management · Finance and Others · IT · Energy
```

> Os nomes aparecem com prefixo numérico nas pastas do ADO (`2-Procurement & Logistics`).
> `stripBgPrefix()` tira o prefixo; `shortGroupLabel()` abrevia para os eixos dos gráficos.

### Aplicação = pasta `App - "Nome"`

A aba Applications não usa campo nenhum: a aplicação vem da **hierarquia de suites**.

```
Business Group
  └─ E2E Macro Scenario
       └─ App - "Nome do App"      ← APP_FOLDER_RE = /^\s*App\s*-\s*(.+?)\s*$/i
            ├─ Cenário 1
            └─ Cenário 2
```

`appFromHierarchy(id)` sobe até 12 níveis procurando uma pasta que case com a regex e devolve
o nome capturado. Nomes repetidos em planos diferentes **consolidam** num tile só.

> Cenário que **não** está sob uma pasta `App - ` simplesmente não aparece na aba Applications.
> Foi decisão explícita: a aba responde "o que está organizado por aplicação", não "tudo".

> **As abas Execution e Applications se sobrepõem de propósito.** A Execution é o consolidado —
> conta todos os cenários, inclusive os que a Applications também reporta. Houve uma tentativa
> de excluir um do outro para evitar dupla contagem, e ela foi **revertida a pedido**: somar as
> duas abas não faz sentido, cada uma responde uma pergunta diferente.

### A semana vem dos test cases

`Custom.PlannedWeek` existe na suite e no test case. **No SIT2 a semana não define o
agrupamento** (isso é o Area Path), mas ela voltou a definir **as curvas S**, com a mesma
lógica do SIT1.

`scPlannedWeek(sc)` decide a semana de um cenário por **maioria entre as semanas dos seus test
cases** — empate fica com a semana mais cedo (ordenação numérica). O console avisa quantos
cenários ficaram sem semana nenhuma.

### Nenhuma suite é descartada antes de buscar os pontos

Um filtro descartava suites por quatro condições e, com elas, os test points. **371 test cases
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

A evidência fica em **"Test result attachments"**, anexada à execução. Nesta organização a API
REST devolve `count: 0` para esses anexos, em todas as versões do endpoint, enquanto a
interface os mostra. Confirmado em vários cenários.

> **O critério de evidência é, por isso, confirmado à mão** — uma caixa, como o Go/No-Go. A
> contagem automática (anexos em work item e suite) fica ao lado como referência e não decide o
> gate. Se o ADO passar a expor os anexos de execução, o caminho automático continua no código.

---

## 5. Regras de negócio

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

### Deferred — a tag mudou no SIT2

```js
const DEFERRED_TAG = 'move to uat';   // no SIT1 era 'move to sit2'
```

Um test case com essa tag saiu do escopo do SIT2 e foi empurrado para o UAT. `isDeferred(tc)`
e `deferredCount(sc)` tiram esses casos das contagens ativas.

> **Cuidado ao buscar e substituir.** Existem *tags de motivo de bloqueio* que contêm o texto
> "move to SIT2" (`App Related - VBM Approval required to move to SIT2`). São outra taxonomia e
> **devem ficar como estão** — não são a regra de deferred.

### Escopo de contagem

`_tcScope` controla o que os números mostram, e todas as agregações respeitam:

| `_tcScope` | Conta |
|---|---|
| `active` (padrão) | total − N/A − deferred |
| `full` | tudo |
| `na` | só os N/A |
| `deferred` | só os deferred |

`actTC(sc)` e `actN(tot, na, deferred)` são os dois helpers que aplicam a regra.

### Executado, pass rate, execution rate

```
Executado  = Passed + Failed
Pass Rate  = Passed / (Passed + Failed)
Exec Rate  = (Passed + Failed) / total planejado
```

> Um cenário com 19 TCs aprovados e 1 bloqueado tem outcome Blocked e **não** conta como
> executado.

Consolidated e Detailed View fecham: `Passed + Failed + Blocked + Remaining + N/A = Total`,
com Remaining = Pending + Ongoing.

### Estado × evento — a distinção central

Quase tudo conta **estado atual**. Só três lugares contam **eventos datados**:

| Conta estado | Conta evento (usa `lastRunDate`) |
|---|---|
| Consolidated, Detailed, Scenarios Overview | Curvas S (executado) |
| Exit Criteria, Defect Register | Daily Progress, Tester Ranking |
| Defects Overview e Analytics | Aba **Period Report** |

**É por isso que o seletor de período existe só no Period Report.** Um pending não tem data de
execução; filtrar a Consolidated View por período faria as colunas Pending, Blocked e N/A
sumirem.

Na **curva S**, o planejado é agrupado pela semana comprometida (`scPlannedWeek`) e o executado
pela semana em que a execução **ocorreu** (`weekOfDate` sobre `lastRunDate`). Execução sem data
cai na semana planejada, para não desaparecer do gráfico.

### O balde TBD

Trabalho sem semana no calendário do SIT2 vai para um balde **TBD**, desenhado depois da
Week 5, com divisória tracejada e rótulo âmbar para ninguém ler como mais uma semana.

Cobre dois casos: `Custom.PlannedWeek` vazio, e semana fora do ciclo (`Week 9` num ciclo de 5).
`weekBucket(w)` é a **regra única** que decide o balde — a curva e o drill-down passam pela
mesma função, então um ponto nunca mostra um número que o modal não consegue listar.

> **Por que existe:** antes, cenário sem semana era simplesmente descartado do planejado. Com
> só a Accenture filtrada, a curva S dizia 34 test cases e 5 cenários enquanto a Consolidated
> View dizia 53 e 7 — sem nada na tela explicando a diferença.

- O TBD **soma nos totais** (TOTAL PLANNED), então a curva fecha com a Consolidated View
- O TBD **não tem meta**: `expectedPctForWeek('TBD')` é `null`, logo não move TARGET TO DATE.
  Trabalho sem data não pode estar atrasado
- O balde **some quando está vazio** — ciclo todo agendado fica idêntico ao de antes
- Clicar no ponto TBD abre tudo, porque é o último balde de uma curva cumulativa

### A cor da barra de progresso — `advBar`

A barra mostra três coisas ao mesmo tempo: o preenchimento é o **executado**, o marcador é o
**devido até agora**, e a cor é a **distância entre os dois**.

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
| semana futura, `esperado = 0` | neutro — nada devido ainda |

`ADV_WARN_RATIO = 0.90` é a fronteira laranja/vermelho. **É razão, não diferença de pontos:**
uma semana com 60% esperado vira vermelha abaixo de 54% real; uma com 20% esperado só vira
vermelha abaixo de 18%.

> A cor **só reforça**. O estado está escrito por extenso e por símbolo, e o déficit é
> hachurado — o painel continua legível em preto e branco e para quem não distingue cores.

### Meta de progresso dentro da semana

10 slots de 10%, dois por dia útil, às **13h e 18h BRT**. Sexta 18h = 100%; sábado e domingo
ficam em 100%, sem meta própria — o fim de semana é folga de recuperação.

```js
slots = dayIdx*2 + (h>=13 ? 1 : 0) + (h>=18 ? 1 : 0)
```

**A meta é propriedade da semana, não do dia de hoje.**

Cumulativa ponderada pelo volume de cada semana — média simples dá resultado errado. Três
semanas de 10, 10 e 20 TCs ficam em 50% com as duas primeiras prontas, não 67%.
`_explainTarget()` imprime a decomposição.

### Defeitos

```
Inválido  = Rejected ou Cancelled
Válido    = o resto
Aberto    = válido e não Closed/Done
Densidade = válidos / TC executados
```

Defeitos com tag `demo`, `test data` ou `sample` são **removidos na origem**, de todos os
números, com a quantidade declarada na tela.

**No SIT1 (a partir do `_147`) há um segundo corte, aplicado antes:** só entram defeitos cujo
`System.IterationPath` seja `SAP S4 - Wave 1\SIT Cycle 1` **ou algo abaixo dele**.

```js
const BUG_ITERATION='SAP S4 - Wave 1\\SIT Cycle 1';
```

> **Por que:** um defeito ligado a um test case do SIT1 mas registrado em outra iteração — vindo
> do UT, ou já movido para o Cycle 2 — estava sendo contado e inflava todos os números.

A comparação é **sem distinguir maiúsculas e tolerante a espaços**. Um `===` na string crua
está a um espaço perdido de esvaziar a aba Defects inteira. A quantidade cortada é declarada
na tela, e se *tudo* for cortado o console grita em `console.error` — um zero silencioso aqui
se parece com "ainda não há defeitos", que seria lido como boa notícia.

> **A mesma regra ainda não foi aplicada ao SIT2.** Se os defeitos do Cycle 2 tiverem o mesmo
> problema, é a constante `BUG_ITERATION` apontando para `SIT Cycle 2`.

No Period Report, abertura e fechamento são os eventos datados: abertos, fechados e **saldo**.

### Critérios de saída nas projeções

Completion Forecast e Trend to Close medem contra os critérios, não contra 100%:

```
meta de execução  = planejado x 95%
meta de aprovação = planejado x 95% x 85%
```

**Ambos arredondam por business group e somam.** Aplicar a porcentagem sobre o total dava
números diferentes nos dois painéis.

---

## 6. Calendário do SIT2

| Constante | Valor | Para que |
|---|---|---|
| `WEEK_TZ_OFFSET` | `-3` | BRT |
| `WEEK_ANCHOR` | `{week:1, monday:'2026-11-16'}` | **Week 1 = seg 16/nov/2026** |
| `WEEK_LENGTH` | `7` | semana de segunda a domingo |
| `WEEK_SLOT_DAYS` | `5` | só dias úteis carregam meta |
| `CYCLE_WEEKS` | `5` | semanas desenhadas |
| `TARGET_WEEK` | `5` | **fechamento comprometido** (14/dez) |
| `PROGRESS_DAYS` | `10` | janela dos gráficos diários, dias corridos |
| `ADV_WARN_RATIO` | `0.90` | fronteira laranja/vermelho |
| `EXIT_EXEC_PCT` / `EXIT_PASS_PCT` | `95` / `85` | critérios de saída |
| `LOAD_STEP_COUNTS` | `true` | contagem de passos (XML pesado) |

```
Week 1  Nov 16-22      Week 4  Dec 7-13
Week 2  Nov 23-29      Week 5  Dec 14-20  <- fechamento
Week 3  Nov 30-Dec 6
```

> No SIT2 `CYCLE_WEEKS` e `TARGET_WEEK` coincidem em 5, então `CYCLE_TARGET()` e
> `TREND_TARGET()` apontam para a mesma data. **No SIT1 elas divergiam de propósito** e davam
> respostas diferentes na mesma reunião. Se alguém esticar o ciclo, a divergência volta.

### A armadilha do fuso

`tzNow()` **não pode somar `getTimezoneOffset()`** — o timestamp já é absoluto. Invisível num
navegador em UTC; de Montreal deslocava quatro horas, afetando metas, janelas de dias e o "hoje".

### Prazo vencido

Passada a `TREND_TARGET`, o Trend to Close entra em modo próprio: "CLOSE DATE PASSED", dias
**decorridos**, previsão no ritmo atual. Antes dividia por zero dias e pedia o backlog inteiro
por dia, para sempre.

---

## 7. Estrutura

### Filtros globais

`Plan | SIT Scope | Resp.Org | Bus.Grp | App | Weeks` — todos multi-seleção, com Select all /
Clear e contagem por opção.

- **Valores novos entram marcados**; desmarcações sobrevivem ao refresh
- **SIT Scope** tem 4 valores **mutuamente exclusivos**; as contagens fecham com o total
- **Plan** filtra no nível do **cenário**; os demais no **test case**
- **Weeks** controla o cumulativo da Consolidated View, **não** o Scenarios Overview
- `activeOrg` sobrevive como resumo de uma seleção só, para os títulos

> Um cenário ou test case em dois grupos (ou duas apps) conta nos dois. **A soma das seleções
> pode passar do total** — foi assim que descobrimos um cenário em dois business groups.

**Como os dados circulam:** `allWeeksData` é a cópia mestre; `buildFilteredData()` produz
`weeksData` aplicando os filtros; `scopeAllWeeks` é a versão filtrada por organização que
**ignora o filtro de semana**, usada onde o cumulativo precisa do ciclo inteiro.

### Abas

| Aba | Seções |
|---|---|
| **Leadership Review** | Productivity by Resp.Org · Daily Progress · Trend to Close · Completion Forecast · Participation & Capacity · First-Pass Rate · Key Issues & Blockers · Areas Not Advancing · TC by Business Group and Resp.Org · Test Cases by Tester · Tester Ranking |
| **Execution** | Cumulative S-Curve · Scenarios Overview · Consolidated View · Execution Charts · Detailed View — Scenarios by Business Group |
| **Applications** | as **mesmas 5 seções**, recortadas por aplicação |
| **Defects** | Overview · Analytics (6 KPIs + 7 donuts, Open/Closed) · By Week & Aging · **Defect Register** |
| **Exit Criteria** | Exit Gate Readiness · Criteria (7 gates) |
| **Insights** | What the Numbers Say · Findings |
| **Key Highlights** | Por business group, com comentário editável |
| **Period Report** | Period · Execution (resumo, dia, breakdown) · Defects (resumo, dia, breakdown) |

Abre por padrão na **Execution**.

### A aba Applications

Espelha a Execution inteira. `renderSCurves(cfg)` é **parametrizada** (ids dos títulos, ids das
views, lista de cenários, funções de drill) e serve às duas abas; os drills compartilham o
núcleo `_drillScAll` / `_drillScExec` / `_drillTcAll` / `_drillTcExec`.

Helpers próprios: `appScenarios()`, `appGroups()`, `appScenariosOf(app)`, `_appAgg()`,
`renderAppConsolidated`, `renderAppDetailed`, `appBarChartSVG`, `setAppFilter`.

### Gráficos de barra — rótulos do eixo X

Nomes de business group e de aplicação são longos e se sobrepunham. Três correções:

1. `shortGroupLabel()` abrevia pelo mapa `GROUP_SHORT` (`Operations and Asset Management` →
   `Ops. & Asset Mgmt`), com fallback genérico que corta em 18 caracteres. As chaves são
   normalizadas, então pega tanto `&` quanto `and`.
2. Rótulo longo **rotaciona −40°** com `text-anchor="end"`, e o canvas cresce de 250 para 320px
   de altura para caber o texto inclinado sem encolher as barras.
3. O `% exec.` abaixo do nome também é −40°. **Antes era +40° e os dois se cruzavam num X.**

O **nome completo continua no `<title>`** (tooltip) e no título do drill-down.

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

### Defect Register

Uma linha por responsável e estado: defeitos, estado, **test cases distintos impactados** e
idade média. Só defeitos **abertos** — é uma fila de trabalho. Clicando, abre os defeitos
daquele grupo com título, severidade, org e idade.

> Test cases contados **distintos**: dois defeitos no mesmo TC o travam uma vez. Por isso o
> total do cabeçalho é menor que a soma das linhas.

### Key Highlights

Os cards da Consolidated View cortados por business group, com barra de progresso e defeitos
abertos. **O comentário por grupo é escrito à mão**, em `localStorage` (`vbm-sit-highlights`),
com **Export** e **Import** (JSON, que mescla em vez de substituir).

### Period Report

Seletor com atalhos e intervalo livre; os filtros globais valem.

> **Limite declarado na tela:** o ADO guarda só a **última** execução de cada test point. A aba
> responde "test cases cuja última execução caiu no período". Um caso rodado em novembro e
> refeito em dezembro conta como dezembro.

### Drilldowns

Todo card, barra, fatia e ponto abre um modal com lista detalhada e **Export XLSX**, colunas
ordenáveis. Um `MutationObserver` em `#modal-body` cobre todos.

O relatório de **Blocked** ganha três colunas extras: Blocked since, Days blocked e Linked defects.

### Export PowerPoint

Slides no template Vale, na ordem das abas, incluindo as 5 seções da aba Applications.
Bibliotecas de **três hosts em sequência** — PptxGenJS **não está no cdnjs**.
**`trimCanvas()`** recorta a margem branca de cada captura.

---

## 8. O que mudou do SIT1 para o SIT2

Resumo para quem conhece o dashboard antigo:

| Tema | SIT1 (`_146`) | SIT2 (`_SIT2_02`) |
|---|---|---|
| Test plans | `[1375, 24240]` | `[31212, 31210, 29753, 31408]` |
| Chave de `weeksData` | semana | **business group** (via Area Path) |
| Ciclo | 8 semanas, fecha na 6 | 5 semanas, fecha na 5 |
| Início | 14/set/2026 | **16/nov/2026** |
| Tag de deferred | `move to sit2` | **`move to uat`** |
| Abas | 7 | **8** — entrou **Applications** |
| Curvas S | por semana | **igual** (restaurado após um desvio) |
| Rótulos dos gráficos | horizontais | abreviados e rotacionados −40° |

---

## 9. Armadilhas da API do ADO

| Situação | O que fazer |
|---|---|
| `$expand` com `fields` | duas chamadas separadas |
| Campo inexistente | 400 e **zera o lote todo** — use `resolveField` |
| WIQL não vê Test Suites | use a API de Test Plans |
| Paginação | `continuationToken` pode vir **no header** |
| `/test/Plans/{id}/suites` | 404 — use `/testplan/...` |
| Bulk de test points | tente os dois endpoints, por plano, e caia para suite a suite |
| Anexos de execução | API devolve vazio nesta organização |
| `Microsoft.VSTS.TCM.Steps` | XML de vários KB por TC — passada separada |

> **Bulk de test points:** `fetchAllPointsBulk()` percorre **cada plano** e tenta duas URLs por
> plano, parando na primeira que devolver algo. Os cenários que o bulk não cobriu são buscados
> individualmente. `processPoints` **acumula** em `sc.counts` sem zerar, então cada cenário tem
> de ser processado **exatamente uma vez** — processar duas dobra os números.

---

## 10. Bugs corrigidos — registro para não repetir

| Sintoma | Causa | Correção |
|---|---|---|
| **Curva S não batia com a Consolidated View** (34×53 TCs, 5×7 cenários) | cenário sem `Custom.PlannedWeek` era descartado do planejado | balde **TBD** no fim do eixo |
| **Modal por grupo vazio ("No test cases match")** | **escape duplo**: o helper do card já chamava `jsArg`, e o chamador passava `jsArg(bg)` | passar o valor cru |
| **Bulk de pontos zerava 3 planos** | usava só `PLAN_ID` | percorrer `PLAN_IDS` |
| **Rótulo e `% exec.` cruzados num X** | nome a −40° e percentual a +40° | ambos a −40° |
| **Gráfico de cenários com rótulo ilegível** | a correção de rotação só tinha sido aplicada ao gráfico de TCs | aplicar nos dois |
| **371 test cases faltando** | filtro descartava suites antes de contar | consultar todas |
| **4.691 TCs em "No Week"** | semana lida só da suite | ler também do test case |
| **`lastRunBy` vazio em tudo** | `lastResultDetails` fica em `results` | ler o caminho aninhado |
| **Tester sempre "(unassigned)"** | campo chama `tester`, GUID zerado | `System.AssignedTo` |
| **Filtros não afetavam a aba Defects** | atalho em `visibleBugs()` | listar todos os filtros |
| **`Unexpected token '<'`** | 203 + HTML é 2xx | guarda `adoCheck()` |
| **"Failed to fetch"** | token recusado, não rede | mensagem com as duas causas |
| **Hora e dias errados fora do Brasil** | `tzNow` somava `getTimezoneOffset()` | remover |
| **HTML vazando no filtro App** | campo rich-text + `jsArg` inseguro | `plainText()` + escape de atributo |
| **Curva S contava execução na semana planejada** | eixos agrupados igual | executado por `weekOfDate` |
| **Metas diferentes entre painéis** | um somava por grupo, outro pelo total | ambos por grupo |
| **Previsões divergiam por dias** | janelas de 5 e 10 dias | ambas `PROGRESS_DAYS` |
| **Trend pedia o backlog inteiro por dia** | divisão por zero após o prazo | modo "close date passed" |
| **Evidência de suite sempre zero** | gravada nos originais, lida das cópias | gravar nos dois |
| **Linked defects sempre vazio** | `tc.bugs` só existe no drilldown de cenário | mapa inverso `tcBugMap` |
| **Título sobrepondo colunas** | `white-space:nowrap` herdado | `table-layout:fixed` + quebra |
| **Gráficos diários minúsculos** | `width:auto` num SVG só com `viewBox` | largura inline |
| **Filtro de semana quebrava a Detailed View** | dois `toggleWeek` com o mesmo nome | renomear |
| **Alvo cumulativo inflado** | semanas sem data saíam do denominador | contar com zero devido |
| **`VS PLAN TO DATE` errado** | cobrava a semana inteira; comparava valor recortado | meta proporcional + total exibido |
| **SI e BC se sobrepunham** | `SI+BC` contava nos três | correspondência exata |
| **Campo Apps não encontrado** | regra aceitava `app`, não `apps` | plural + busca por valor |
| **Donuts desalinhados** | centrados num corpo que cresce com a legenda | ancorar no topo |
| **PPTX não exportava** | PptxGenJS no cdnjs | jsDelivr + 3 hosts |
| **PAT exposto** | token embutido | formulário + `sessionStorage` |

---

## 11. O que ainda não foi feito

- **Burndown com histórico real** — exigiria snapshots diários
- **Readiness report** (8º exit criterion)
- **Separar o export em dois decks** — com a aba Applications o deck ficou ainda maior
- **Confirmações manuais fora do navegador.** Evidência, S2, Go/No-Go e os comentários dos Key
  Highlights vivem em `localStorage`: só quem marcou enxerga. O caminho limpo é um campo no ADO
  que o dashboard leia como os outros
- **Alerta** para cenário com test cases em mais de um business group
- **Visual da onda** no PPTX nunca conferido com os olhos
- Normalização de maiúsculas no campo `Apps`, que é texto livre
- **Defects — Breakdown** ainda é um slide só, com quatro tabelas
- **Cenários fora de pasta `App - `** não são sinalizados em lugar nenhum — hoje só somem da
  aba Applications, em silêncio

---

## 12. Como retomar

1. Diga que o projeto é o **VBM SIT Dashboard** e anexe este documento
2. Anexe o `vbm-sit-dashboard_SIT2_02.html` atual (ou a versão numerada mais alta na pasta)
3. Tenha um PAT válido à mão

### Helpers de console

| Comando | Para que |
|---|---|
| `_dumpFields(id)` | todos os campos preenchidos de um work item |
| `_dumpFields(id,'texto')` | idem, filtrado — **o atalho para achar um campo** |
| `_listPlans()` | test plans do projeto, com ids |
| `_netCheck()` | separa token recusado de rede bloqueada |
| `_explainTarget()` | decomposição do alvo cumulativo |
| `_reconcile` | total de test points e por semana |
| `_rawSample` | um test point cru |
| `_cumTarget` | último alvo ponderado calculado |

### Ao carregar, o console mostra

Reconciliação de test points, suites por plano, reference name de cada campo descoberto,
organizações, **aplicações encontradas** (`📱`), business groups, **cenários sem
`Custom.PlannedWeek`** (`⚠️`, afeta a curva S), fontes de nome de tester, contagem de passos,
evidências, defeitos excluídos por tag e avisos.

### Antes de mexer no código

- Use `adoGet` / `adoPost` / `adoGetFull`, nunca `fetch` direto
- Campo customizado novo? `resolveField`, nunca um nome fixo
- Precisa dos dados de todos os planos? Percorra `PLAN_IDS`, **não** use `PLAN_ID`
- Valor que vai para atributo HTML? `jsArg` — **uma vez só**. Confira se o helper que o recebe
  já não escapa por dentro
- Texto vindo do ADO? `plainText`
- Função nova? Confira se o nome já existe. **`node --check` não pega função sobrescrita**
- Depois de qualquer mudança: extraia o `<script>`, rode `node --check`, e passe o HTML por um
  parser para conferir as tags
- Mudou um gráfico? **Abra no navegador e olhe.** Rótulos cruzados e barras sobrepostas não
  aparecem em nenhum teste de sintaxe
- Ao mexer numa tabela, **confira cabeçalho contra célula** — vários bugs foram colunas
  desalinhadas que a sintaxe não pega
- **Quando um número parecer errado, olhe a tela do ADO antes de testar endpoints.** A
  investigação da evidência levou catorze rodadas porque fiz o contrário
