# Fase 2 — IRPS 2027

- Criado o ramo `feature/irps-2027` a partir de `b7fdd3d`. GitHub Pages e Azure serviam os dois ficheiros da etiqueta `irt-2026-v1.0.1`, verificados byte a byte.
- Consultado o texto definitivo da Lei n.º 12/26 e conferido visualmente o Anexo II na página 10329 do Diário da República. O motor de 2026 permanece na sua revisão de referência.
- Motor separado concluído. Os sete testes de IRPS passaram com a referência Decimal independente, incluindo 12 960 combinações, os casos A e B, as fronteiras e a procura inversa. As regras e questões pendentes constam de [IRPS-2027.md](IRPS-2027.md).
- Concluídos os 15 grupos de testes, incluindo os oito de 2026, 28 800 combinações históricas e 12 960 novas. Chromium passou nos seis modos e nos seis contratos WebMCP, com ensaios a 1280, 390, 320 e 280 px.
- Validados por HTTP local o pacote Azure na raiz e o caminho GitHub Pages em `/simulador_irt/`, ambos com a suite Chromium completa. A pré-visualização privada usa a rota `/irps-2027/`.
- Revisão concluída. `payroll.js` e a fixture da factura de 2026 foram confirmados byte a byte contra `irt-2026-v1.0.1`. O procedimento de reversão consta de [IRPS-2027.md](IRPS-2027.md).
- Aprovada e integrada na `main` a revisão `7722820`, pelo commit de integração `f80b142`. Constituída a etiqueta anotada `v2.0.0` em `2b32ca7` após explicitar na interface o arredondamento, a dedução do INSS na base ordinária e os pontos em aberto na AGT. Os motores permanecem iguais aos aprovados.
- Regressão final local aprovada com 15 grupos de testes. As etiquetas `irt-2026-v1.0.0` e `irt-2026-v1.0.1` foram preservadas.
- Verificadas numa cópia descartável a reversão integral para a árvore `b7fdd3d` e a reposição selectiva dos ficheiros de aplicação, workflows e testes de `irt-2026-v1.0.1`. O procedimento está em [IRPS-2027.md](IRPS-2027.md).

# Progresso da auditoria — IRT e INSS 2026

- Publicação `v2.0.0` concluída. GitHub Pages e Azure servem os três ficheiros da etiqueta, verificados byte a byte. A CI da `main` e da etiqueta passou, assim como os 15 grupos de regressão locais. O Chromium confirmou directamente nos dois endereços os seis modos, os casos A e B, a factura anonimizada, os avisos fiscais e os seis contratos WebMCP a 1280, 390, 320 e 280 px. [CI](https://github.com/proftug4/simulador_irt/actions/runs/52589302655) · [GitHub Pages](https://github.com/proftug4/simulador_irt/actions/runs/52589299604) · [Azure](https://github.com/proftug4/simulador_irt/actions/runs/52589303009)

## Seguimento da retenção individual de serviços

- Conferida a factura-recibo da AGT fornecida para auditoria. O documento lista 32 085,56 Kz de bruto e 2 085,56 Kz retidos a 6,5%. A diferença é de 30 000,00 Kz.
- No ramo `correcao-retencao-servicos-2026`, a simulação individual passa a arredondar ao cêntimo mais próximo, com meio cêntimo por excesso. O inverso encontra o primeiro bruto em cêntimos que atinge o líquido. O exemplo confirma os cêntimos neste caso. O tratamento de empates e o apuramento no documento de liquidação continuam por confirmar com a AGT.
- O teste falhou na versão consolidada com retenção de 2 086,00 Kz e passou com a correcção. A [fixture de regressão](tests/fixtures/agt-service-withholding-2026.json) contém só moeda, taxa e montantes. A fundamentação legal e as diferenças entre factura-recibo, liquidação e entrega constam de [AUDITORIA.md](AUDITORIA.md).
- Passaram os oito grupos de testes Node/Python, incluindo 28 800 combinações salariais, e a suite Chromium a 1280, 390, 320 e 280 px. A factura anonimizada foi verificada nos dois sentidos e através da interface e do WebMCP.
- O ramo `correcao-retencao-servicos-2026` foi integrado na `main` pelo commit `78856d076e12ede75df1f49f123ec7f48c0bc8ef` e recebeu a etiqueta anotada `irt-2026-v1.0.1`. A etiqueta `irt-2026-v1.0.0` continua no commit `8e90db954c9e8a6f25235e37ecd3100a95db3d1b` e serve de referência para a versão anterior.

- A versão `irt-2026-v1.0.1` foi publicada nos dois endereços públicos. O HTML e o motor servidos coincidiram byte a byte com a etiqueta. A suite Chromium passou directamente em ambos os endereços, com a factura-recibo nos dois sentidos e a integração WebMCP. A CI da `main` e os dois workflows de publicação passaram. [Validação](https://github.com/proftug4/simulador_irt/actions/runs/52585291723) · [GitHub Pages](https://github.com/proftug4/simulador_irt/actions/runs/52585288338) · [Azure](https://github.com/proftug4/simulador_irt/actions/runs/52585291695)

## Concluído

- Base remota `main` identificada em `8e94c64e7ce993f0132249e71cfd8cd07c208d94`. Ramo `auditoria-irt-2026` integrado em `main` pelo commit `8e90db954c9e8a6f25235e37ecd3100a95db3d1b` e publicado com a etiqueta anotada `irt-2026-v1.0.0`.
- Confirmadas as regras do OGE, do Código do IRT e da protecção social obrigatória. Verificados o PDF oficial do Anexo I no Ministério das Finanças e o fac-símile INSS do Decreto Presidencial n.º 227/18. A matriz de incidência, a vigência, as regressões e as questões pendentes constam de [AUDITORIA.md](AUDITORIA.md).
- Separado o motor puro de 2026 do HTML. Corrigidos o arredondamento e a contabilidade dos valores intermédios, o cálculo inverso, os serviços e a integração WebMCP.
- Suite integral em Node 24 e Python 3.12 aprovada. Sete grupos de testes, incluindo 28 800 combinações salariais, verificação dos limites de todos os escalões, enumeração independente do cálculo inverso e do serviço e casos extremos e inválidos.
- Chromium 156 aprovado a 1280, 390, 320 e 280 px. Confirmados os três modos, WebMCP nativo em desktop e mobile, o registo legado e o funcionamento da interface sem a API.
- Validação em GitHub Actions aprovada tanto na `main` como na etiqueta. [CI da main](https://github.com/proftug4/simulador_irt/actions/runs/52583191606) · [CI da etiqueta](https://github.com/proftug4/simulador_irt/actions/runs/52583192684)
- GitHub Pages e Azure publicaram a versão consolidada. Os dois endereços serviram o HTML e o motor exactos da etiqueta, verificados byte a byte. O Chromium repetiu a suite completa nos dois endereços públicos. [GitHub Pages](https://proftug4.github.io/simulador_irt/) · [Azure](https://yellow-wave-0c7479d10.4.azurestaticapps.net/)

## Decisões e questões abertas

- O modelo salarial aplica o art. 121.º, n.º 2, do CGT ao IRT apurado e adopta o arredondamento do INSS ao cêntimo como convenção de simulação. A auditoria regista a questão dos 0,10 Kz da Lei n.º 11/99.
- A proposta devolve o menor salário base em Kwanzas inteiros que atinge o alvo. A interface indica quando o líquido o ultrapassa.
- Campos monetários até 1 000 000 000 Kz por entrada, com precisão de cêntimo. O valor exacto da matéria colectável é mantido para seleccionar o escalão.
- INSS e AGT. Continua por verificar a regra operacional de arredondamento contributivo e a agregação das retenções nas guias. Estão documentados os pressupostos de cêntimo para o INSS, de retenção individual ao cêntimo nos serviços e o tratamento das fracções na liquidação e entrega a confirmar.

## Publicação e reversão

- GitHub Pages publicou a partir de `main:/`. O Azure publicou o pacote estático com o HTML e o motor no recurso `yellow-wave-0c7479d10`. Os dois workflows concluíram com sucesso. [GitHub Pages](https://github.com/proftug4/simulador_irt/actions/runs/52583190238) · [Azure](https://github.com/proftug4/simulador_irt/actions/runs/52583191766)
- Antes da integração, o Azure apresentava a página inicial genérica e a execução anterior tinha falhado com os logs já arquivados. A nova execução e a verificação pública confirmaram o restabelecimento da publicação. O GitHub Pages ainda serviu a revisão anterior enquanto o novo workflow corria e passou depois a servir a consolidação. [Execução Azure anterior](https://github.com/proftug4/simulador_irt/actions/runs/35652303658)
- A referência anterior é `8e94c64e7ce993f0132249e71cfd8cd07c208d94`. Numa cópia descartável, `git revert --no-commit -m 1 8e90db9` sobre o commit de integração repôs exactamente a árvore anterior.
- Para reverter só a aplicação nos dois canais, criar um novo commit na `main` com `git restore --source=8e94c64 -- index.html`, mantendo os workflows actuais e o `payroll.js` no pacote Azure. O HTML anterior é autónomo. O restauro do ficheiro e a montagem do pacote foram ensaiados localmente. A produção ficou na versão consolidada. Após uma reversão real, comparar o HTML servido por ambos os endereços com o blob anterior `29b61442305023f588307856844e96670f8df04c`.

## Retoma

1. Ler [AUDITORIA.md](AUDITORIA.md) e rever os resultados de produção antes de qualquer nova alteração.
2. Executar `node --test tests/payroll.test.cjs`, com Python 3.12 disponível.
3. Para repetir o ensaio de publicação, executar `IRT_TEST_URL=<endereço> node tests/browser.cjs` com Playwright e Chromium 156 ou posterior. Verificar que tanto o HTML como `payroll.js` correspondem aos ficheiros da revisão publicada.

## Optimizador v0.3 — fase 1, critérios prévios

Partida em `64e129f`, exclusivamente no ramo `feature/optimizador-remuneratorio-v03`.

1. Cada motor executa isoladamente com aritmética e validação técnica genéricas. Regras congeladas por versão, data do facto, perfis nomeados, sem dependência fiscal cruzada. Comparação exterior.
2. Contrato mensal em cêntimos inteiros com fracções exactas, erros explícitos e sinalização de líquido negativo. Conservar a API anterior em Kz e a identidade dos escalões.
3. Igualdade exacta com a referência v0.3 nos 23 casos mensais anteriores, 21 novos, 15 fronteiras IRPS, seis casos IRT e dez limites IRT. Testar ambos os lados de cada escalão, exclusões, perfis, entradas inválidas e conservação de caixa e custo.
4. Manter os 15 grupos antigos, propostas, serviços, seis contratos WebMCP, interface e execução HTTP nas duas raízes a 1280/390/320/280 px, incluindo ausência de WebMCP. Ensaiar a montagem Azure localmente.
5. Sem cálculo anual, pesquisa, publicação ou integração. Rever alterações e validar CI do ramo. A integração GitHub recusou listar webhooks (403) na preparação.

### Fase 1 — decisões e ensaios locais em `1fdda6f`

- Carregar `math_core.js` e depois `payroll.js` (IRT) ou `irps.js` (IRPS). Cada motor funciona sem o outro. A aplicação existente carrega ambos e depois `comparison.js`, que recompõe a API histórica em Kz e compara apenas composições representáveis. O HTML só ganhou duas inclusões de scripts. A única alteração Azure acrescenta os dois ficheiros à cópia estática.
- `payroll2026.monthly(input)` e `irps2027.monthly(input)` usam cêntimos inteiros e devolvem fracções de cêntimo como numerador/denominador. `mathCore.cents` converte cadeias decimais ou inteiros em Kz. Campos comuns b obrigatório, a/t/o/f/n/d facultativos, status, profile, fact_date ISO. Sem data usa-se a abertura do exercício sintético do perfil, como no oráculo. Não inferir o regime de transição. O IRT admite family qualificado. O IRPS recebe prior_a/prior_t, p e excluded_p_fiscal/excluded_p_contrib, allow_exceptional explícito para excesso.
- `profiles` fornece limites e políticas congelados por versão. Escalões em Kz e taxas em pontos base. Limites A/T de 2026 em Kz na API antiga, de 2027 em cêntimos. As políticas de gratificação percentual ficam disponíveis para o futuro consumidor anual. R1 provisório, alternativas apenas para comparação, observação Primavera de 2026 sem valor confirmativo para 2027. As mensagens e sinalizadores pertencem ao novo contrato. A API anterior conserva as convenções e assinaturas existentes, incluindo simulação directa de excesso, isenções e propostas.
- Não se detectou divergência de comportamento histórico. A consulta de webhooks continua indisponível. Sem alteração dos gatilhos, de etiquetas ou dos contratos WebMCP.

### Registo de verificação

Node 24.22.3, Python 3.12.14, Playwright 1.62.1 e Chromium 156.0.8078.79 em Linux. Tempos de parede locais.

| Ensaio | Resultado | Segundos |
|---|---|---:|
| Sintaxe de todos os JS e CJS | Aprovada | — |
| Node | 19/19, incluindo os 15 grupos anteriores, 28 800 + 12 960 combinações | 13,382 |
| JSON externo v0.3 | 16 045 campos iguais, mais dez parcelas fixas | 0,246 |
| Comparação local adicional com Python | 2 800 linhas, 70 000 campos iguais | 0,935 |
| Comparação local adicional com 64e129f | 1 440 chamadas, resultados e erros iguais | 0,550 |
| HTTP local, pacote Azure na raiz | Aprovado | 13,496 |
| HTTP local, /simulador_irt/ | Aprovado | 14,533 |

O ensaio externo compara 23 mensais v0.2, 21 novos, 15 fronteiras IRPS, seis IRT e dez limites IRT com o cêntimo seguinte. Verificou ainda as 456 linhas mensais fornecidas isoladamente. As suites anteriores verificam ambos os lados dos escalões. Os testes novos incluem isolamento, imutabilidade, sete perfis, datas, entradas negativas e subcêntimos, saldo de cada exclusão, gratificação excepcional, imputação diferencial, líquidos negativos e identidades. Ensaio adicional com semente 271226, 200 casos por perfil e estatuto. A comparação histórica chamou cálculo, inverso e serviços 240 vezes por função e regime.

Nos dois caminhos HTTP os cinco ficheiros servidos coincidiram com os locais. A suite exerceu os seis contratos e a interface a 1280/390 px com WebMCP nativo, 320/280 px com alternativas e 390 px sem WebMCP. Sem ensaio em dispositivo físico. A CI normal executa os testes Node, sem os materiais externos nem o navegador.

Reprodução a partir da raiz do ramo, com REF a apontar para o directório privado da referência e IRT_CHROMIUM para o executável local. Servir o pacote em terminal separado a partir de uma pasta temporária exterior ao repositório.

```sh
node --test tests/*.test.cjs
node tests/reference-v03.cjs "$REF/results_v03.json"
site=$(mktemp -d)
mkdir "$site/simulador_irt"
cp index.html math_core.js payroll.js irps.js comparison.js "$site/"
cp "$site"/*.js "$site/index.html" "$site/simulador_irt/"
python3 -m http.server 31889 --bind 127.0.0.1 --directory "$site"
```

```sh
IRT_TEST_URL=http://127.0.0.1:31889/ node tests/browser.cjs
IRT_TEST_URL=http://127.0.0.1:31889/simulador_irt/ node tests/browser.cjs
```

### Pendências para aceitação posterior

- Fase 2. Conferir calendários, gratificações, acumulados, totais e mínimos dos 22 casos v0.2 com `month_rows` (todos os nomes com annual) e dos 16 novos a seguir. Quatro calendar_11_11/11_12/12_11/12_12, independent_absence_month, same_month_bonus, both_100, retired_annual, T9_on/out, tie_month_lowB/highB, lowgross_base_high/low, mixed_same_sum_a43/t43. Verificar também os cinco erros de calendário e percentagens. reset_annual é apenas uma linha mensal sem saldo anterior.
- Fase 3. Reconciliar legacy_pareto (87 + 3), search.existing_example, small_complete e refinement_pilot, dominância T9 e tie_month em quatro/cinco dimensões, os dois erros de direitos existentes e os limites de execução.
- Aguardar aceitação da fase 1 antes de iniciar qualquer destes trabalhos. Mantêm-se pendentes as interpretações fiscais da v0.3.

### Revisão intermédia da fase 1 sobre `6461ad9`

- O perfil de IRPS passou a declarar as rubricas contributivas. O saldo social corresponde à prestação menos a exclusão contributiva, independente da exclusão fiscal. Mantêm-se Natal incluído, férias e abono excluídos. Sem alteração de interpretação ou configuração pelo utilizador.
- Os cortes das duas gratificações usam o primeiro base em cêntimos que satisfaz o limiar do perfil, por divisão inteira com arredondamento por excesso. Entre cortes, a tabela contínua e a incidência autónoma constante permitem manter a procura anterior. Em 200 cêntimos, o acréscimo líquido antes do arredondamento fiscal é pelo menos 128,8 cêntimos, superior à perda de arredondamento inferior a 100. O inverso verifica a margem pelas taxas e políticas do perfil e recusa hipóteses incompatíveis.
- Três novos grupos em `tests/monthly.test.cjs` verificam incidência parcial, alteração de rubricas, cortes de férias e Natal a 75% contra enumeração e rejeição de alterações incompatíveis. Os perfis sintéticos só existem na memória dos testes.
- Repetição dos comandos anteriores. Node 22/22 (16,448 s), referência v0.3 com 16 045 campos iguais e dez parcelas fixas (0,232 s), 2 800 casos Python e 1 440 chamadas históricas sem divergências. Chromium HTTP aprovado nas quatro larguras e sem WebMCP na raiz Azure local (15,084 s) e no caminho Pages local (14,336 s). A fase 2 aguarda aceitação.

## Optimizador v0.3 — fase 2, critérios prévios sobre `41b46c1`

1. Executar o módulo anual isolado com math_core e IRPS 2027 e também junto da aplicação anterior, sem alterar contratos, interface ou regras fiscais. Usar exclusivamente o perfil congelado e o cálculo mensal para a fiscalidade.
2. Fixar por cenário O, os dois calendários, percentagens em pontos base, meses de pagamento, estatuto, perfil e pressupostos de direitos. Rejeitar meses e percentagens inválidos, dados irregulares e violações de direitos declarados. Distinguir hipóteses excepcionais e perfis alternativos de R1 condicional.
3. Reconciliar os 22 + 16 cenários externos, incluindo todas as 456 linhas mensais, líquidos ordinários, totais e mínimos. Verificar identidades, arredondamentos, coincidência de F/N, independência e reinício dos acumulados, limites e casos inválidos com testes permanentes independentes do pacote privado.
4. Repetir a regressão completa Node, referência externa e ensaios HTTP locais. Confirmar o ramo na CI e a main intacta. Sem pesquisa, nova interface, integração ou publicação.

### Fase 2 — contrato público anual

Carregar scripts clássicos por ordem, `math_core.js`, `irps.js` e `annual.js`. No simulador existente basta carregar o último depois dos anteriores. A inclusão é facultativa. A interface actual e a montagem Azure continuam inalteradas. O módulo não acede ao DOM, à rede, a ficheiros ou a armazenamento persistente.

```js
const options = {
  contract: 'new', o: 0, status: 'normal', profile: 'R1',
  meal_calendar: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12],
  pf_bp: 6500, pn_bp: 9000, f_month: 7, n_month: 11
};
const evaluate = annual2027.prepare(options);
const result = evaluate({ b: 10000000, a: 1000000, t: 2000000 });
// Para uma só chamada, annual2027.calculate({ b, a, t }, options).
```

- `prepare` copia os pressupostos e fixa-os durante toda a utilização da função devolvida. Só b, a e t são aceites por essa função. B é obrigatório. A, T e O predefinidos a zero. Montantes em cêntimos inteiros, percentagens em pontos base inteiros. A partir do perfil obtêm-se mínimo, valor predefinido, limiar e arredondamento de F/N. Em R1 a omissão de percentagens dá 50% cada. Férias em Julho e Natal em Novembro por omissão. Pagamentos únicos, inclusive coincidentes. Acima de 100% exige `exceptional: true`.
- `meal_calendar` e `transport_calendar` indicam os meses pagos, de 1 a 12. Por omissão ambos cobrem o ano inteiro. Aceitam 11 meses distintos ou lista vazia apenas para rubrica de valor zero. O mês de interrupção é o ausente. O primeiro dia de cada mês é uma data sintética dentro do exercício. Cada chamada começa sem saldos, acumula apenas as exclusões anteriores de cada rubrica e entrega ao motor mensal o montante agregado do mês.
- `contract` aceita new, existing ou unspecified (omissão, só comparação). Para existing, `rights` exige b, a, t, o originais e pisos positivos min_f, min_n e min_gross_year em cêntimos. Só a indicação expressa `restructure_confirmed: true` permite diminuir A, T ou O. A base e os pisos continuam protegidos. Estes dados são pressupostos do cenário. A confirmação de direitos, de calendários contratuais e da substância das rubricas pertence ao utilizador. Não há registo nem gestão de contratos.
- `normal` descreve o mês sem F/N, com A/T e sem saldo anterior. `net_month` e `cost_month` vêm desse mês. `month_rows` contém as 12 linhas efectivas. `ordinary_month_net` conserva os calendários e recalcula os meses com gratificações retirando F/N. `min_ordinary` é o mínimo dessa série, `min_effective` o das 12 linhas pagas e `min_excluding_bonus` o dos meses sem pagamento agendado de F/N. `mean_net` é o líquido anual dividido por 12 em fracção exacta de cêntimo.
- Os totais g, bi, ss, emp, irps, net, cost, ea e et somam linhas mensais. `net_year` e `cost_year` repetem net e cost. O custo é salarial directo. A retenção acumulada não constitui liquidação definitiva. `notices` indica a condição de R1 ou a alternativa, o excesso excepcional e limites aplicáveis. `hypothetical` segue o oráculo para perfis alternativos ou excepções. `comparison_only` assinala ainda enquadramento por verificar ou A/T acima dos limites mensais, por prudência quanto à acumulação. O valor false não certifica admissibilidade.
- Âmbito restrito ao ano completo regular, base constante, um empregador, sem descontos irregulares, prestações especiais, fraccionamento, saldos importados ou retroactivos. Os campos alheios ao contrato dão erro. Não há optimização nem selecção de pressupostos.

### Fase 2 — evidência de validação

Comandos na raiz do ramo. REF aponta para a pasta privada original. Para os testes HTTP usar os servidores locais descritos na fase 1 e IRT_CHROMIUM com o caminho do Chromium.

```sh
node --test tests/*.test.cjs
node tests/reference-v03.cjs "$REF/results_v03.json"
node tests/annual-reference-v03.cjs "$REF/results_v03.json"
IRT_TEST_URL=http://127.0.0.1:31889/ node tests/browser.cjs
IRT_TEST_URL=http://127.0.0.1:31889/simulador_irt/ node tests/browser.cjs
IRT_TEST_URL=http://127.0.0.1:31889/simulador_irt/ node tests/annual-browser.cjs
```

- Node 30/30 em 13,882 s. Os oito grupos anuais autónomos incluem cálculo manual, quatro combinações de calendários, meses coincidentes, cêntimos, extremos, todos os perfis, reinício, limites, alteração sintética de políticas, erros e pisos de direitos.
- Mensal externo aprovado em 0,216 s, 16 045 campos e dez parcelas fixas. Anual externo em 0,239 s, 22 + 16 cenários, 456 linhas, 14 136 campos mensais e 1 216 campos de resumo, incluindo séries ordinárias completas. Sem divergências. Mais 200 cenários locais contra o Python original em 1,406 s, semente 202702, 20 por perfil e estatuto, incluindo excessos excepcionais.
- HTTP local aprovado nas duas raízes em 18,086 e 15,280 s, quatro larguras, seis contratos WebMCP e ausência de WebMCP. Carregamento anual facultativo em Chromium isolado e junto da aplicação em 9,013 s. O ensaio injecta o ficheiro local só na página de teste. Não se acrescentou o módulo ao pacote publicado.
- Retoma após aceitação. Usar `annual2027.prepare` uma vez por cenário fixo. A fase 3 deverá tratar admissibilidade, grelhas, pesquisa e Pareto. O cálculo actual devolve o detalhe integral de um cenário e não foi aferido para pesquisa em massa. Não reter todas as linhas de todos os candidatos.

## Optimizador v0.3 — fase 3, critérios prévios sobre `573ffbe`

- Fixar cenário anual regular R1, limites declarados, contrato, referência e grelha ancorada em cêntimos. Variar apenas B/A/T. Preservar pisos, base exacta quando pedida e direitos existentes. Distinguir máximo regular da gratificação e limiar fiscal. Rejeitar opções excepcionais e perfis alternativos na pesquisa.
- M1 maximiza o líquido normal para bruto normal exacto. M2 minimiza o custo normal ou anual respeitando pelo menos o alvo indicado, sem tolerância negativa. M3 maximiza o líquido anual sem exceder o orçamento anual. Verificar simultaneamente garantias e pisos. Guardar todos os empates.
- Enumerar a grelha inicial (passo predefinido 1 000 Kz, extremos explícitos). Em M1 cada par A/T determina um único B a conferir na malha. Sem hipótese de monotonicidade. Refinar deterministicamente extremos e representantes da fronteira enunciada, conservando a união. Comparar custos e líquidos mensais e anuais, com quinto objectivo facultativo, paridades e deltas exactos.
- Certificar óptimo ou inviabilidade ao cêntimo apenas com cobertura integral verificável pelos limites e pelo passo. Distinguir grelha completa, amostra refinada, interrupção e limite técnico. Uma grelha vazia não prova inviabilidade no intervalo. Medir estimativa, visitas, avaliações, duração, memória e cancelamento num Worker.
- Conferir todos os exemplos da referência externa, os 90 históricos, 17 admissíveis da grelha pequena, fronteiras 4D/5D, todos os empates e piloto 1 936/3 142/170. Testar por enumeração independente os três modos em domínios pequenos, saltos, restrições, limites e cancelamento. Repetir regressões, conferir CI do ramo e main intacta. Sem interface, publicação ou integração.

### Fase 3 — contrato e garantias

Carregar math_core, irps, annual e optimiser (scripts clássicos .js). A API síncrona `optimiser2027.run(request)` serve para ensaios e domínios pequenos. A futura interface deverá usar `optimiser-worker.js`. Exemplo de pedido sintético em cêntimos, com valores confirmados pelo chamador.

```js
const request = {
  mode: 'M1', confirmed: true, fixed_gross: 30000000,
  reference: { b: 30000000 },
  scenario: { contract: 'new', meal_calendar: [1,2,3,4,5,6,8,9,10,11,12], pn_bp: 7500 },
  domain: { b: { min: 21400000, max: 30000000 },
            a: { min: 0, max: 4300000 }, t: { min: 0, max: 4300000 } },
  refine: {}
};
const result = optimiser2027.run(request);
const reports = result.best.map(result.report);
```

- Confirmar explicitamente substância, classificação e pressupostos do cenário. `scenario` usa o contrato anual regular, novo ou existente, com perfil R1 provisório. A referência B/A/T/O pode ficar fora da grelha ou falhar uma garantia. Em contrato existente tem de coincidir com as quatro rubricas originais. O complemento O da referência pode diferir do valor fixo da proposta. Os direitos são verificados pelo anual. Apenas RightsError indica uma composição excluída por direitos. Os demais erros propagam-se. `preserve` admite floor ou exact, exigindo no segundo caso intervalo de B reduzido ao base original.
- Declarar min e max por eixo. Para um base prudencial usar o mínimo geral do perfil como mínimo de B. É possível indicar outro piso de B. O motor exige em cada mês bruto ordinário sem gratificações pelo menos igual a `minimum_pay`, por omissão o mínimo geral do perfil. Não admite regimes especiais abaixo desse mínimo. Exclui da pesquisa domínios com A/T acima dos limites de exclusão mensais por prudência quanto aos acumulados. Continua possível comparar prestações superiores. Esta restrição de âmbito não constitui um tecto de pagamento.
- O máximo regular do cenário e o limiar de incidência autónoma são parâmetros distintos do perfil. Não se alteraram os seus valores. Os calendários, percentagens, O e estatuto são fixados uma vez por `annual2027.prepare`. Cada composição usa o cálculo anual integral. Só se conservam os resumos monetários. Não se duplicam fórmulas fiscais.
- M1 exige `fixed_gross`. M2 exige pelo menos uma garantia em `targets` e aceita `cost` igual a cost_month (por omissão) ou cost_year. M3 exige `budget_year`. As garantias net_month, min_ordinary, min_effective e net_year são cumulativas e inclusivas em todos os modos. A folga é a diferença para cada alvo. O saldo de M3 subtrai o custo anual ao orçamento. Nunca se arredonda um alvo para a grelha.
- A fronteira maximiza net_month e net_year, minimiza cost_month e cost_year. O parâmetro `fifth` acrescenta a maximização de b ou min_ordinary. Um vector só domina outro com melhoria estrita em pelo menos uma dimensão e nenhuma perda. Na inserção incremental, por transitividade, um ponto dominado não pode dominar nenhum ponto actual da fronteira. Conservam-se todos os equivalentes e todos os empates escalares, mesmo dominados. A contagem de vectores iguais refere-se à fronteira. `report(row)` indica admissibilidade R1 condicional, composição, custos, rendimentos, contribuições, imposto, paridade, folgas e diferenças absolutas e percentuais exactas (null se a referência for zero). `referenceDominated` só compara com os candidatos encontrados.
- Cada eixo aceita step e anchor, predefinidos em 1 000 Kz e mínimo do eixo. Incluem-se os dois extremos globais, mesmo fora da malha. A contagem inicial usa BigInt e sai como cadeia decimal. M1 visita pares A/T, reconstrói o único B possível e verifica limites, âncora e passo, incluindo o raio local no refinamento. Os outros modos percorrem o produto cartesiano. Não se pressupõe monotonicidade do líquido. Um conjunto de triplos elimina reavaliações.
- `refine` facultativo selecciona por ordem os extremos da fronteira inicial e representantes ordenados por custo anual, líquido anual, B, A e T. Valores predefinidos de centres, radius e step iguais a 8, 1 000 Kz e 100 Kz. Até 64 centros. A união conserva os resultados iniciais. Sem fronteira inicial não há centros. Uma malha vazia pode justificar outro passo.
- `metadata.coverage` é cent apenas se a cardinalidade de cada eixo coincide com todos os cêntimos do intervalo inclusivo e a enumeração termina. Nestas condições o produto é completo, ou em M1 cada par teve o seu único B conferido. Só então se permitem certified e optimal/infeasible, condicionados ao domínio declarado e a R1. grid indica cobertura da grelha com extremos, sample a união refinada e partial um prefixo concluído. Nestes casos best_observed/none_observed descrevem só esse conjunto. A fronteira é exacta nele, sem certificado global nem estimativa do desvio. initialComplete distingue um refinamento interrompido de uma grelha interrompida.
- `limits` pode baixar os tectos de visits (500 000 posições, incluindo repetições e B fora da grelha), evaluations (50 000 composições distintas, excluída a referência) e comparisons (10 milhões entre vectores). Reserva-se margem para uma inserção completa antes de iniciar a avaliação. A paragem pode ser conservadora. `stop` indica o recurso ou cancelled. `search` suspende a cada 32 visitas, permitindo terminar com next(true). Os limites são de trabalho e número de registos, sem garantia de tempo ou de memória em bytes.
- Worker com identificador inteiro id e mensagens start com request, cancel, page com group (rows, best, frontier), offset e size até 200 e clear. Devolve progress, done com metadata e duração em ms, page com relatórios, cleared ou error. Um pedido activo por Worker. A nova pesquisa substitui o resultado anterior. Não enviar dados para serviços externos nem reter histórico.

### Fase 3 — resultados e reprodução

- Node 24.22.3 em Linux, 39/39 em 15,574 s, incluindo 2026/2027, anual, enumeração independente dos três modos e dos custos, alvos, degraus de imposto, limites, direitos, âncoras, paridades, dominância por pares e cancelamento. A referência mensal conferiu 16 045 campos e dez parcelas fixas (0,180 s). A anual conferiu os 38 cenários, 456 linhas, 14 136 campos mensais e 1 216 de resumo (0,188 s).
- Referência de optimização original em 2,203 s, 26 966 verificações escalares. Confirmados os valores e deltas históricos dos 87 + 3 casos, com 87 + 1 pontos não dominados nos respectivos conjuntos. O caso histórico acima do limite foi reavaliado como comparação. Confirmados existing_example, T9, tie_month, mixed_same_sum, small_complete, refinement_pilot, conjuntos, empates e relatórios. A descrição de 27 pontos da grelha pequena diverge dos limites executáveis. São dois valores de B por três de A e três de T, ou seja, 18 combinações e 17 admissíveis. Fronteiras com 9 e 17 pontos. Empates M1, M2 mensal, M2 anual e M3 respectivamente 2, 3, 2 e 3.
- Piloto em Node em 1,834 s. O processo completo da comparação externa atingiu RSS máximo de 69 764 KiB, incluindo JSON, VM e ensaios. 1 936 composições iniciais e 44 pontos de fronteira. Oito centros, 3 564 visitas, 3 142 avaliações distintas, 67 864 comparações de vectores e 170 pontos na união refinada. Na primeira execução de desenvolvimento faltava aplicar o raio também ao B reconstruído. Após a correcção não restaram discrepâncias numéricas. Melhor líquido normal observado de 282 200 Kz com B de 214 000 e A e T de 43 000 Kz cada. Líquido anual de 3 581 188 Kz e custo anual de 4 121 900 Kz. Estatuto sample, sem certificado ao cêntimo.
- Chromium 156.0.8078.79, Worker em 1,473 s no ensaio final e 170 pontos lidos em duas páginas. No segundo pedido, cancelamento após progresso, resposta em 23,5 ms com 64 resultados parciais. O temporizador do documento continuou activo. HTTP anterior aprovado em ambas as raízes (15,756 e 15,572 s), quatro larguras e seis contratos WebMCP. Módulo anual isolado e integrado aprovado (4,027 s).
- Ensaio de esforço Node em M2, alvo 0, contrato novo, B de 100 000 a 150 000 Kz por Kz, A/T/O nulos, referência B de 100 000 Kz. Em 50 001 posições previstas, a fronteira cresceu até 4 472 pontos em 4 472 avaliações e 9 997 156 comparações. Interrupção conservadora em 3,380 s, RSS máximo do processo 60 468 KiB. Resultado partial, sem certificado. O custo da fronteira pode ser quadrático. Os tempos medidos dependem do equipamento e da concorrência. Sem testes em dispositivo móvel físico.

Repetir os comandos da fase 2 e os seguintes. REF contém os JSON originais fora da árvore Git. O ensaio do Worker precisa apenas de uma pasta temporária local com os scripts. Executar o último comando noutro terminal, com IRT_CHROMIUM definido.

```sh
node tests/optimiser-reference-v03.cjs "$REF/results_v03.json"
site=$(mktemp -d)
cp math_core.js irps.js annual.js optimiser.js optimiser-worker.js "$site/"
python3 -m http.server 31907 --bind 127.0.0.1 --directory "$site"
```

```sh
IRT_TEST_URL=http://127.0.0.1:31907/ node tests/optimiser-browser.cjs
```

Retoma após aceitação da fase 3. A futura interface deverá apresentar a referência mesmo dominada, garantias e limites, permitir cancelar, paginar e obter o detalhe anual apenas a pedido. Não se iniciou a fase 4 nem se alteraram o HTML, a montagem Azure ou os gatilhos.

## Fase 4 — critérios prévios sobre `6c2228f`

- Entrada autónoma optimizador.html, dependências exclusivamente locais, sem persistência, telemetria ou alteração do simulador e WebMCP. Montagem Azure só acrescenta ficheiros.
- Validar por interface os modos M1/M2/M3, referência, contratos, direitos, calendários, pisos, garantias, grelha e âncoras, erros ao cêntimo e separação de comparações. Demonstrar uma proposta para alvo normal de 250 000 Kz.
- Estimar antes de executar, expor limites e alcance, permitir cancelamento, conservar paridades, paginar e comparar os indicadores. Descartar respostas obsoletas. Nunca inferir inviabilidade de uma amostra.
- Chromium nas duas raízes HTTP locais a 1280/390/320/280 px, teclado, sem WebMCP e sem rede após carregamento. Regressões completas e CI no ramo. Documentar limitações e reversão sem executar publicação.
- Errata da v0.3 já confirmada na fase 3. A pequena grelha tem 18 combinações, 17 admissíveis. Originais intactos.

### Fase 4 — integração e verificação local

Entrada directa em `optimizador.html` por HTTP(S), com CSS, JS e Worker relativos à página. O simulador, os seis contratos e os cálculos fiscais ficaram intactos nesta fase. A montagem Azure acrescenta à cópia os três ficheiros da interface, annual.js, optimiser.js e optimiser-worker.js. Gatilhos intactos.

A estimativa reutiliza o plano do motor sem dispensar a confirmação na execução. Em M1 conta pares antes de derivar o base. Em M2/M3 conta posições iniciais. Não prevê o número exacto de avaliações após filtros, refinamento ou interrupção. O exemplo focalizado repõe dados sintéticos mediante acção explícita. A referência e a proposta usam o mesmo calendário e percentagens. Os pisos declarados são independentes. Perfis alternativos, excesso excepcional, redução contrafactual e histórico mensal só na comparação. R1 continua condicional.

O Worker confirma o carregamento local, conserva as linhas em memória e devolve páginas de seis, com ordenação e agrupamento por igualdade nas dimensões seleccionadas. Identificadores de execução e de página descartam respostas ultrapassadas. Alterar o cenário invalida resultados e confirmação. Sem exportação, persistência ou pedidos externos. O funcionamento sem rede exige manter a página já carregada aberta. Uma nova navegação requer os recursos estáticos. As entradas monetárias usam o limite técnico de mathCore.cents também para montantes anuais.

Ensaios em Linux, Node 24.22.3, Chromium 156.0.8078.79, por HTTP local, árvore Azure construída pela lista do workflow e cópia sob /simulador_irt/ com recursos relativos. Sem publicação. Tempos indicativos, sem extrapolação para telefones físicos ou outros navegadores.

- Sintaxe de JS/CJS e 40/40 testes Node em 12,66 s. Referência externa original, 16 045 campos mensais e de fronteira, 38 cenários anuais com 456 linhas (14 136 campos mensais e 1 216 de resumo), 26 966 campos do optimizador, incluindo os 90 candidatos. Sem divergência numérica.
- Em cada árvore, simulador e seis contratos, com variantes e ausência de WebMCP (11,51/11,52 s), anual (3,31/3,41 s) e Worker (3,76/4,14 s). Piloto do Worker em 1,27/1,32 s. Cancelamento com 64 avaliações, resposta em 5/8,9 ms.
- Interface, 28,98/28,22 s para os quatro formatos por árvore. A 1280, 390, 320 e 280 px, teclado, três modos, paginação e ordenação, edição, largura e detalhe mensal, sem WebMCP. Contexto sem rede após preparação, sem pedidos posteriores, erros de consola, cookies ou dados em localStorage/sessionStorage. A 1280 e 320 px também se testaram erros de precisão e domínio, omissões, direitos e reestruturação, calendário coincidente, comparação isolada, IRT, parciais por limite e cancelamento, respostas obsoletas, filtro de equivalência, ausência em grelha e certificação em domínio unitário.
- M2 normal de 250 000 Kz, 389 136 posições iniciais no domínio amplo, aviso antes de executar. Exemplo focalizado de 496 posições, 358 admissíveis, 26 na fronteira, seis melhores observadas. A primeira com B 175 000 e A/T 43 000 cada dá líquido 250 422, custo 281 880 e líquido anual 3 160 359 Kz. M3 no mesmo domínio, orçamento de 4 200 000, líquido anual 3 426 984 e custo 3 914 560 Kz.
- M1 piloto, alimentação sem Julho, transporte 12 meses, Natal 75%, refinamento, 3 142 avaliações e 170 na fronteira. Líquido normal 282 200, mínimo ordinário 240 283, líquido anual 3 581 188 e custo anual 4 121 900 Kz. Contrato existente com base exacto e reestruturação confirmada, referência dominada e líquido anual observado de 3 568 317 Kz. Nenhuma destas amostras certifica um óptimo global.

Reprodução com Playwright instalado, duas árvores estáticas em servidores de ensaio locais e variável REF a apontar para o JSON original externo. Capturas facultativas de exemplos sintéticos via IRT_SCREENSHOTS fora da árvore Git.

```sh
set -e
for f in *.js tests/*.cjs; do node --check "$f"; done
node --test tests/*.test.cjs
for f in reference-v03 annual-reference-v03 optimiser-reference-v03; do node "tests/$f.cjs" "$REF"; done
export IRT_CHROMIUM=/usr/bin/chromium
for IRT_TEST_URL in http://127.0.0.1:31910/ http://127.0.0.1:31911/simulador_irt/; do
  export IRT_TEST_URL
  for f in browser annual-browser optimiser-browser optimizador-browser; do node "tests/$f.cjs"; done
done
```

Reversão futura, apenas após autorização. Guardar o artefacto e SHA efectivos antes de publicar. Para retirar só a fase 4, restaurar a lista de cópia, optimiser.js e optimiser-worker.js de 6c2228f, retirar optimizador.html, optimizador.css e optimizador.js da árvore servida e reconstruir em directório vazio. Para reversão integral, repor atomicamente todo o artefacto anterior e a configuração correspondente (origem actual 64e129f), incluindo index.html e motores anteriores, sem deixar dependências novas órfãs. Preservar versões históricas, etiquetas e mecanismos de publicação. Repetir ensaios das duas raízes e seis contratos. Nada disto foi executado. Aguarda revisão independente da coordenação.

## Fase 5 — correcções da auditoria ao commit 8f514b7

A auditoria independente reportou paridade em 12 000 casos mensais, 500 anuais, 80 pequenos domínios e 4 000 chamadas históricas. O auditor técnico independente encontrou um bloqueio no Chromium (binário indisponível e descarga 403). A evidência Chromium abaixo é do ambiente da implementação.

| Constatação | Alteração e verificação |
|---|---|
| C01 | O motor exige `contract_schedule_confirmed: true` nas pesquisas e estimativas de contratos existentes. A interface pede declaração separada e retira-a se mudarem contrato, composição de referência, estatuto, calendários ou gratificações. Os pisos, a preservação de base e a confirmação de reestruturação continuam independentes. Os dois contra-exemplos foram reproduzidos em teste. A referência recalculada dava 3 073 000 ou 3 040 000 Kz em vez dos 3 116 000 ou 3 080 000 originais. Ambos os pedidos falham com declaração ausente ou falsa. A secção isolada apresenta diferenças entre hipóteses, sem as atribuir ao contrato real. |
| C02 | Âmbito regular completo, declaração de elegibilidade e distinção entre certificação matemática e confirmação fiscal ou contratual. O ensaio Chromium cobre a ausência de resultados na grelha, a inviabilidade certificada e o óptimo certificado condicionado. |
| C03 | O domínio de pesquisa exige base estritamente positivo. Teste com O de 100 000 Kz rejeita base zero e admite base inferior a 100 000 quando o total cumpre o piso aplicável ao cenário regular. |
| C04 | Fontes oficiais por ligação com política sem referenciador, vigência e versão do perfil, pendências, custo salarial directo e política histórica IRT identificada. A observação empírica é apresentada como variante. Os ensaios de rede verificam apenas pedidos locais esperados. |
| C05 | Comparação isolada apresenta exclusão e excesso sujeito de A e T por mês a partir da folha mensal, com o acumulado efectivo. Chromium verifica B 250 000 e A 45 000 Kz, exclusão 43 000, excesso 2 000, IRPS normal 14 904 e líquido normal 271 246 Kz. |
| C06 | Cancelar e limpar por identificador são idempotentes. O teste VM carrega o Worker real e drena a fila antes de enviar o cancelamento. Verifica que a página mantém o resultado e o token. O ensaio Chromium injecta cancelamento tardio após cada mensagem de conclusão, além de testar cancelamento activo e edição durante pesquisa. |
| C07 | Botão explícito descarrega JSON apenas da selecção e referência. Regista valores em cêntimos, pressupostos, cobertura, garantia, métricas e diferenças. Chromium verifica ausência de downloads automáticos, conteúdo do ficheiro local e operação sem rede. |
| C08 | Agregados aceitam cêntimos inteiros seguros até 9 007 199 254 740 991, com conversão decimal exacta. Mantém-se o limite por rubrica. Chromium aceita orçamento de 10 mil milhões Kz, custo de 1,4 mil milhões e piso anual de 1,3 mil milhões. Um alvo anual de 1 000 000 000,01 é analisado pelo motor e o domínio unitário resulta inviável. Entradas acima dos tectos respectivos são rejeitadas. |
| C09 | A CI corre os testes Node sintéticos. Antes de integrar, é obrigatório repetir manualmente os oráculos privados e os ensaios Chromium das duas montagens com os comandos da fase 4. Mantém-se a CI sem descarregar Chromium ou o pacote privado. |
| C10 | A ordenação e o filtro são recalculados por página. A paginação manteve os resultados e a responsividade nos casos testados. Sem medição que justifique o custo de memória de uma cache. |

O JSON é criado em memória e guardado no dispositivo quando solicitado. O ficheiro pode conter os montantes que o próprio utilizador introduziu. A aplicação não os transmite nem os guarda em servidor. O perfil R1 mantém o estatuto provisório. A autorização das condições vigentes é uma declaração do utilizador, sem validação documental.

Os comandos de reprodução da fase 4 incluem todos os testes permanentes da fase 5. Reutilizámos a montagem local a partir da lista Azure e a cópia sob /simulador_irt/. As quatro larguras são simuladas em Chromium real, com Node 24.22.3 e Chromium 156.0.8078.79. Sem verificação em telefone físico nem alteração de configuração de publicação.

Resultados da repetição. Node 43/43 em 48,65 s. Coincidiram os 16 045 campos mensais, os 38 cenários anuais com 456 linhas e os 26 966 campos do optimizador, incluindo os 90 candidatos Pareto. Interface Chromium aprovada nas quatro larguras em ambas as montagens, 100,34 s Azure e 89,61 s Pages. Simulador e seis contratos WebMCP em 25,46/39,36 s, ensaio anual em 9,69/10,09 s e Worker em 17,69/9,27 s. Tempos de parede com ensaios simultâneos. Os logs e as capturas sintéticas ficam fora da árvore Git.

## Fase 6 — aceitação técnica

A aceitação independente da fase 5 incidiu sobre `262f53e`. A fase 6 corrige a apresentação de cêntimos por quociente e resto, com arredondamento da média apenas para apresentação, e completa o JSON com o pedido exacto, dimensões, refinamento, limites, cobertura, causa da interrupção e contagens. O pedido inclui as confirmações aplicáveis. O ficheiro voluntário identifica o escopo de selecção e referência. As decisões matemáticas e os motores fiscais são os da fase 5.

O [relatório de aceitação](ACCEPTANCE.md) reúne rastreabilidade v0.3/A01–A17 e C01–C10, observações dos auditores e da coordenação, reprodução local e plano condicionado de integração, publicação e reversão. A medição final da fase 6 cabe à coordenação. O navegador e o oráculo externo continuam a exigir verificação manual antes de integrar.

## Unidade 7A — critérios prévios sobre 7a0691c

- Manter pedidos v0.3 com O fixo, 43 testes Node, três oráculos externos, seis contratos WebMCP e as duas entradas HTTP locais.
- Só admitir O variável com autorização específica em contrato existente, pisos protegidos e reposição mensal e anual por incrementos genuínos de A/T. Conferir o domínio de quatro variáveis, empates e Pareto por força bruta independente nas três modalidades.
- Fornecer sugestões deterministas e editáveis para os três modos, incluindo alvos baixos e de 250 mil, 500 mil e um milhão Kz. Medir posições, avaliações, tempo e memória. Distinguir heurística, grelha, limite e cobertura ao cêntimo.
- Validar incompatibilidades antes da execução e distinguir dados inválidos, condições necessárias violadas e avisos. Documentar API, provas, limitações e retoma da interface em adenda v0.3.1.

### Resultado da unidade 7A

A [adenda v0.3.1](ADENDA-v0.3.1.md) descreve a autorização da transferência, o piso protegido, as provas de reposição, a sugestão de malha, os diagnósticos e os ensaios. Os commits a33c28a, 7d52bb1 e 90f371c registam critérios, cálculo e planeamento com testes. A opção permanece desactivada por omissão. O relatório de cada transferência identifica diferenças ordinárias mensais e meses de perda mesmo quando a soma anual fica protegida.

- Node 50/50 em 31,283 s. Comparação com o JSON privado original, 16 045 campos mensais, 38 cenários anuais e 456 linhas, 26 966 campos do optimizador incluindo 90 candidatos. Piloto com 3 142 avaliações e 170 na fronteira. Sem divergência nos testes anteriores.
- Chromium local nas duas montagens da fase 6 a 1280, 390, 320 e 280 px. Simulador e seis contratos em 10,308/10,218 s, módulo anual em 3,449/2,882 s, Worker em 3,698/3,218 s e fluxos anteriores do optimizador em 35,933/29,814 s. Estes ensaios verificam a compatibilidade da interface anterior. A nova API foi exercitada directamente em Node.
- Repetição pelos comandos de ACCEPTANCE.md, incluindo tests/planning.test.cjs. A retoma 7B requer aceitação da coordenação. Consumir suggest e preflight, mostrar o âmbito das amostras e a perda mensal de cada transferência, usar O da linha no detalhe e adaptar a leitura móvel. A UI e os mecanismos de publicação ficaram fora desta unidade.

## Unidade 7B — critérios prévios sobre 4be2319

- Pesquisa automática inicial com suggest e preflight, três modos sem composição proposta, limites personalizados preservados e regresso explícito ao modo simples.
- Contrato existente com pisos editáveis e confirmações autónomas, O protegido, detalhe e JSON pelo O seleccionado, aviso dos meses com perda ordinária.
- Leitura imediata de composição, líquido e custo, comparações empilhadas sem deslocação horizontal a 280/320/390 px, teclado, paginação, pormenor e cancelamento.
- Verificar M2 a 100/250/500/1 000 mil Kz, M1 e M3, transferência e perda em Dezembro, incompatibilidades e edição. Repetir regressões Node, oráculos v0.3 e Chromium nas duas montagens, incluindo WebMCP. Guardar evidências sintéticas fora de Git.

### Unidade 7B — resultados e retoma

- 050ec2d definiu os critérios, 03e4f9c ligou a interface à API 7A, 76ee223 acrescentou ensaios e ordenação por O. O primeiro ensaio a 390 px detectou um rótulo oculto que interceptava o toque no alvo. a29e40d limitou a área desse rótulo. Os motores e os mecanismos de publicação ficaram intactos.
- Repetição por ACCEPTANCE.md e ADENDA-v0.3.1.md. Node passou 50/50 em 78,839 s com carga concorrente. Oráculo v0.3 sem divergências em 16 045 campos mensais, 38 cenários anuais com 456 linhas e 1 216 campos de resumo, 26 966 campos de optimização e 90 candidatos históricos. Piloto com 3 142 avaliações e 170 na fronteira.
- Chromium 156 local, raiz Azure e subdirectório Pages, respectivamente, 11 ficheiros iguais à revisão em cada montagem. Simulador e seis contratos WebMCP, incluindo alternativa sem WebMCP, em 25,682/26,821 s. Anual em 13,033/8,007 s e Worker em 16,179/6,904 s. Interface final em 168,427/165,390 s nas quatro larguras em cada raiz, sem saída de dados ou deslocação horizontal nas comparações. Foram guardadas 24 capturas sintéticas e registos fora do repositório.
- M2 simples com alvos 100/250/500/1 000 mil Kz atingidos sem interrupção, custos normais observados de 112 320/281 880/613 440/1 300 320 Kz. M1 a 300 000 Kz deu líquido normal de 282 200 Kz e M3 a 4 200 000 Kz deu líquido anual de 3 636 154 Kz. Resultados amostrais sob R1 provisória.
- Contrato com O de 30 000 Kz, protecção de 9 000 e transferência de 21 000 Kz, líquido anual de 3 568 317 Kz. A alternativa sem transferência permanece acessível. No caso separado A11/T12 a perda ordinária de 8 963 Kz em Dezembro ficou explícita apesar do ganho normal de 2 735 Kz. Verificados piso ajustado, detalhe, JSON por clique, bloqueio preventivo, edição, cancelamento e regresso ao modo simples.
- Ensaios do implementador em larguras simuladas. A validação Android anterior não cobre esta revisão. Segue-se auditoria da coordenação e eventual pré-visualização privada sob a sua responsabilidade. Sem autorização de publicação.

## Fase 8 — v2.1.0

- Integração e publicação autorizadas em Azure e GitHub Pages para a revisão `36eb068f`. O proprietário validou o candidato em Android. A CI do candidato aprovou em 52704491447. A coordenação repetiu 50 testes Node, três oráculos e 3 600 comparações com os motores publicados.
- A revisão anterior de produção é `64e129f`. Os três recursos servidos em ambos os destinos coincidiram byte a byte com essa revisão e a entrada autónoma devolveu HTTP 404. Arquivados os recursos, manifestos e configuração de preparação Azure para verificação da reversão.
- [Histórico da versão](CHANGELOG.md) e [reversão](ACCEPTANCE.md#reversão-da-integração). A integração usa a lista de recursos Azure validada no candidato, com os mesmos gatilhos de produção.
- Melhoria futura da interface. Tornar o aviso associado às caixas de confirmação mais evidente e direccionar o foco para a confirmação em falta. A v2.1.0 conserva o comportamento aprovado.
