# Aceitação técnica do Optimizador Remuneratório de Angola

A fase 6 fecha a implementação da especificação v0.3 no ramo `feature/optimizador-remuneratorio-v03`, para aceitação pela coordenação. O ponto de partida de produção é `64e129f596c90a5a77b8c964cc1c67cea5b9a803`. Para uma futura integração, registar o SHA completo do commit aprovado que contém este relatório e conferir a CI desse mesmo SHA.

A aplicação estima remuneração pecuniária regular da Categoria A em 2027, com um empregador, base constante, doze meses completos e regime contributivo geral normal ou reformado. O custo anual é o custo salarial directo. A comparação mensal IRT 2026 exige cenário representável e data conhecida. Perfis alternativos, gratificações excepcionais, reestruturações fora das condições declaradas e excessos fiscais em A/T são comparações isoladas. A aplicação não gere contratos, não apura a liquidação definitiva e não autoriza o processamento salarial.

A interpretação R1 é provisória. Continuam por confirmar, entre outros pontos, a imputação do INSS do Natal, o tratamento de gratificações acima de 100% e fraccionadas, a base e isenção em casos excepcionais, a ordem e unidade dos arredondamentos, a aplicação dos limites anuais a pagamentos irregulares e o efeito operacional da remissão do artigo 38.º. A aceitação técnica verifica o comportamento sob pressupostos declarados. A confirmação fiscal oficial, a substância das rubricas e a validade contratual dependem de verificação própria.

## Evidência e coordenação

| Fase | Evidência que sustentou a aceitação pela coordenação |
|---|---|
| 0 | ZIP aprovado, 134 513 bytes e 13 ficheiros, teste de integridade, matriz A01–A17 e execução Python. SHA-256 `1cff080674a74d474f7f55321242113dd38c7dad4c2aa1ae735cb3d6a0ea4ee4`. Ramo isolado e base histórica confirmada. |
| 1 | `41b46c1`. Motores separados, políticas por regime, incidência e protecções do inverso. Referência mensal, comparação histórica e seis contratos WebMCP. CI 52634331209. |
| 2 | `573ffbe`. 38 cenários e 456 linhas anuais coincidentes, com calendários independentes e direitos. CI 52635172222. |
| 3 | `6c2228f`. Enumeração independente, 90 propostas históricas, fronteiras 4D/5D, empates, piloto e cancelamento. CI 52636708084. |
| 4 | `8f514b7`. Entrada autónoma, três modalidades nas duas montagens, execução sem rede após carregamento e preservação da aplicação anterior. CI 52638667061. |
| 5 | `262f53e`. Revalidação independente das correcções C01–C10 e regressão do implementador nas duas montagens. CI 52640471129. |
| 6 | `1bca73c` e fecho documental. Cêntimos na UI e reprodução do pedido exportado. Resultados finais abaixo, para aceitação pela coordenação. |

### Auditoria independente da implementação

Os números seguintes pertencem aos auditores internos e à coordenação. As verificações cobrem conjuntos parcialmente sobrepostos.

- **Matemática.** 20 142 verificações do JSON inicial, 12 000 casos mensais aleatórios confrontados com Python (246 000 verificações), 500 anuais (217 566) e 80 domínios M1/M2/M3 (4 352 admissíveis). Coincidência integral e piloto de 170 pontos Pareto confirmado. Após a fase 5, motores idênticos, agregados exactos e 60 domínios adicionais (577 admissíveis) sem divergência de óptimos, empates ou Pareto.
- **Fiscal.** 38 cenários e 456 linhas anuais, 44 casos mensais, 16 716 campos, 555 verificações de fronteira, 4 000 chamadas históricas e conferência de fontes oficiais. Após a fase 5, confirmou a rejeição dos dois modelos de calendário com declaração omissa, falsa ou fornecida como cadeia de texto e revalidou âmbito, base, fontes e exclusões.
- **Técnica.** 40/40 testes Node e referência mensal, anual e Pareto. Em Node, um caso parcial de 50 000 candidatos sem solução observada levou 32,38 s. Outro caso parcial avaliou 4 472 de 50 001 posições, com 9 997 156 comparações. Após a fase 5, 43/43, corrida após conclusão e paginação preservadas, exportação por clique e JSON em VM, sem transmissão. A descarga do Chromium deu 403 e o binário ficou indisponível para auditoria independente. Os ensaios Chromium registados neste ramo são do implementador. Não houve ensaio em Android físico.

### Tempos e quota observada pela coordenação

| Fase | Modelo e esforço | Duração | Janela de cinco horas | Semanal |
|---|---|---:|---:|---:|
| 0 | GPT-6.3 Astra médio | 152 s | 100 → 96% | 56% estável |
| 1 | GPT-6.3 Astra médio | 582 320 ms | 96 → 80% | 56 → 53% |
| 2 | GPT-6.3 Astra médio | 297 775 ms | 80 → 71% | 53 → 52% |
| 3 | GPT-6.3 Astra médio | 551 553 ms | 71 → 52% | 52 → 49% |
| 4 | GPT-6.3 Astra médio | 669 659 ms | 52 → 30% | 49 → 46% |
| 5 | GPT-6.2 Sol médio | 333 642 ms | 30 → 22% | 46 → 44% |
| 6 | GPT-6.2 Sol médio | Medição a cargo da coordenação | Início 22% | Início 44% |

São valores arredondados da conta, sujeitos a uso concorrente, e não medições de consumo individual. Na auditoria interna não se observou alteração na quota Work/Codex. A quota Dot esteve indisponível.

## Rastreabilidade v0.3

Os originais permanecem na Biblioteca. Os testes do ramo usam casos sintéticos próprios e reconciliação externa com o JSON original em execução local. Errata da descrição da grelha pequena da v0.3. A enumeração confirma 18 combinações e 17 admissíveis, com fronteiras de 9 e 17 em 4D e 5D. A indicação de 27 é textual. Os resultados e os ficheiros originais permanecem intactos.

| ID | Implementação e verificação |
|---|---|
| A01 | `annual.js` e UI. Calendários A/T independentes de 11/12 meses, CSJB a 12 meses, meses e percentagens F/N independentes. Testes anual e Chromium, com coincidência de pagamentos. |
| A02 | `optimiser.js` preserva empates e composições equivalentes. Enumeração pequena, piloto refinado, 90 candidatos históricos, testes de fronteiras 4D/5D e paginação. |
| A03 | `payroll.js` e `irps.js` autónomos, com aritmética genérica comum e `comparison.js` exterior. Testes de dependências e regressão IRT 2026. |
| A04 | R1 e alternativa isolada de INSS de Natal verificadas pela referência mensal. Confirmação oficial pendente. |
| A05 | F/N fixos de 50 a 100% na pesquisa. Comparação directa acima de 100% exige marca excepcional e explicita o perfil. |
| A06 | Arredondamentos, taxas e incidências por regime e operação. Casos de agregação e política empírica histórica em testes e UI. |
| A07 | Direitos, natureza das rubricas, base e pisos declarados. Pesquisa de contrato vigente exige confirmação autónoma de calendário e gratificações. Dois contra-exemplos testados. |
| A08 | Limites A/T mensais e acumulados anuais separados, reinício por exercício e quantificação mensal do excesso na comparação. Caso B 250 000 e A 45 000 Kz verificado. |
| A09 | Fontes e pendências na UI. Estimativa de retenções e delimitação do exercício. Remissão legal e liquidação final reservadas à validação fiscal. |
| A10 | Um empregador e rendimentos ordinários. Incidência diferenciada de prestações testada isoladamente e excluída da pesquisa. |
| A11 | Líquido normal, mínimo ordinário, efectivo e sem gratificação, e alvos rígidos distintos. Testes anuais e mensais nas ausências. |
| A12 | Domínio, passo e âncora por variável, validação de B reconstruído em M1. Inteiros e fracções exactas nos cálculos. UI usa quociente e resto para cêntimos, com arredondamento separado da média. |
| A13 | Estimativa, Worker, refinamento, paginação e cancelamento. Limites de 500 000 visitas, 50 000 avaliações e 10 000 000 comparações. Prefixo parcial explícito, sem garantia global. |
| A14 | Validação estrita de datas, entradas, cêntimos, agregados e perfis. Estado em memória, descarregamento voluntário, respostas antigas isoladas. Regressão de cancelamento tardio no Worker real. |
| A15 | Vigências 2026 e 2027 por data e regras separadas. Factos ambíguos ou retroactivos fora da comparação regular. |
| A16 | M1 bruto fixo, M2 alvo e custo mensal/anual, M3 orçamento. Enumeração independente, testes de saltos, restrições, empates e diferença entre inviabilidade certificada e busca incompleta. |
| A17 | Métricas mensais, anuais, composição e diferenças, divisão por zero apresentada como n/a. Agrupamento exacto. JSON inclui pedido, versão, selecção e referência, cobertura, parâmetros efectivos e contagens do motor. |

## Constatações C01–C10

| ID | Fecho |
|---|---|
| C01 | Declaração obrigatória no motor e interface para calendário e gratificações vigentes, separada da confirmação de reestruturação. Sem declaração, apenas comparação de hipóteses. |
| C02 | Âmbito e elegibilidade declarados, certificação matemática condicionada. |
| C03 | Base positivo obrigatório no domínio. Piso prudencial predefinido distinto do mínimo remuneratório. |
| C04 | Fontes oficiais, vigência e versão, pendências R1 e distinção da observação empírica de IRT histórico. |
| C05 | Exclusão e excesso sujeitos de A/T por mês, incluindo efeito do acumulado. |
| C06 | Cancelamento e limpeza idempotentes. VM e navegador cobrem mensagem tardia depois de concluído. |
| C07 | Exportação local por clique, só selecção e referência. Ensaios sem rede de pedido completo, cinco dimensões, refinamento configurado, limite e parcial. |
| C08 | Conversão estrita dos agregados até inteiro seguro. A UI conserva o cêntimo extremo também na apresentação, incluindo o saldo positivo, o sinal negativo e o zero. |
| C09 | CI unitária. Oráculos e navegador são verificações manuais obrigatórias antes da integração. |
| C10 | Ordenação e filtro recalculados por página. Limitação registada, sem ganho demonstrado que justifique uma cache. |

## Reprodução dos ensaios do implementador

Linux, Node 24.22.3 e Chromium 156.0.8078.79 com Playwright. Usar o JSON privado da v0.3 fora do repositório. `REF` aponta para o ficheiro `results_v03.json` original. Os passos seguintes criam duas montagens descartáveis, uma na raiz e outra sob o caminho de Pages. A cópia segue a lista de ficheiros estáticos Azure da revisão testada.

```sh
set -e
for f in *.js tests/*.cjs; do node --check "$f"; done
node --test tests/*.test.cjs
for f in reference-v03 annual-reference-v03 optimiser-reference-v03; do
  node "tests/$f.cjs" "$REF"
done

site=$(mktemp -d)
mkdir -p "$site/azure" "$site/pages/simulador_irt"
assets=(index.html math_core.js payroll.js irps.js comparison.js optimizador.html optimizador.css optimizador.js annual.js optimiser.js optimiser-worker.js)
cp "${assets[@]}" "$site/azure/"
cp "${assets[@]}" "$site/pages/simulador_irt/"
diff -qr "$site/azure" "$site/pages/simulador_irt"

python3 -m http.server 31910 --bind 127.0.0.1 --directory "$site/azure" &
azure_pid=$!
python3 -m http.server 31911 --bind 127.0.0.1 --directory "$site/pages" &
pages_pid=$!
trap 'kill "$azure_pid" "$pages_pid"' EXIT
export IRT_CHROMIUM=/usr/bin/chromium
for IRT_TEST_URL in http://127.0.0.1:31910/ http://127.0.0.1:31911/simulador_irt/; do
  export IRT_TEST_URL
  for f in optimizador-browser browser annual-browser optimiser-browser; do
    node "tests/$f.cjs"
  done
done
```

O caso extremo M3 fixa B em 200 000 Kz com orçamento de 90 071 992 547 409,91 Kz. O saldo apresentado é exactamente 90 071 989 747 409,91 Kz. O ensaio também verifica zero, uma diferença negativa, valores usuais e a média do piloto de 298 432,33 Kz. A média arredonda ao cêntimo apenas na apresentação, com empates afastados de zero. O JSON conserva os valores monetários em cêntimos inteiros. `request` contém o pedido exacto aceite pelo motor, reproduzível como argumento de `optimiser2027.run` na versão indicada. A exportação inclui o refinamento configurado e os valores efectivos, mesmo quando o limite interrompe antes dessa etapa.

### Resultados da repetição final

| Ensaio | Resultado |
|---|---|
| Sintaxe e testes Node | 43/43 em 17,48 s |
| Oráculo mensal v0.3 | 16 045 campos coincidentes |
| Oráculo anual v0.3 | 38 cenários, 456 linhas, 14 136 campos mensais e 1 216 de resumo coincidentes |
| Oráculo de pesquisa v0.3 | 26 966 campos coincidentes, incluindo 90 candidatos históricos. Piloto com 3 142 avaliações e 170 na fronteira |
| Optimizador em Chromium | 32,95 s Azure e 27,96 s Pages. Quatro larguras e funcionamento sem rede após carregamento |
| Simulador e seis contratos WebMCP | 11,16 s Azure e 11,00 s Pages, incluindo execução sem WebMCP |
| Anual e Worker em Chromium | 3,21/3,58 s Azure e 3,08/3,58 s Pages. Cancelamento activo com 64 avaliações parciais em ambas as montagens |

São tempos de parede do implementador. Os ensaios Chromium usam 1280, 390, 320 e 280 px e não substituem ensaio num dispositivo móvel físico.

## Integração, publicação e reversão propostas

Estas etapas são para uma autorização futura. O resultado desta fase é o ramo candidato.

1. **Fixar a versão aprovada.** Confirmar que `main` aponta para `64e129f596c90a5a77b8c964cc1c67cea5b9a803`, que o ramo candidato aponta para o SHA aprovado e que a CI desse SHA passou. Guardar a lista de ficheiros, hashes e bytes efectivamente servidos em Azure e Pages, os identificadores de publicação e a configuração anterior. Confirmar a etiqueta anotada `v2.0.0` em `2fa59bf54c4047edc87cf20932690838a3b41061`, que resolve para o commit `2b32ca7179584fa710f66ec69513f809db6cc5b2`. Se algum valor divergir, investigar antes de integrar.
2. **Repetir os critérios de aceitação no candidato.** Correr Node, oráculos, Chromium nas duas montagens e validar os seis contratos WebMCP. Ensaiar num dispositivo móvel real se disponível e registar o resultado ou a indisponibilidade. Confirmar os avisos R1, a separação das comparações, a exportação voluntária e a ausência de pedidos externos. Rever a lista de ficheiros copiados pelo Azure e confirmar que os gatilhos são os esperados.
3. **Autorizar e integrar de forma controlada.** Só depois de autorização explícita, escolher uma janela com responsável pela observação e reversão. A abertura, sincronização ou reabertura de PR dirigido a `main` activa Azure. A integração em `main` activa Azure por push, e Pages usa a raiz da `main`. Preservar as etiquetas e registar o SHA resultante de um único merge controlado. Conferir que a árvore estática desse SHA coincide com a do candidato. O acesso inicial ao optimizador é directo por `optimizador.html`. Uma ligação no simulador fica como alteração facultativa, sujeita a autorização própria.
4. **Confirmar a publicação.** Acompanhar as duas publicações até concluir. Em Azure e Pages verificar HTTP, resolução de caminhos relativos, Worker, seis contratos WebMCP e os fluxos de cálculo mensal e optimização. Recolher, por exemplo com `curl -fsS`, os recursos efectivamente servidos nos dois endereços e comparar cada ficheiro com o manifesto do candidato usando `cmp` ou SHA-256. Repetir se houver cache em propagação e investigar se persistir divergência. A publicação só passa com paridade byte a byte, resultados funcionais esperados e etiquetas intactas.
5. **Reverter em caso de regressão.** Erro persistente de publicação, falha de WebMCP, divergência de cálculo ou de bytes, ou falha de privacidade suspendem a aceitação. Usar o artefacto e configuração anteriores arquivados. Se necessário, criar um commit de reversão do merge em `main` que reponha o conteúdo servido de `64e129f` e a configuração de publicação correspondente, preservando histórico e etiquetas. Fazer uma montagem limpa para remover ficheiros novos, incluindo a entrada do optimizador e os seus módulos. Verificar a reversão nos dois destinos por comparação byte a byte com o manifesto anterior e regressão funcional com a suite da revisão anterior e seis contratos. Confirmar que a URL autónoma retirada já não serve a versão revertida. Registar as duas execuções, o SHA da reversão e o motivo.

Os destinos da verificação futura são [Azure](https://yellow-wave-0c7479d10.4.azurestaticapps.net/) e [GitHub Pages](https://proftug4.github.io/simulador_irt/). A consulta de webhooks externos por API teve resposta 403 na preparação. O estado observado no GitHub restringe o plano aos gatilhos e à configuração verificáveis.

## Integração autorizada da v2.1.0

O proprietário aprovou a publicação do candidato `36eb068f9607cd834cd5a2c0a508041347d0b52f` após ensaios em Android de nova contratação, contrato existente e transferência com protecção parcial. A coordenação repetiu os 50 testes Node e os três oráculos e registou 3 600 comparações com os motores publicados. O merge inclui documentação adicional. O manifesto dos 11 recursos do Azure deve coincidir integralmente com o candidato e ser verificado também em Pages.

### Reversão da integração

Usar um checkout limpo. Confirmar que a ponta remota ainda corresponde ao merge da v2.1.0. Se houver alterações posteriores, avaliar a compatibilidade da reversão antes de publicar. A etiqueta estável identifica o código que foi lançado e é preservada, juntamente com as etiquetas históricas.

```bash
git fetch origin main --tags
git switch -c reversao-v2.1.0 origin/main
merge_release=$(git rev-parse 'v2.1.0^{commit}')
test "$(git rev-parse HEAD)" = "$merge_release" || exit 1
git revert -m 1 --no-edit "$merge_release"
git diff --exit-code 64e129f596c90a5a77b8c964cc1c67cea5b9a803 HEAD || exit 1
git push --no-follow-tags origin HEAD:refs/heads/main
```

Antes da criação da etiqueta, usar o SHA do merge publicado no lugar da resolução de `v2.1.0`. A igualdade da árvore repõe a lista Azure anterior e os três recursos de produção. Após o push de reversão, confirmar as duas publicações, comparar `index.html`, `payroll.js` e `irps.js` com a revisão anterior e com os manifestos arquivados, confirmar HTTP 404 em `optimizador.html` e repetir o simulador e os seis contratos. O push normal preserva o histórico e recusa actualizações concorrentes incompatíveis.
