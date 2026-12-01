# Teoria da ComputaÃ§Ã£o â€” Gestor Ãgil

## Objetivo

Aplicar os conceitos de Teoria da ComputaÃ§Ã£o ao sistema de gestÃ£o de autopeÃ§as Gestor Ãgil, utilizando lÃ³gica matemÃ¡tica, formalizaÃ§Ã£o de regras de negÃ³cio, teoria dos nÃºmeros e criptografia RSA.

## Estrutura dos arquivos

| Arquivo | Responsabilidade |
|---|---|
| regrasNegocio.js | ValidaÃ§Ã£o das regras de negÃ³cio |
| logicaMatematica.js | Conectivos lÃ³gicos e tabelas-verdade |
| teoriaNumeros.js | OperaÃ§Ãµes matemÃ¡ticas e aritmÃ©tica modular |
| rsa.js | Criptografia e descriptografia RSA |
| testes.js | Testes automatizados |
| main.js | Menu de demonstraÃ§Ã£o acadÃªmica |

## Regras implementadas

- RN01 â€” ValidaÃ§Ã£o do cadastro de produtos.
- RN02 â€” ValidaÃ§Ã£o de vendas.
- RN03 â€” Controle de estoque nÃ£o negativo.
- RN04 â€” SimulaÃ§Ã£o de atomicidade das vendas.
- RN05 â€” AutenticaÃ§Ã£o e autorizaÃ§Ã£o simuladas.
- RN12 â€” ServiÃ§os sem movimentaÃ§Ã£o de estoque.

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

| Categoria | Aprovados | Reprovados |
|---|---:|---:|
| Regras de negÃ³cio | 33 | 0 |
| LÃ³gica matemÃ¡tica | 9 | 0 |
| Teoria dos nÃºmeros | 14 | 0 |
| Criptografia RSA | 12 | 0 |
| Total | 68 | 0 |

Aproveitamento: 100%.

## DemonstraÃ§Ã£o RSA

- p = 5
- q = 11
- n = 55
- Ï†(n) = 40
- Chave pÃºblica: (55, 3)
- Chave privada: (55, 27)
- Mensagem original: 7
- Mensagem criptografada: 13
- Mensagem recuperada: 7

## ConsideraÃ§Ãµes sobre a integraÃ§Ã£o

O mÃ³dulo funciona independentemente do banco de dados, utilizando dados simulados.

As transaÃ§Ãµes reais, a persistÃªncia dos dados e a autenticaÃ§Ã£o deverÃ£o ser integradas posteriormente ao backend e ao banco de dados.

O RSA possui finalidade exclusivamente acadÃªmica, nÃ£o sendo adequado para seguranÃ§a em produÃ§Ã£o.

A integraÃ§Ã£o demonstrativa com o front-end encontra-se em uma branch separada e ainda nÃ£o foi integralmente validada pelo navegador.
