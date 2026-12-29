# Progresso da auditoria — IRT e INSS 2026

## Concluído

- Base remota `main` identificada em `8e94c64e7ce993f0132249e71cfd8cd07c208d94`. Ramo de trabalho `auditoria-irt-2026` aprovado para integração e publicação.
- Confirmadas as regras do OGE, do Código do IRT e da protecção social obrigatória. Verificados o PDF oficial do Anexo I no Ministério das Finanças e o fac-símile INSS do Decreto Presidencial n.º 227/18. A matriz de incidência, a vigência, as regressões e as questões pendentes constam de [AUDITORIA.md](AUDITORIA.md).
- Separado o motor puro de 2026 do HTML. Corrigidos o arredondamento e a contabilidade dos valores intermédios, o cálculo inverso, os serviços e a integração WebMCP.
- Suite integral em Node 24 e Python 3.12 aprovada. Sete grupos de testes, incluindo 28 800 combinações salariais, verificação dos limites de todos os escalões, enumeração independente do cálculo inverso e do serviço e casos extremos e inválidos.
- Chromium 156 aprovado a 1280, 390, 320 e 280 px. Confirmados os três modos, WebMCP nativo em desktop e mobile, o registo legado e o funcionamento da interface sem a API.
- Validação em GitHub Actions aprovada no primeiro commit com o workflow de CI. A configuração Azure foi analisada e corrigida no ramo e o pacote estático foi verificado com os dois ficheiros servidos na pré-visualização da Cloud. [Execução de CI](https://github.com/proftug4/simulador_irt/actions/runs/52581077500)
- O GitHub Pages está configurado em `main:/`, com HTTP 200 e o HTML da revisão de partida. O Azure devolve a página inicial genérica e a falha de publicação anterior já não tem logs disponíveis. [GitHub Pages](https://proftug4.github.io/simulador_irt/) · [Execução do Azure](https://github.com/proftug4/simulador_irt/actions/runs/35652303658)

## Decisões e questões abertas

- Confirmada a aplicação do art. 121.º, n.º 2, do CGT ao IRT apurado em conjugação com os arts. 10.º e 16.º, n.º 2, do Código do IRT. No caso de 100,51 Kz a 6,5%, o imposto de 6,53315 Kz é arredondado para 7,00 Kz e o líquido é 93,51 Kz. Adoptado o arredondamento do INSS ao cêntimo como convenção de simulação, por confirmar operacionalmente junto do INSS. A auditoria regista também a questão dos 0,10 Kz da Lei n.º 11/99 e a aplicação do arredondamento do IRT com vários pagamentos no mês.
- A proposta devolve o menor salário base em Kwanzas inteiros que atinge o alvo. A interface indica quando o líquido o ultrapassa.
- Campos monetários até 1 000 000 000 Kz por entrada, com precisão de cêntimo. O valor exacto da matéria colectável é mantido para seleccionar o escalão.
- INSS e AGT. Continua por verificar a regra operacional de arredondamento contributivo e a agregação das retenções nas guias. Estão documentados os pressupostos de cêntimo para o INSS, de arredondamento por pagamento simulado para o IRT e o limite legal a confirmar em montantes muito pequenos.

## Publicação e reversão

- A produção do GitHub Pages tem como fonte `main:/`. O segundo canal é o recurso Azure Static Web Apps `yellow-wave-0c7479d10`, com upload pelo workflow do repositório.
- A referência de reversão é `8e94c64e7ce993f0132249e71cfd8cd07c208d94`. A reversão do commit de integração com `git revert -m 1 <commit-de-integração>` cria um novo commit que repõe a árvore anterior sem reescrever o histórico. Verificar novamente ambos os endereços após devida publicação. A reversão no Azure depende de autenticação válida no recurso.

## Retoma

1. Ler [AUDITORIA.md](AUDITORIA.md) e rever os resultados de produção antes de qualquer nova alteração.
2. Executar `node --test tests/payroll.test.cjs`, com Python 3.12 disponível.
3. Para repetir o ensaio de publicação, executar `IRT_TEST_URL=<endereço> node tests/browser.cjs` com Playwright e Chromium 156 ou posterior. Verificar que tanto o HTML como `payroll.js` correspondem aos ficheiros da revisão publicada.
