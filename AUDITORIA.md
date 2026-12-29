# Auditoria do simulador angolano de IRT e INSS em 2026

Auditoria de 29 de Dezembro de 2026, sobre a revisão da `main` [8e94c64](https://github.com/proftug4/simulador_irt/commit/8e94c64e7ce993f0132249e71cfd8cd07c208d94). O simulador estima um mês de rendimentos do Grupo A no regime contributivo geral, com as regras dos subsídios do sector privado, ou uma prestação de serviços dos Grupos B/C sujeita à retenção de 6,5%. A proposta salarial mantém os componentes que a aplicação já aceitava para esse modo.

## Regras verificadas

| Componente | Remuneração bruta | Base do INSS do trabalhador e da entidade | IRT antes de deduzir a contribuição do trabalhador |
| --- | --- | --- | --- |
| Salário base | Total | Total | Total |
| Alimentação | Total | Total | Parcela acima de 30 000 Kz por mês |
| Transporte | Total | Total | Parcela acima de 30 000 Kz por mês, com limite próprio |
| Férias | Total da gratificação | Excluída | Gratificação integral no mês de pagamento |
| Natal | Total, em «Outras remunerações» | Total | Total no mês de pagamento |
| Abono de família da protecção social obrigatória, pago pelo empregador | Total recebido | Excluído | Parcela acima de 5% do salário base mensal no sector privado |
| Prémios, comissões, horas extra e outros suplementos remuneratórios sujeitos | Total, em «Outras remunerações» | Total | Total |
| Outros descontos sobre salário já devido | Sem efeito | Sem efeito | Sem efeito. São deduzidos apenas no líquido |

A remuneração bruta é a soma dos componentes pagos no mês. O campo de férias é para a gratificação, distinta da remuneração normal do período de férias. O campo de abono é para a prestação social identificada na folha e paga pelo empregador. O simulador recebe os montantes que o utilizador indica. O cálculo de direitos laborais, o número de dependentes e o valor da prestação social determinada por lei ficam fora deste cálculo. Outros descontos representam saídas sobre salário devido, como a reposição de um adiantamento. Uma falta que reduza o próprio salário devido deve ser reflectida no rendimento devido. [Lei Geral do Trabalho, Lei n.º 12/23, arts. 213.º, 235.º–240.º e 248.º, MAPTSS](https://www.maptss.gov.ao/wp-content/uploads/2024/06/Lei-Geral-do-Trabalho-2023.pdf)

O INSS aplica 3% ao trabalhador em situação normal e 8% ao reformado que regressa à actividade. A entidade empregadora suporta 8% em ambos os casos. A base contributiva parte das prestações devidas pela relação laboral e exclui as prestações sociais elegíveis e a gratificação de férias. Os descontos do trabalhador e do empregador são separados. O custo apresentado soma a remuneração bruta e o INSS patronal, e o líquido subtrai o INSS do trabalhador, o IRT e os outros descontos. O Decreto n.º 38/08 foi revogado pelo art. 36.º do Decreto Presidencial n.º 227/18. O Decreto Presidencial n.º 295/20 revogou o art. 8.º deste último para o enquadramento de actividades de baixos rendimentos, preservando os arts. 11.º–13.º usados no simulador. [Decreto Presidencial n.º 227/18, arts. 3.º, 11.º–15.º e 36.º–37.º, INSS](https://portal.inss.gov.ao/wp-content/uploads/2021/10/227_18.pdf#page=13) · [Decreto Presidencial n.º 295/20](https://lex.ao/docs/presidente-da-republica/2020/decreto-presidencial-n-o-295-20-de-18-de-novembro/)

O abono de família integra as prestações familiares da protecção social obrigatória. Em 2026, até 21 de Maio aplica-se o regime do Decreto Presidencial n.º 8/11. Desde 22 de Maio aplica-se o Decreto Presidencial n.º 95/26, com as ressalvas e regras de transição dos arts. 28.º–32.º. Ambos prevêem o pagamento pela entidade empregadora aos segurados. O tratamento fiscal usado é o do art. 2.º, n.º 1, alínea d), do Código do IRT. A hipótese de um pagamento informal rotulado como abono exige classificação própria. [Decreto Presidencial n.º 8/11, INSS](https://portal.inss.gov.ao/wp-content/uploads/2021/10/08_11.pdf) · [Decreto Presidencial n.º 95/26, arts. 2.º e 21.º–24.º](https://lex.ao/docs/presidente-da-republica/2026/decreto-presidencial-n-o-95-26-de-22-de-maio/)

A matéria colectável corresponde ao rendimento sujeito no mês menos a contribuição obrigatória do trabalhador, com piso a zero. O IRT incide sobre a soma mensal dos valores sujeitos, mesmo quando subsídios e salário sejam processados em dias diferentes. Os limites de alimentação e transporte são distintos, conforme as alíneas k) e n). A Lei n.º 28/20 revogou as leis n.os 9/19 e 28/19 e as antigas exclusões das alíneas b), c), f), g) e m) do art. 2.º. Os subsídios de férias e de Natal são tributáveis como rendimentos do trabalho em 2026. [Código do IRT, Lei n.º 18/14, arts. 1.º–2.º e 7.º](https://lex.ao/docs/assembleia-nacional/2014/lei-n-o-18-14-de-22-de-outubro/) · [Lei n.º 28/20, Diário da República](https://files.lex.ao/assembleia-nacional/2020/lei-n-o-28-20-de-22-de-julho/download/lei-n-o-28-20-de-22-de-julho_assembleia-nacional_lex-ao.pdf) · [Comunicado da AGT sobre pagamentos no mesmo mês](https://www.ucm.minfin.gov.ao/cs/groups/public/documents/document/aw4x/mzy0/~edisp/minfin1364660.pdf#page=1)

### Escalões do Grupo A

A Lei n.º 14/25 aplica-se desde 1 de Janeiro de 2026. O Anexo I confirma todos os valores do simulador original. A entrada no escalão seguinte ocorre logo acima do limite, incluindo fracções de Kwanza. A parcela fixa soma-se à taxa marginal aplicada ao excesso sobre a referência indicada. [Lei n.º 14/25, arts. 21.º, n.º 3, e 43.º e Anexo I, Ministério das Finanças](https://www.ucm.minfin.gov.ao/cs/groups/public/documents/document/aw41/mje2/~edisp/minfin5216784.pdf#page=20)

| Acima de (Kz) | Até, inclusive (Kz) | Parcela fixa (Kz) | Taxa | Excesso de (Kz) |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 150 000 | 0 | 0% | — |
| 150 000 | 200 000 | 12 500 | 16% | 150 000 |
| 200 000 | 300 000 | 31 250 | 18% | 200 000 |
| 300 000 | 500 000 | 49 250 | 19% | 300 000 |
| 500 000 | 1 000 000 | 87 250 | 20% | 500 000 |
| 1 000 000 | 1 500 000 | 187 250 | 21% | 1 000 000 |
| 1 500 000 | 2 000 000 | 292 250 | 22% | 1 500 000 |
| 2 000 000 | 2 500 000 | 402 250 | 23% | 2 000 000 |
| 2 500 000 | 5 000 000 | 517 250 | 24% | 2 500 000 |
| 5 000 000 | 10 000 000 | 1 117 250 | 24,5% | 5 000 000 |
| 10 000 000 | — | 2 342 250 | 25% | 10 000 000 |

A parcela fixa salta 12 500 Kz após 150 000 Kz. Após 200 000 Kz o imposto antes de arredondar salta de 20 500 Kz para pouco mais de 31 250 Kz. Os restantes escalões coincidem nos respectivos limites antes do arredondamento. Com o arredondamento do IRT surgem ainda pequenas descidas locais do líquido dentro dos escalões.

### Prestação de serviços e precisão

A retenção em análise é de 6,5% sobre o valor do serviço sujeito à retenção dos Grupos B e C. O simulador pressupõe que o pagamento se enquadra nessa regra. O apuramento anual, a autofacturação em regimes próprios, os serviços acidentais abrangidos pelo Código do Imposto Industrial e o valor de vendas ou serviços do Grupo C sem retenção previsto no OGE têm enquadramentos distintos. [Código do IRT, arts. 8.º, n.º 8, 9.º, n.º 4, 10.º e 16.º, n.os 2–4, Lei n.º 28/20](https://lex.ao/docs/assembleia-nacional/2020/lei-n-o-28-20-de-22-de-julho/) · [Guia institucional do IRT, Portal do Contribuinte](https://portaldocontribuinte.minfin.gov.ao/impostos-e-taxas/imposto-sobre-rendimentos-do-trabalho) · [OGE, arts. 21.º e 41.º, n.º 2](https://www.ucm.minfin.gov.ao/cs/groups/public/documents/document/aw41/mje2/~edisp/minfin5216784.pdf#page=13)

O art. 121.º, n.º 2, do Código Geral Tributário fundamenta o arredondamento do IRT devido por excesso ao Kwanza, aplicado uma vez ao imposto apurado, tanto no salário como no serviço. O mínimo de 1 000 Kz do n.º 1 refere-se a liquidações oficiosas ou adicionais pela Administração Tributária. A aplicação calcula as duas contribuições do INSS ao cêntimo mais próximo, com meios cêntimos por excesso, como convenção de simulação. A base do IRT preserva as fracções de cêntimo originadas pelos 5% do abono, exibindo até quatro casas para explicar a classificação. Os montantes introduzidos admitem até duas casas decimais e até 1 000 000 000 Kz por campo, limite técnico para manter o domínio exacto e a execução limitada. [Lei n.º 21/20, art. 1.º, alteração do art. 121.º do CGT](https://lex.ao/docs/assembleia-nacional/2020/lei-n-o-21-20-de-09-de-julho/) · [Lei n.º 11/99, criação do Kwanza](https://files.lex.ao/assembleia-nacional/1999/lei-n-o-12-99-de-12-de-novembro/download/lei-n-o-12-99-de-12-de-novembro_assembleia-nacional_lex-ao.pdf#page=2)

## Erros encontrados e regressões

| Causa | Reprodução e resultado anterior | Resultado corrigido e fundamento | Regressão |
| --- | --- | --- | --- |
| O IRT era calculado como fracção de Kwanza e só formatado na interface | Salário base de 500 000,01 Kz, sem adicionais. IRT 84 400,001843 Kz, apresentado como 84 400,00 Kz. Líquido mostrado de 400 600,01 Kz | IRT 84 401 Kz e líquido 400 599,01 Kz, pelo art. 121.º, n.º 2, do CGT | Limites do Anexo I, combinações sistemáticas e caso nativo WebMCP |
| O INSS usava montantes fraccionários nas fórmulas enquanto a interface mostrava cêntimos | Base de 500 000,25 Kz. INSS do trabalhador 15 000,0075 Kz e matéria de 485 000,2425 Kz | INSS de 15 000,01 Kz e matéria de 485 000,24 Kz. A contribuição mostrada coincide com a deduzida, segundo a convenção monetária descrita | Incidência isolada e paridade UI/WebMCP |
| O cálculo inverso ignorava o arredondamento efectivo do IRT, que também cria descidas dentro do escalão | Alvo de 150 000 Kz, sem adicionais. Proposta de 169 981 Kz, com líquido anterior de 150 000,52 Kz. Aplicado o IRT corrigido, esse salário rende 149 999,57 Kz | Proposta mínima de 169 982 Kz com líquido de 150 000,54 Kz. Pesquisa por escalão com limite obtido pelo líquido antes do arredondamento e verificação dos candidatos até ao primeiro elegível | Enumeração independente, descida local e navegador |
| A fórmula inversa de serviços dividia por 93,5% sem tornar a retenção e o bruto compatíveis | Alvo de 93,51 Kz. Bruto de cerca de 100,010695 Kz e retenção de 6,500695 Kz | Bruto mínimo de 100,51 Kz, retenção de 7 Kz e líquido de 93,51 Kz. Calcula-se a menor retenção inteira compatível com o alvo, depois verifica-se pelo cálculo directo | Enumeração de 10 001 montantes consecutivos e ida e volta no navegador |
| A apresentação dos escalões somava uma unidade ao limite inferior | Matéria de 150 000,01 Kz pertencia ao segundo escalão, que aparecia como começando em 150 001 Kz | Texto «Acima de 150 000 Kz» e referência visível. Com base 0,19 Kz, abono 0,01 Kz e gratificação de férias 149 999,82 Kz, mostra-se a base exacta de 150 000,0005 Kz e IRT de 12 501 Kz | Fronteiras a ±0,01 Kz e caso subcêntimo no navegador |
| Coerção de entradas e manutenção de resultados após erro | Serviço com `amount: null` era interpretado como 0; salário negativo mantinha os valores anteriores visíveis | Campos WebMCP obrigatórios e valores inválidos rejeitados. A interface assinala o campo e esconde resultados antigos até a entrada voltar a ser válida | Casos inválidos, nulos, casas decimais e navegador |
| A integração só procurava `document.modelContext` e o cálculo directo não activava o painel de salário | Navegador que expunha a API em `navigator` não registava ferramentas. Chamando salário a partir da proposta, permanecia visível o painel da proposta | Registo nos dois formatos disponibilizados pelas versões de Chromium e activação do painel correspondente em cada chamada. Nomes, campos e formatos de saída dos três contratos foram preservados | Chromium nativo, registo alternativo e navegação entre os três modos |
| O workflow Azure removia o ID token da publicação e omitia o token de publicação no fecho de previews | Falha histórica no passo Build And Deploy, com logs arquivados. A configuração de fecho não fornecia token | Restaurados o ID token no upload e o token no fecho, segundo o modelo oficial. O pacote Azure contém os dois ficheiros da aplicação. A causa da falha remota original só pode ser confirmada com um novo log de publicação | Validação sintáctica, montagem do pacote e ensaio de CI sem publicação |

Quando o líquido pedido admite vários salários base exactos, é devolvido o menor. Por exemplo, 141 817 Kz e 154 717 Kz rendem ambos 137 562,49 Kz e o motor devolve 141 817 Kz. Quando o alvo é de 0,01 Kz sem adicionais, o menor salário base inteiro é de 1 Kz e o líquido é de 0,97 Kz. A interface informa o excesso.

## Testes e publicação

- `node --test tests/payroll.test.cjs` executa sete grupos de testes com Node 24 e Python 3.12. A referência em `tests/reference.py` usa `Decimal` e deriva a incidência a partir do bruto e das exclusões. A proposta é verificada por enumeração crescente. A grelha salarial inclui 28 800 combinações e compara bruto, bases, parcelas sujeitas, contribuições, escalão, imposto, líquido e custo patronal.
- `node tests/browser.cjs` usa Playwright e Chromium com suporte WebMCP. As dependências são só de teste. Pode indicar-se o Chromium do sistema em `IRT_CHROMIUM`. Foram verificados 1280, 390, 320 e 280 px, os modos directo, inverso e serviços nos dois sentidos, os erros, o teclado, a tabela e a equivalência de resultados. O WebMCP foi chamado de forma nativa a 1280 e 390 px, e verificaram-se o acesso legado e a ausência da API.
- No início existia apenas o ramo `main` e um workflow versionado de Azure. O workflow gerido do GitHub Pages publicou com sucesso a partir de `main:/`. O URL público devolveu HTTP 200 e o mesmo blob HTML da revisão de referência, `29b61442305023f588307856844e96670f8df04c`. [Aplicação pública](https://proftug4.github.io/simulador_irt/) · [Publicação do GitHub Pages](https://github.com/proftug4/simulador_irt/actions/runs/35652970768)
- O endereço Azure devolve a página inicial genérica do serviço. A execução original do Azure falhou e a API devolveu HTTP 410 para os logs. A configuração alterada foi revista localmente e o workflow independente de testes correu no ramo. A prova de publicação no Azure requer acesso ao recurso ou uma nova execução autorizada. [Endereço Azure](https://yellow-wave-0c7479d10.4.azurestaticapps.net/) · [Execução Azure original](https://github.com/proftug4/simulador_irt/actions/runs/35652303658) · [Configuração oficial Azure](https://learn.microsoft.com/azure/static-web-apps/build-configuration) · [Primeira execução de validação](https://github.com/proftug4/simulador_irt/actions/runs/52581077500)
- A publicação permanece ligada à revisão original da `main`. A pré-visualização da Cloud serve os dois ficheiros do ramo, separadamente do endereço de produção.

## Questões por esclarecer

- Confirmar com o INSS a precisão exigida na folha e na guia, incluindo o momento do arredondamento quando existem vários trabalhadores. O art. 5.º da Lei n.º 11/99 menciona fracções inferiores a 0,10 Kz em pagamentos, liquidações e registos. Falta confirmação institucional da sua aplicação operacional às contribuições, aos pagamentos electrónicos e ao processamento salarial de 2026. O simulador usa cêntimos na estimativa.
- Confirmar com a AGT o momento exacto da aplicação do art. 121.º, n.º 2, nos ficheiros de retenção e a reconciliação de vários pagamentos no mesmo mês. Num serviço de 0,01 Kz, a aplicação literal produz retenção de 1 Kz e um líquido aritmético negativo. A simulação expõe essa consequência e não presume um limiar operativo.
- Confirmar, em casos fora do modelo, a classificação de prestações chamadas «abono» que não sejam a prestação familiar identificada, e as exclusões próprias da função pública, dos regimes contributivos especiais e de outras operações de serviços.

## Segunda fase

A Lei n.º 12/26, de 29 de Dezembro, aprovou o Código do IRPS com entrada em vigor em 1 de Janeiro de 2027. Os arts. 3.º, 5.º e 7.º enquadram a transição, a revogação e a vigência. Para a segunda fase, preservar as ferramentas de 2026 ao seleccionar um motor por regime e data de referência. Modelar as novas bases e modalidades de retenção separadamente, com fontes oficiais e exemplos datados na viragem de ano. Verificar em particular subsídios, categorias e distinção entre retenção e liquidação. `payroll.js` já oferece funções puras, uma configuração identificada por ano e um ponto de entrada comum para cada modo. [Lei n.º 12/26, Diário da República](https://diariodarepublica.gov.ao/dr/i-serie/2026/246/download#page=4)
