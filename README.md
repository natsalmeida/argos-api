# ARGOS API — Gestão e Fiscalização de Contratos de Mão de Obra Dedicada

**Instituição parceira:** Tribunal Regional Eleitoral do Tocantins (TRE-TO)

API REST do ARGOS, sistema de apoio à fiscalização mensal dos contratos de serviços contínuos com regime de dedicação exclusiva de mão de obra do TRE-TO. Hoje o fiscal confere tudo à mão antes de atestar a nota fiscal (folha de pagamento, FGTS, certidões, quadro de postos), sem instrumento comum e sem registro estruturado. O ARGOS registra o contrato, o quadro de colaboradores e a relação de obrigações de fiscalização, que são a base de comparação das verificações mensais.

Este back-end implementa os itens de maior prioridade do Product Backlog: **US01** (cadastro do contrato), **US02** (quadro de colaboradores) e **US04** (relação de obrigações), além da autenticação. O `schema.prisma` reproduz o modelo lógico completo da Seção 9.3 do documento de planejamento (12 tabelas). As tabelas da conferência mensal, do documento, do achado e do parecer já existem no banco e são populadas pelo seed, mas não têm rotas nesta entrega.

---

## Integrantes e responsabilidades

| Integrante | CRUD | História / Requisito | Rotas |
|---|---|---|---|
| **Lucilia Mendes dos Santos** | Contratos | US01 / RF-01 | `/contratos` |
| **Marciel Gomes Lima Rodrigues** | Colaboradores | US02 / RF-02 | `/colaboradores` |
| **Nathalie Soares Almeida** | Obrigações de fiscalização | US04 / RF-04 | `/obrigacoes` |

Autenticação e recuperação de senha (`/auth`), estrutura do projeto e `schema.prisma`: equipe.

---

## Tecnologias

- **Node.js 20 ou superior** (desenvolvido e testado com Node.js 22 LTS)
- **Express 5**: rotas (erros de handlers assíncronos tratados nativamente)
- **Prisma ORM 6.19** com **SQLite**
- **bcryptjs**: hash de senha
- **jsonwebtoken**: JWT
- **Zod 4**: validação dos dados de entrada
- **dotenv**: variáveis de ambiente

---

## Instalação e execução

```bash
# 1. Clonar o repositório
git clone <URL-DO-REPOSITORIO>
cd argos-api

# 2. Instalar as dependências
npm install

# 3. Criar o .env a partir do .env.example
cp .env.example .env          # Windows (cmd): copy .env.example .env

# 4. Criar o banco e aplicar as migrations
npx prisma migrate dev

# 5. Popular o banco com os dados de teste
npx prisma db seed

# 6. Subir a API
npm run dev
```

A API sobe em **http://localhost:3000**.

Os valores do `.env.example` já funcionam para teste local, sem nenhum ajuste.

**Usuário de teste criado pelo seed:** `fiscal.teste@argos.local` / `Fiscal@2026`. O seed também cria o contrato **24/2026**, com 3 colaboradores fictícios, 4 obrigações e uma competência com parecer gravado. Se o seed for executado novamente, ele não duplica dados.

Para recriar o banco do zero: `npm run prisma:reset` (apaga tudo, reaplica as migrations e roda o seed).

---

## Rotas

Todas as rotas de `/contratos`, `/colaboradores` e `/obrigacoes` exigem o cabeçalho `Authorization: Bearer <token>`, com o token obtido em `POST /auth/login`. Sem token ou com token inválido, a resposta é **401**.

### Autenticação

| Método | URL | Descrição | Token |
|---|---|---|---|
| POST | `/auth/register` | Cadastra usuário (senha gravada com bcrypt) | Não |
| POST | `/auth/login` | Valida e-mail e senha e retorna o JWT | Não |
| POST | `/auth/forgot-password` | Gera token de recuperação com prazo de expiração | Não |
| POST | `/auth/reset-password` | Redefine a senha e invalida o token | Não |
| GET | `/auth/me` | Dados do usuário autenticado | Sim |

```jsonc
// POST /auth/register
{ "nome": "Fiscal Avaliador", "email": "avaliador@argos.local", "senha": "Senha@1234" }

// POST /auth/login
{ "email": "avaliador@argos.local", "senha": "Senha@1234" }

// POST /auth/forgot-password
{ "email": "avaliador@argos.local" }

// POST /auth/reset-password
{ "token": "<64 caracteres hexadecimais>", "novaSenha": "NovaSenha@5678" }
```

A senha deve ter de 8 a 72 caracteres, com ao menos uma letra e um número.

### Contratos (US01) — Lucilia Mendes dos Santos

| Método | URL | Descrição | Token |
|---|---|---|---|
| POST | `/contratos` | Cadastra contrato | Sim |
| GET | `/contratos` | Lista contratos (filtro opcional `?busca=`) | Sim |
| GET | `/contratos/:id` | Busca contrato por id, com totais de colaboradores, obrigações e conferências | Sim |
| PATCH | `/contratos/:id` | Atualiza campos do contrato | Sim |
| DELETE | `/contratos/:id` | Exclui contrato e, em cascata, seu quadro e suas obrigações | Sim |

```json
{
  "numero": "25/2026",
  "objeto": "Serviços contínuos de limpeza com dedicação exclusiva de mão de obra.",
  "razaoSocial": "EMPRESA ILUSTRATIVA DE SERVICOS LTDA",
  "cnpjContratada": "12.ABC.345/01DE-35",
  "cnpjTomador": "05.789.902/0001-72",
  "valorTotal": 850000.50,
  "dataInicio": "2026-12-01",
  "dataTermino": "2027-11-30"
}
```

Regras:

- **CNPJ**: aceita o formato numérico e o alfanumérico (IN RFB nº 2.229/2024, em vigor desde julho de 2026), com ou sem pontuação, e confere o dígito verificador.
- **CNPJ incompleto**: conforme a US01, critério 2, um CNPJ da contratada com menos de 14 caracteres **é aceito**. A resposta traz um aviso em `avisos` e `conferenciaTitularidadeAtiva: false`. Já o CNPJ do tomador precisa ser válido.
- **Vigência**: `dataTermino` deve ser posterior a `dataInicio`. No PATCH, a regra é conferida contra o estado final do registro, e não só contra os campos enviados.
- **Exclusão**: contrato com parecer gravado não pode ser excluído e retorna **409** (RNF-05). É o caso do contrato 24/2026 do seed.

### Colaboradores (US02) — Marciel Gomes Rodrigues

| Método | URL | Descrição | Token |
|---|---|---|---|
| POST | `/colaboradores` | Cadastra colaborador no quadro de um contrato | Sim |
| GET | `/colaboradores` | Lista com `total` e `totalAtivos` (filtros opcionais `?contratoId=` e `?nome=`) | Sim |
| GET | `/colaboradores/:id` | Busca por id, com a alocação vigente | Sim |
| PATCH | `/colaboradores/:id` | Atualiza nome e/ou CPF | Sim |
| DELETE | `/colaboradores/:id` | Exclui colaborador sem histórico | Sim |

```json
{ "contratoId": 2, "nome": "Maria Fictícia de Souza", "cpf": "529.982.247-25" }
```

Regras:

- **CPF (RNF-02 / LGPD)**: o CPF é validado e gravado **apenas** como pseudônimo HMAC-SHA256, cuja chave (`CPF_HMAC_KEY`) fica fora do banco. A API nunca devolve o CPF nem o pseudônimo.
- **Duplicidade**: o mesmo CPF não pode aparecer duas vezes no quadro de um mesmo contrato (**409**).
- **Ativo**: o colaborador é considerado ativo quando tem alocação vigente, isto é, sem data de fim.
- **Exclusão**: colaborador com histórico de alocação ou de achado não é excluído (**409**), para não quebrar a conferência de competências passadas (Seção 9.2).

### Obrigações de fiscalização (US04) — Nathalie Soares Almeida

| Método | URL | Descrição | Token |
|---|---|---|---|
| POST | `/obrigacoes` | Inclui obrigação manualmente | Sim |
| GET | `/obrigacoes` | Lista (filtros opcionais `?contratoId=`, `?periodicidade=`, `?origem=`, `?ativa=`) | Sim |
| GET | `/obrigacoes/:id` | Busca por id | Sim |
| PATCH | `/obrigacoes/:id` | Edita descrição, periodicidade, fundamento, peça ou situação | Sim |
| DELETE | `/obrigacoes/:id` | Exclui item indevido | Sim |

```json
{
  "contratoId": 2,
  "descricao": "Conferir as folhas de ponto de todos os postos antes da atestação.",
  "periodicidade": "MENSAL_OU_DIARIA",
  "fundamento": "Termo de referência",
  "pecaId": null,
  "ativa": true
}
```

Regras:

- **Periodicidade**: `INICIAL`, `MENSAL_OU_DIARIA` ou `ENCERRAMENTO`.
- **Origem**: item criado por esta rota é sempre `INCLUIDA_PELO_FISCAL` (US04, critério 3). Itens `EXTRAIDA` e `PADRONIZADA` vêm da parametrização (US03), que nesta entrega é simulada pelo seed.
- **Alteração pelo fiscal**: ao editar um item `EXTRAIDA` ou `PADRONIZADA`, a API marca `alteradaPeloFiscal: true` (US04, critério 4). Esse campo não é aceito na requisição.
- **Peça contratual**: o `pecaId`, quando informado, deve pertencer ao mesmo contrato.

### Códigos de resposta

| Código | Quando |
|---|---|
| 200 | Consulta, atualização ou exclusão bem-sucedida |
| 201 | Registro criado |
| 400 | Dados inválidos, com a lista `detalhes` indicando campo e mensagem; JSON malformado; token de recuperação inválido, expirado ou já usado |
| 401 | Token ausente, inválido ou expirado; e-mail ou senha incorretos |
| 404 | Registro ou rota inexistente |
| 409 | Conflito: e-mail, número de contrato ou CPF já cadastrado; exclusão recusada por vínculo (parecer gravado, histórico de alocação) |
| 500 | Erro interno, sem expor detalhes |

---

## Roteiro de testes para o tutor

A coleção está em **`docs/argos-api.postman_collection.json`** (Postman Collection v2.1). Ela tem 40 requisições com corpos já preenchidos e testes automáticos de status.

1. Com a API rodando (passos de instalação acima), abra o Postman e use **Import**, selecionando o arquivo `docs/argos-api.postman_collection.json`.
2. A variável `baseUrl` já aponta para `http://localhost:3000`. O **token JWT**, os **ids** criados e o **token de recuperação** são salvos automaticamente nas variáveis da coleção, sem nada a copiar.
3. Execute as pastas **na ordem**, uma requisição por vez ou todas de uma vez pelo **Run collection** (Collection Runner):
   - **0. Autenticação**: cadastrar usuário → login (salva `{{token}}`) → casos de 401, 400 e 409.
   - **1. Contratos**: criar → listar → buscar → atualizar → excluir, com os casos 400, 404 e 409.
   - **2. Colaboradores**: as cinco operações, mais CPF inválido (400), CPF duplicado (409) e busca após exclusão (404).
   - **3. Obrigações**: as cinco operações, mais a edição de item extraído, que demonstra `alteradaPeloFiscal`.
   - **4. Recuperação de senha**: deve ser executada **por último**:
     1. *Solicitar recuperação*: o token volta no campo **`tokenRecuperacao`** da resposta (porque `EXPOSE_RESET_TOKEN=true` no `.env`), também aparece **no console onde a API está rodando** e é salvo em `{{resetToken}}`.
     2. *Redefinir senha* → 200.
     3. *Reusar o mesmo token* → 400 (o token é invalidado após o uso).
     4. *Login com a senha antiga* → 401; *login com a nova* → 200.
     5. *JWT emitido antes da redefinição* → 401 (a redefinição revoga as sessões anteriores).
4. A coleção pode ser executada mais de uma vez sem ajustes: o e-mail do usuário e o número do contrato são gerados a cada execução.

O token de recuperação expira em `RESET_TOKEN_TTL_MIN` minutos (padrão: 15). Só o token mais recente de cada usuário é válido.

---

## Estrutura

```
prisma/
  schema.prisma          # modelo completo (Seção 9.3) + usuário e token de recuperação
  migrations/            # migration inicial, com CHECKs de domínio e gatilhos do parecer (Apêndice B)
  seed.js                # usuário de teste e dados fictícios do contrato 24/2026
src/
  app.js                 # montagem das rotas e middlewares
  server.js              # inicialização
  config/env.js          # leitura e validação das variáveis de ambiente
  lib/                   # Prisma Client, erros HTTP, validação de CPF/CNPJ, pseudonimização
  middlewares/           # autenticação JWT, validação Zod, tratamento de erros
  modules/<recurso>/     # <recurso>.routes.js → .controller.js → .service.js (+ .schemas.js)
docs/
  argos-api.postman_collection.json
```

### Decisões relevantes

- **Restrições no banco, não só na aplicação** (Quadro 9.6): a migration inclui os `CHECK` de domínio (competência `AAAA-MM`, enumerações, vigência, certidão com validade) e os gatilhos que impedem alterar ou excluir parecer gravado. O Prisma não expressa essas restrições no schema, por isso elas foram acrescentadas à mão na migration inicial.
- **Token de recuperação**: gerado com 32 bytes aleatórios. No banco fica apenas o seu SHA-256, então quem tiver acesso ao arquivo do banco não obtém um token utilizável. O uso é marcado com atualização condicional, de modo que duas requisições simultâneas com o mesmo token não passam ambas.
- **Login**: a resposta é a mesma para e-mail inexistente e para senha errada, e o tempo de resposta também é equivalente, para não revelar quais e-mails estão cadastrados.
- **Dados de teste**: os colaboradores e CPFs do seed são fictícios. Não use dados reais de trabalhadores terceirizados neste ambiente (LGPD).
