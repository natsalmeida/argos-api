-- ARGOS — migration inicial gerada pelo Prisma e complementada à mão com as restrições do
-- Apêndice B que o schema.prisma não expressa (CHECK de domínio e gatilhos do parecer).

-- CreateTable
CREATE TABLE "usuario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "token_versao" INTEGER NOT NULL DEFAULT 0,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "token_recuperacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "usuario_id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expira_em" DATETIME NOT NULL,
    "usado_em" DATETIME,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "token_recuperacao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "contrato" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "numero" TEXT NOT NULL,
    "objeto" TEXT NOT NULL,
    "razao_social" TEXT NOT NULL,
    "cnpj_contratada" TEXT NOT NULL,
    "cnpj_tomador" TEXT NOT NULL,
    "valor_total" DECIMAL NOT NULL,
    "data_inicio" DATETIME NOT NULL,
    "data_termino" DATETIME NOT NULL,
    CHECK ("valor_total" >= 0),
    CHECK ("data_termino" > "data_inicio"),
    CHECK (length("cnpj_contratada") BETWEEN 1 AND 14),
    CHECK (length("cnpj_tomador") = 14)
);

-- CreateTable
CREATE TABLE "lotacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contrato_id" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "municipio" TEXT NOT NULL,
    CONSTRAINT "lotacao_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "posto_trabalho" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "lotacao_id" INTEGER NOT NULL,
    "identificador" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    CONSTRAINT "posto_trabalho_lotacao_id_fkey" FOREIGN KEY ("lotacao_id") REFERENCES "lotacao" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "colaborador" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contrato_id" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf_pseudonimo" TEXT NOT NULL,
    CONSTRAINT "colaborador_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "alocacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "posto_id" INTEGER NOT NULL,
    "colaborador_id" INTEGER NOT NULL,
    "data_inicio" DATETIME NOT NULL,
    "data_fim" DATETIME,
    CONSTRAINT "alocacao_posto_id_fkey" FOREIGN KEY ("posto_id") REFERENCES "posto_trabalho" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "alocacao_colaborador_id_fkey" FOREIGN KEY ("colaborador_id") REFERENCES "colaborador" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CHECK ("data_fim" IS NULL OR "data_fim" >= "data_inicio")
);

-- CreateTable
CREATE TABLE "peca_contratual" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contrato_id" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "nome_arquivo" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "conteudo" BLOB NOT NULL,
    "base_relacao_vigente" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "peca_contratual_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CHECK ("tipo" IN ('CONTRATO','ADITIVO','TERMO_REFERENCIA','EDITAL','PORTARIA','LEGISLACAO'))
);

-- CreateTable
CREATE TABLE "obrigacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contrato_id" INTEGER NOT NULL,
    "peca_id" INTEGER,
    "descricao" TEXT NOT NULL,
    "periodicidade" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "alterada_pelo_fiscal" BOOLEAN NOT NULL DEFAULT false,
    "fundamento" TEXT,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "obrigacao_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "obrigacao_peca_id_fkey" FOREIGN KEY ("peca_id") REFERENCES "peca_contratual" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CHECK ("periodicidade" IN ('INICIAL','MENSAL_OU_DIARIA','ENCERRAMENTO')),
    CHECK ("origem" IN ('EXTRAIDA','PADRONIZADA','INCLUIDA_PELO_FISCAL'))
);

-- CreateTable
CREATE TABLE "conferencia" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contrato_id" INTEGER NOT NULL,
    "competencia" TEXT NOT NULL,
    "data_verificacao" DATETIME NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'ABERTA',
    "situacao_geral" TEXT,
    CONSTRAINT "conferencia_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CHECK ("competencia" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
    CHECK ("situacao" IN ('ABERTA','CONSOLIDADA','CONCLUIDA')),
    CHECK ("situacao_geral" IN ('APTA','APTA_COM_RESSALVAS','PENDENCIAS_IMPEDEM_ATESTACAO')),
    CHECK ("situacao" = 'ABERTA' OR "situacao_geral" IS NOT NULL)
);

-- CreateTable
CREATE TABLE "documento" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "conferencia_id" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "nome_arquivo" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "possui_camada_texto" BOOLEAN NOT NULL,
    "competencia_identificada" TEXT,
    "cnpj_emitente" TEXT,
    "esfera_certidao" TEXT,
    "data_validade" DATETIME,
    CONSTRAINT "documento_conferencia_id_fkey" FOREIGN KEY ("conferencia_id") REFERENCES "conferencia" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CHECK ("tipo" <> 'CERTIDAO' OR ("esfera_certidao" IS NOT NULL AND "data_validade" IS NOT NULL))
);

-- CreateTable
CREATE TABLE "achado" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "conferencia_id" INTEGER NOT NULL,
    "documento_id" INTEGER,
    "colaborador_id" INTEGER,
    "regra" TEXT NOT NULL,
    "resultado" TEXT NOT NULL,
    "gravidade" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    CONSTRAINT "achado_conferencia_id_fkey" FOREIGN KEY ("conferencia_id") REFERENCES "conferencia" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "achado_documento_id_fkey" FOREIGN KEY ("documento_id") REFERENCES "documento" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "achado_colaborador_id_fkey" FOREIGN KEY ("colaborador_id") REFERENCES "colaborador" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CHECK ("resultado" IN ('CONFORME','DIVERGENTE','INCONCLUSIVO','NAO_LIDO')),
    CHECK ("gravidade" IN ('ALTA','MEDIA','BAIXA'))
);

-- CreateTable
CREATE TABLE "parecer" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "conferencia_id" INTEGER NOT NULL,
    "versao" INTEGER NOT NULL,
    "registrado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_verificacao" DATETIME NOT NULL,
    "situacao" TEXT NOT NULL,
    "fundamentacao" TEXT NOT NULL,
    "responsavel" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "sha256_anterior" TEXT,
    CONSTRAINT "parecer_conferencia_id_fkey" FOREIGN KEY ("conferencia_id") REFERENCES "conferencia" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CHECK ("versao" >= 1),
    CHECK ("situacao" IN ('APTA','APTA_COM_RESSALVAS','PENDENCIAS_IMPEDEM_ATESTACAO')),
    CHECK (("versao" = 1) = ("sha256_anterior" IS NULL))
);

-- CreateTable
CREATE TABLE "notificacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "parecer_id" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "gerada_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notificacao_parecer_id_fkey" FOREIGN KEY ("parecer_id") REFERENCES "parecer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "token_recuperacao_token_hash_key" ON "token_recuperacao"("token_hash");

-- CreateIndex
CREATE INDEX "token_recuperacao_usuario_id_idx" ON "token_recuperacao"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "contrato_numero_key" ON "contrato"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "posto_trabalho_lotacao_id_identificador_key" ON "posto_trabalho"("lotacao_id", "identificador");

-- CreateIndex
CREATE UNIQUE INDEX "colaborador_contrato_id_cpf_pseudonimo_key" ON "colaborador"("contrato_id", "cpf_pseudonimo");

-- CreateIndex
CREATE INDEX "ix_alocacao_posto" ON "alocacao"("posto_id");

-- CreateIndex
CREATE UNIQUE INDEX "peca_contratual_contrato_id_sha256_key" ON "peca_contratual"("contrato_id", "sha256");

-- CreateIndex
CREATE UNIQUE INDEX "conferencia_contrato_id_competencia_key" ON "conferencia"("contrato_id", "competencia");

-- CreateIndex
CREATE INDEX "ix_documento_conferencia" ON "documento"("conferencia_id");

-- CreateIndex
CREATE INDEX "ix_achado_conferencia" ON "achado"("conferencia_id");

-- CreateIndex
CREATE UNIQUE INDEX "parecer_conferencia_id_versao_key" ON "parecer"("conferencia_id", "versao");

-- CreateIndex
CREATE UNIQUE INDEX "notificacao_parecer_id_key" ON "notificacao"("parecer_id");

-- RNF-05: parecer gravado nunca é alterado nem excluído; nova gravação gera nova versão.
CREATE TRIGGER "parecer_sem_alteracao" BEFORE UPDATE ON "parecer"
BEGIN SELECT RAISE(ABORT, 'parecer gravado não pode ser alterado; registre nova versão'); END;

CREATE TRIGGER "parecer_sem_exclusao" BEFORE DELETE ON "parecer"
BEGIN SELECT RAISE(ABORT, 'parecer gravado não pode ser excluído'); END;
