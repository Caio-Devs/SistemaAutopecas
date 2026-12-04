# Teoria da Computação — CarWear

## Objetivo

Aplicar os conceitos de Teoria da Computação ao sistema de gestão de autopeças CarWear, utilizando lógica matemática, formalização de regras de negócio, teoria dos números e criptografia RSA.

## Estrutura dos arquivos

| Arquivo | Responsabilidade |
|---|---|
| regrasNegocio.js | Validação das regras de negócio |
| logicaMatematica.js | Conectivos lógicos e tabelas-verdade |
| teoriaNumeros.js | Operações matemáticas e aritmética modular |
| rsa.js | Criptografia e descriptografia RSA |
| testes.js | Testes automatizados |
| main.js | Menu de demonstração acadêmica |

## Regras implementadas

- RN01 — Validação do cadastro de produtos.
- RN02 — Validação de vendas.
- RN03 — Controle de estoque não negativo.
- RN04 — Simulação de atomicidade das vendas.
- RN05 — Autenticação e autorização conforme middleware real, incluindo senha temporária e permissões individuais.
- RN09 — Recomendação de reposição conforme serviço real.
- RN12 — Serviços sem movimentação de estoque.

## Tecnologias utilizadas

- JavaScript.
- Node.js.
- CommonJS.
- BigInt.
- Node Assert.

## Como executar o programa

Na pasta raiz do projeto, execute:

`node src/teoria-computacao/main.js`

## Como executar os testes

`node src/teoria-computacao/testes.js`

## Resultados dos testes

Execute `node src/teoria-computacao/testes.js` para obter o resultado atualizado. Os 68 testes históricos não incluem os nove novos cenários de RN05 e RN09. A nova execução deve confirmar o resultado.

## Demonstração RSA

- p = 5
- q = 11
- n = 55
- φ(n) = 40
- Chave pública: (55, 3)
- Chave privada: (55, 27)
- Mensagem original: 7
- Mensagem criptografada: 13
- Mensagem recuperada: 7

## Considerações sobre a integração

O módulo acadêmico usa dados simulados e não grava no banco. RN05 reutiliza `src/middlewares/permissoes.js`; RN09 reutiliza `src/services/alertaService.js`. RN02, RN03 e RN04 são demonstradas academicamente e aplicadas no backend em `src/services/vendaService.js`, com transações em `src/config/database.js`. A autenticação real usa bcrypt; RSA é exclusivamente didático. As duas tabelas-verdade consideram os demais controles satisfeitos.
