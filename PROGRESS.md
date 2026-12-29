# Progresso da auditoria — IRT e INSS 2026

## Concluído

- Identificada a base `main` em `8e94c64e7ce993f0132249e71cfd8cd07c208d94` e criado o ramo remoto `auditoria-irt-2026`.
- Inventariados o HTML autónomo e o workflow Azure. A execução 35652303658 falhou no passo de publicação, com HTTP 410 na tentativa de recuperar os logs. [Execução de referência](https://github.com/proftug4/simulador_irt/actions/runs/35652303658)
- Confirmados o Anexo I do OGE 2026, os limiares descontínuos e os regimes contributivos geral e de reformados.
- Recuperados pelo conector GitHub os dois ficheiros da revisão original e verificados os hashes dos blobs. O Git HTTPS no terminal está indisponível.

## Pendente

- Fechar a matriz legal de incidência e a decisão de precisão, implementar regressões e validar a interface e WebMCP em navegador.
- Rever a configuração de publicação sem accionar uma publicação.

## Próximo passo

Isolar o motor fiscal e testar a derivação do salário base mínimo em cada escalão com valores monetários discretos.
