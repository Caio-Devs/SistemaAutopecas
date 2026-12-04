# Backup e restauração (RNF15)

Meta do projeto: perder no máximo 24 horas de dados (RPO) e voltar a funcionar em até 4 horas (RTO).

## Fazer o backup

No terminal (Prompt de Comando ou PowerShell), na pasta onde o MySQL está instalado
(normalmente `C:\Program Files\MySQL\MySQL Server 8.0\bin`):

```
mysqldump -u root -p --single-transaction --routines --triggers --databases autopecas > backup_autopecas_2026-12-03.sql
```

- `--single-transaction`: copia tudo de um mesmo instante sem travar o sistema.
- `--routines --triggers`: inclui as procedures, functions e triggers (sem isso eles se perdem).
- `--databases`: o arquivo já traz o `CREATE DATABASE`.

Pelo Workbench: **Server → Data Export**, marque `autopecas`, marque
**Dump Stored Procedures and Functions** e **Dump Triggers**, escolha **Export to Self-Contained File** e clique em **Start Export**.

## Restaurar

```
mysql -u root -p < backup_autopecas_2026-12-03.sql
```

Pelo Workbench: **Server → Data Import → Import from Self-Contained File**.

## Rotina

| Item | Definição |
|---|---|
| Frequência | Um backup completo por dia, no fim do expediente |
| Onde guardar | Fora do computador do banco (pen drive ou nuvem) |
| Retenção | Últimos 7 backups diários e 1 por mês |
| Teste de restauração | Uma vez por mês, restaurar num banco de teste e abrir o sistema |

## Testar na apresentação

1. Fazer o backup.
2. `DROP DATABASE autopecas;`
3. Restaurar o arquivo.
4. Rodar `SELECT COUNT(*) FROM produtos;` e `SHOW TRIGGERS FROM autopecas;`: está tudo de volta.

O TiDB Cloud (banco do site no Render) faz backup automático. Este procedimento é para o banco local.
