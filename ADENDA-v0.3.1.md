# Adenda funcional v0.3.1 — planeamento e redistribuição

A unidade 7A acrescenta opções ao motor de pesquisa de `7a0691c`. A especificação v0.3, a matriz A01–A17, as salvaguardas C01–C10 e os oráculos originais continuam a reger os pedidos anteriores. Esta adenda altera a hipótese de O fixo apenas para a opção expressa descrita abaixo. A interface é matéria da unidade 7B.

## Direitos e transferência

Todos os montantes da API usam cêntimos inteiros. O utilizador declara a natureza efectiva de alimentação A e transporte T, a possibilidade de reestruturar a parcela de outros complementos O e o montante protegido. O vencimento base B, os mínimos nominais de férias e Natal, o bruto anual garantido, as garantias de líquido e o piso mensal continuam sujeitos às condições declaradas. A verificação é matemática e a interpretação R1 continua provisória. A admissibilidade jurídica depende da realidade das rubricas e do contrato.

Para um contrato existente, conservar a referência B/A/T/O, as percentagens e meses das gratificações e os calendários A/T actualmente vigentes. Exigir separadamente as declarações de elegibilidade, calendário vigente, admissibilidade da reestruturação e transferência de complementos genuinamente reestruturáveis. Sem a última opção, omitir os dois novos campos e o eixo O. Assim subsiste a API anterior de composição fixa por cenário, incluindo os seus próprios requisitos de confirmação.

- `scenario.o`, `reference.o` e `scenario.rights.o` representam O original no pedido de pesquisa com transferência.
- Em `scenario.rights`, acrescentar `transfer_confirmed: true` e `min_o` entre zero e O original. A parcela máxima autorizada é a diferença. Continuam obrigatórios `restructure_confirmed: true`, os direitos anteriores e, no pedido, `contract_schedule_confirmed: true` e `confirmed: true` para executar.
- O eixo `domain.o` tem a estrutura dos outros eixos. O mínimo respeita a parcela protegida e o máximo coincide com O original, permitindo transferência zero. Os mínimos de A e T preservam as prestações originais. Os limites de exclusão do perfil regulam o domínio pesquisado. Excedentes e perfis alternativos continuam na comparação isolada.
- Definir x = O original − O candidato, ΔA = A − A original e ΔT = T − T original. Exigir x, ΔA e ΔT não negativos, x ≤ ΔA + ΔT e 12x ≤ nA × ΔA + nT × ΔT, onde nA e nT contam meses de pagamento. O limite por composição é o menor entre a soma dos aumentos e a parte inteira da sua reposição anual dividida por doze. Os aumentos podem superar a transferência se o objectivo o permitir.

O exercício regular de cada candidato é calculado por `annual2027.prepare`, substituindo apenas O no cenário anual. A preparação reutiliza a última fatia de O. Os direitos são revalidados pelo módulo anual. A pesquisa utiliza a mesma função de capacidade para evitar folhas que violariam a reposição. O identificador de composição inclui B/A/T/O. A fronteira e os melhores preservam empates entre composições diferentes. Em M1, B = G − A − T − O tem de pertencer à malha correspondente. M2 e M3 enumeram as quatro variáveis. Os extremos globais entram em cada eixo, também quando estão fora do passo regular.

No resultado, `report(row).transfer` contém `amount`, `protected`, doze `ordinaryDeltas` em cêntimos face à referência e `lossMonths` numerados de 1 a 12. O teste com menos 11 000 Kz em O e mais 12 000 Kz de alimentação durante onze meses conserva o total anual e detecta a perda ordinária de Dezembro. A 7B deve destacar essa perda e permitir ao utilizador escolher a garantia de líquido ordinário adequada. A reposição anual por si só não garante caixa mensal constante.

## API para a interface

Exemplo sintético de transferência, com base exacto e máximo autorizado de 21 000 Kz. Os valores booleanos ilustram declarações que devem vir do utilizador.

```js
const reference = { b: 20500000, a: 3200000, t: 3300000, o: 3000000 };
const rights = { ...reference, min_f: 10250000, min_n: 10250000,
  min_gross_year: 380500000, min_o: 900000,
  restructure_confirmed: true, transfer_confirmed: true };
const input = { mode: 'M1', fixed_gross: 30000000, preserve: 'exact',
  confirmed: true, contract_schedule_confirmed: true, reference,
  scenario: { contract: 'existing', rights, o: reference.o } };
const suggestion = optimiser2027.suggest(input);
```

1. `suggest(input, baseMinimum)` recebe o pedido usual sem `domain` nem `refine`. O segundo argumento é facultativo. Por defeito usa o mínimo prudencial do perfil para novas contratações e o base vigente para existentes. Devolve `request`, `diagnostic`, `heuristic`, `notice` e `probes` (bases examinadas em M2). Erros de entrada devolvem directamente `status: 'invalid_input'`, `reasons` e `advice`. A sugestão não concede autorizações. A UI deve reconstruir o pedido após cada alteração e confirmar os pressupostos antes de executar.
2. Mostrar grelha, limites, passo, âncora e alcance previstos. Permitir editar o pedido avançado e invocar `preflight(request)` de novo. Para uma sugestão demasiado estreita, oferecer ajuste dos limites livres sem tocar nos direitos. Uma inviabilidade demonstrada refere-se somente ao domínio validado.
3. Enviar `request` ao Worker existente, usando o protocolo de paginação e cancelamento anterior. Para reproduzir em Node, usar `optimiser2027.run(request)`. Para apresentar o detalhe, extrair B/A/T da linha e usar `annual2027.calculate({ b, a, t }, { ...request.scenario, o: row.o })`. Incluir na exportação voluntária o pedido efectivo e o efeito da transferência. A 7B deve preservar os dois percursos de configuração, a leitura móvel e a invalidação de respostas antigas.

### Como se obtém a sugestão

A/T usam os limites do perfil e os mínimos de referência no contrato existente. O mínimo proposto de O é pelo menos o protegido e nunca permite deslocar mais do que a capacidade máxima das duas rubricas. O utilizador conserva a autorização original e pode limitar mais o domínio. A transferência máxima não recebe prioridade na selecção.

- Em M1 o maior B necessário é limitado pelo bruto menos os complementos originais mínimos, pois a transferência mantém ou aumenta A+T+O. Para B exacto, alinha-se um par A/T com o bruto, incluindo diferenças em cêntimos.
- Em M2, com B livre, sondar primeiro o maior dos valores de base mínimo, referência e alvos mensais, usando o tecto da média para o alvo anual. Testar A/T mínimos e O original pelo motor anual, incluindo calendário, estatuto, percentagens, direitos e garantias. Subir B em 25% arredondados por excesso, no mínimo um passo predefinido, até ao primeiro ponto de apoio ou ao limite técnico por componente. Esse extremo é heurístico. Uma solução melhor pode existir acima dele. As sondas são preparatórias e aparecem em `probes`, separadas das avaliações da pesquisa.
- Em M3 o custo patronal anual cobre pelo menos doze vezes B. O quociente inteiro do orçamento por doze fornece um limite superior necessário. O base exacto prevalece em qualquer modo.

A grelha começa em 1 000 Kz. Enquanto a estimativa inicial exceder o menor entre 3 000, as visitas e as avaliações autorizadas, duplicar o passo do eixo ajustável com mais pontos. Preservar extremos e âncoras, mesmo quando o limite é demasiado pequeno. O refinamento usa metade do menor passo livre, raio de um passo e até três centros escolhidos na fronteira. A estimativa inicial conta A×T×O em M1 e B×A×T×O nos restantes modos, com factor um para O fixo. Os pontos adicionais do refinamento, visitas, avaliações e comparações têm contagens próprias. O pedido, as malhas e os centros determinísticos permitem repetir a enumeração. Uma interrupção manual depende também do instante do cancelamento.

### Diagnóstico preventivo

`preflight` reutiliza o plano de `estimate` e devolve os mesmos metadados de grelha e orçamento. O diagnóstico é consultivo. A confirmação de elegibilidade continua obrigatória para executar. A declaração de calendário de contrato existente é exigida também para validar.

- `invalid_input` assinala dados inválidos, autorizações incompletas, intervalos invertidos ou incompatíveis com direitos ou limites do perfil.
- `infeasibility_proven` identifica pelo menos uma condição necessária violada no domínio declarado. Os extremos exteriores usam o módulo anual sem rejeição prévia de direitos. O bruto e o custo directo crescem ou ficam constantes quando cresce cada componente, dadas as percentagens fixas, contribuições não negativas e arredondamentos monotónicos. Assim o canto inferior dá um limite inferior de custo, ainda que não seja admissível. O bruto anual garantido e doze vezes o piso mensal também limitam inferiormente o custo. O canto superior limita os brutos, os valores de férias/Natal e a remuneração de cada mês. Cada líquido é limitado pelo respectivo bruto. Para M1, o mínimo de G com transferência é pelo menos o maior entre a soma dos mínimos e B mínimo mais A/T/O originais. Esse máximo evita contar duas vezes a reposição já incluída nos mínimos de A/T. O bruto anual também é limitado por doze vezes G mais as gratificações máximas.
- `warning` assinala margem insuficiente para toda a transferência, malha aproximada ou risco de atingir limites. `ok` indica que os testes preventivos passaram. Nenhum dos dois demonstra que existe uma solução. `transferCapacity` mede apenas a capacidade de A/T, antes do máximo autorizado e dos restantes filtros.
- O motor conserva os estatutos anteriores. A fronteira é exacta no conjunto efectivamente avaliado. Só uma cobertura completa ao cêntimo sem interrupção certifica o domínio declarado. A ausência numa grelha ou num prefixo conserva o estatuto de ausência observada. As provas não pressupõem monotonia do líquido.

## Ensaios locais

Repetir os comandos de [aceitação](ACCEPTANCE.md) e executar `node --test tests/planning.test.cjs` para isolar os sete grupos novos. A força bruta externa à pesquisa enumera B/A/T/O ao cêntimo, aplica a desigualdade anual directamente e calcula cada exercício pelo módulo anual sem a opção de transferência. Compara todos os admissíveis, melhores e não dominados em M1, M2 mensal e anual e M3, com 11 e 12 meses. Inclui empate com O diferente, transferência zero, parcial e integral, horários de pagamento, perda mensal, autorizações e diagnósticos.

Medições do processo Node na suite completa. A memória é o máximo residente cumulativo do processo em KiB, sem atribuição individual a cada caso. O tempo inclui a repetição determinística da sugestão e uma execução. Os valores observados são indicativos.

| Caso em Kz | Posições iniciais | Avaliações | Admissíveis | Fronteira | Objectivo observado em Kz | ms | KiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| M2 alvo 100 000 | 2 016 | 2 147 | 2 143 | 852 | 112 320 | 1 527 | 63 700 |
| M2 alvo 250 000 | 2 016 | 2 177 | 949 | 118 | 281 880 | 1 233 | 67 560 |
| M2 alvo 500 000 | 2 592 | 2 772 | 731 | 167 | 613 440 | 1 759 | 70 480 |
| M2 alvo 1 000 000 | 2 736 | 2 944 | 403 | 235 | 1 300 320 | 1 852 | 70 480 |
| M1 bruto 300 000 | 1 936 | 1 939 | 1 939 | 1 | 282 200 | 1 337 | 77 656 |
| M3 orçamento 4 200 000 | 2 448 | 2 653 | 1 668 | 774 | 3 636 154 | 2 139 | 87 512 |
| M1 existente com transferência | 2 904 | 135 | 135 | 1 | 282 200 | 344 | 87 512 |

As modalidades M2 minimizam aqui o custo do mês normal. M1 maximiza o líquido normal e M3 o líquido anual. Os sete casos terminaram sem atingir limites. Todos são amostras. A UI anterior continua a usar O fixo até à unidade 7B.

## Unidade 7B — utilização da interface

A entrada continua a ser `optimizador.html`. Os dados de exemplo são fictícios. Todos os campos monetários da interface recebem Kz, com até duas casas decimais. Os cálculos e a exportação mantêm cêntimos inteiros.

| Escolha | Comportamento verificável |
|---|---|
| Configuração simples inicial | Seleccionar modalidade e contrato, preencher objectivo e referência, confirmar calendário, gratificações, garantias e elegibilidade. A composição proposta é calculada pela pesquisa. O normal usa ambos os subsídios e exclui gratificações. |
| Pesquisa automática | A cada edição, `suggest` fornece o pedido e o diagnóstico. A prévia mostra posições iniciais, cobertura e acesso a limites, âncoras, passos, refinamento e bases de apoio de M2. O utilizador pode consultar o domínio antes de confirmar. |
| Opções avançadas | A caixa de personalização activa a grelha editável, inicialmente com os valores da interface anterior. A edição do objectivo preserva os campos personalizados. Desmarcar regressa à sugestão. Os limites de avaliações, o piso remuneratório e as garantias continuam a aplicar-se. O exemplo avançado M2 e a reposição inicial substituem os dados apenas por acção explícita. |
| Direitos existentes | A sugestão de pisos preenche apenas campos vazios com os nominais e o bruto anual da referência. A edição de condições essenciais exige nova declaração. O cenário aplica O original por defeito. Definir um O fixo distinto na grelha personalizada requer opção explícita e as salvaguardas contratuais do motor. |
| Transferência | Indicar O protegido e confirmar transferência genuína, reestruturação, calendário vigente e elegibilidade. A UI mostra a parcela disponível. A grelha personalizada aceita o passo de O e deriva os extremos da protecção e do original. A pesquisa preserva os mínimos de A e T. |
| Diagnóstico | A entrada inválida pede correcção. Uma condição necessária violada bloqueia o envio ao Worker e identifica se o domínio é sugerido ou personalizado. Uma amostra vazia ou interrompida mantém o aviso de cobertura e permite rever os limites livres. |
| Leitura | A composição, valor transferido, parcela protegida, ganhos, perdas, custos e poupanças aparecem antes das tabelas. O motor anual recebe O da linha seleccionada. Meses com diferença ordinária negativa apresentam valor e nome. As tabelas de comparação, de cada mês e de excessos usam linhas rotuladas no telemóvel. |
| Alternativas e exportação | A lista recolhível mantém os conjuntos completos, a ordenação, os empates, os grupos equivalentes e as páginas de seis. A ordenação por outros complementos facilita localizar O original. A exportação facultativa conserva pedido, selecção, referência e, quando aplicável, valor transferido, parcela protegida, diferenças ordinárias e meses de perda. |
| Hipóteses isoladas | O comparador conserva perfis alternativos, excesso de subsídios, gratificações excepcionais e cenários contrafactuais. A elegibilidade e a certificação matemática continuam condicionadas aos pressupostos declarados e a R1. |

O conteúdo da página permanece em memória. O ficheiro JSON só é criado pelo botão dedicado. Não são necessários serviços adicionais. Os ensaios utilizam HTTP local e interrompem o acesso à rede depois da preparação do Worker. A navegação para outro documento requer os recursos respectivos.

### Verificação e reversão

Repetir a sequência de [ACCEPTANCE.md](ACCEPTANCE.md) na revisão candidata. Em cada raiz, `tests/optimizador-browser.cjs` exercita a configuração automática e a grelha anterior com Chromium a 1280, 390, 320 e 280 px. Para guardar imagens sintéticas, indicar em `IRT_SCREENSHOTS` um directório local exterior ao repositório. O teste mede a largura da página e das tabelas abertas, incluindo meses e comparação isolada.

Em caso de regressão antes da integração, a revisão `4be2319` permite recuperar apenas o estado anterior à interface 7B. Repor conjuntamente os três ficheiros da entrada, o Worker, o ensaio Chromium e os documentos correspondentes, e repetir as duas montagens. Para regressar ao estado anterior a toda a adenda, a referência é `7a0691c`. Nenhum destes candidatos substitui a referência de produção `64e129f`. Uma publicação ou reversão de produção depende da autorização e dos passos de ACCEPTANCE.md, incluindo a preservação da etiqueta v2.0.0 e do artefacto servido.
