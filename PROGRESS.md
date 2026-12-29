# Progresso da auditoria — IRT e INSS 2026

## Concluído

- Identificada a base `main` em `8e94c64e7ce993f0132249e71cfd8cd07c208d94` e criado o ramo remoto `auditoria-irt-2026`.
- Inventariados o HTML autónomo e o workflow Azure. A execução 35652303658 falhou no passo de publicação, com HTTP 410 na tentativa de recuperar os logs. [Execução de referência](https://github.com/proftug4/simulador_irt/actions/runs/35652303658)
- Confirmados o Anexo I do OGE 2026, os limiares descontínuos e os regimes contributivos geral e de reformados.
- Recuperados pelo conector GitHub os dois ficheiros da revisão original e verificados os hashes dos blobs. O Git HTTPS no terminal está indisponível.

## Motor e interface validados

- Separados o motor de 2026, a interface e a referência independente Python.
- Aplicado o arredondamento do IRT por excesso. Para o INSS, usada a convenção de arredondar cada contribuição ao cêntimo mais próximo.
- Corrigida a proposta mínima nos pontos de descontinuidade e nos saltos de arredondamento. Preservadas as três ferramentas WebMCP.
- Passaram 7 grupos de testes Node/Python, incluindo 28 800 combinações salariais. Passaram os três modos em Chromium a 1280, 390, 320 e 280 px, com WebMCP nativo e adaptadores de compatibilidade.

## Pendente

- Concluir o relatório de incidência, regressões e fontes.
- Consolidar e verificar o workflow de validação e a configuração de publicação em Azure.

## Próximo passo

Preservar as alterações de publicação no ramo e confirmar por verificação estática e execução de CI sem publicação.
