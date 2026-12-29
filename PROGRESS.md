# Progresso da auditoria — IRT e INSS 2026

## Concluído

- Base remota `main` identificada em `8e94c64e7ce993f0132249e71cfd8cd07c208d94`. Ramo `auditoria-irt-2026` integrado em `main` pelo commit `8e90db954c9e8a6f25235e37ecd3100a95db3d1b` e publicado com a etiqueta anotada `irt-2026-v1.0.0`.
- Confirmadas as regras do OGE, do Código do IRT e da protecção social obrigatória. Verificados o PDF oficial do Anexo I no Ministério das Finanças e o fac-símile INSS do Decreto Presidencial n.º 227/18. A matriz de incidência, a vigência, as regressões e as questões pendentes constam de [AUDITORIA.md](AUDITORIA.md).
- Separado o motor puro de 2026 do HTML. Corrigidos o arredondamento e a contabilidade dos valores intermédios, o cálculo inverso, os serviços e a integração WebMCP.
- Suite integral em Node 24 e Python 3.12 aprovada. Sete grupos de testes, incluindo 28 800 combinações salariais, verificação dos limites de todos os escalões, enumeração independente do cálculo inverso e do serviço e casos extremos e inválidos.
- Chromium 156 aprovado a 1280, 390, 320 e 280 px. Confirmados os três modos, WebMCP nativo em desktop e mobile, o registo legado e o funcionamento da interface sem a API.
- Validação em GitHub Actions aprovada tanto na `main` como na etiqueta. [CI da main](https://github.com/proftug4/simulador_irt/actions/runs/52583191606) · [CI da etiqueta](https://github.com/proftug4/simulador_irt/actions/runs/52583192684)
- GitHub Pages e Azure publicaram a versão consolidada. Os dois endereços serviram o HTML e o motor exactos da etiqueta, verificados byte a byte. O Chromium repetiu a suite completa nos dois endereços públicos. [GitHub Pages](https://proftug4.github.io/simulador_irt/) · [Azure](https://yellow-wave-0c7479d10.4.azurestaticapps.net/)

## Decisões e questões abertas

- Confirmada a aplicação do art. 121.º, n.º 2, do CGT ao IRT apurado em conjugação com os arts. 10.º e 16.º, n.º 2, do Código do IRT. No caso de 100,51 Kz a 6,5%, o imposto de 6,53315 Kz é arredondado para 7,00 Kz e o líquido é 93,51 Kz. Adoptado o arredondamento do INSS ao cêntimo como convenção de simulação, por confirmar operacionalmente junto do INSS. A auditoria regista também a questão dos 0,10 Kz da Lei n.º 11/99 e a aplicação do arredondamento do IRT com vários pagamentos no mês.
- A proposta devolve o menor salário base em Kwanzas inteiros que atinge o alvo. A interface indica quando o líquido o ultrapassa.
- Campos monetários até 1 000 000 000 Kz por entrada, com precisão de cêntimo. O valor exacto da matéria colectável é mantido para seleccionar o escalão.
- INSS e AGT. Continua por verificar a regra operacional de arredondamento contributivo e a agregação das retenções nas guias. Estão documentados os pressupostos de cêntimo para o INSS, de arredondamento por pagamento simulado para o IRT e o limite legal a confirmar em montantes muito pequenos.

## Publicação e reversão

- GitHub Pages publicou a partir de `main:/`. O Azure publicou o pacote estático com o HTML e o motor no recurso `yellow-wave-0c7479d10`. Os dois workflows concluíram com sucesso. [GitHub Pages](https://github.com/proftug4/simulador_irt/actions/runs/52583190238) · [Azure](https://github.com/proftug4/simulador_irt/actions/runs/52583191766)
- Antes da integração, o Azure apresentava a página inicial genérica e a execução anterior tinha falhado com os logs já arquivados. A nova execução e a verificação pública confirmaram o restabelecimento da publicação. O GitHub Pages ainda serviu a revisão anterior enquanto o novo workflow corria e passou depois a servir a consolidação. [Execução Azure anterior](https://github.com/proftug4/simulador_irt/actions/runs/35652303658)
- A referência anterior é `8e94c64e7ce993f0132249e71cfd8cd07c208d94`. Numa cópia descartável, `git revert --no-commit -m 1 8e90db9` sobre o commit de integração repôs exactamente a árvore anterior.
- Para reverter só a aplicação nos dois canais, criar um novo commit na `main` com `git restore --source=8e94c64 -- index.html`, mantendo os workflows actuais e o `payroll.js` no pacote Azure. O HTML anterior é autónomo. O restauro do ficheiro e a montagem do pacote foram ensaiados localmente. A produção ficou na versão consolidada. Após uma reversão real, comparar o HTML servido por ambos os endereços com o blob anterior `29b61442305023f588307856844e96670f8df04c`.

## Retoma

1. Ler [AUDITORIA.md](AUDITORIA.md) e rever os resultados de produção antes de qualquer nova alteração.
2. Executar `node --test tests/payroll.test.cjs`, com Python 3.12 disponível.
3. Para repetir o ensaio de publicação, executar `IRT_TEST_URL=<endereço> node tests/browser.cjs` com Playwright e Chromium 156 ou posterior. Verificar que tanto o HTML como `payroll.js` correspondem aos ficheiros da revisão publicada.
