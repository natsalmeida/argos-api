import { z } from 'zod';
import { booleanoQuery, idReferencia, textoObrigatorio } from '../../lib/schemas-comuns.js';

export const PERIODICIDADES = ['INICIAL', 'MENSAL_OU_DIARIA', 'ENCERRAMENTO'];
export const ORIGENS = ['EXTRAIDA', 'PADRONIZADA', 'INCLUIDA_PELO_FISCAL'];

const periodicidade = z.enum(PERIODICIDADES, {
  error: `periodicidade deve ser uma de: ${PERIODICIDADES.join(', ')}.`,
});

const fundamento = z.string().trim().max(200, 'fundamento deve ter no máximo 200 caracteres.');

// A origem não é informada pelo cliente: item criado por esta rota é sempre INCLUIDA_PELO_FISCAL
// (US04, critério 3). Itens EXTRAIDA/PADRONIZADA nascem da parametrização (US03), aqui simulada pelo seed.
export const criarObrigacaoSchema = z.object({
  contratoId: idReferencia('contratoId'),
  pecaId: idReferencia('pecaId').nullable().optional(),
  descricao: textoObrigatorio('descricao', 2000),
  periodicidade,
  fundamento: fundamento.nullable().optional(),
  ativa: z.boolean({ error: 'ativa deve ser true ou false.' }).optional(),
});

export const atualizarObrigacaoSchema = z
  .object({
    pecaId: idReferencia('pecaId').nullable(),
    descricao: textoObrigatorio('descricao', 2000),
    periodicidade,
    fundamento: fundamento.nullable(),
    ativa: z.boolean({ error: 'ativa deve ser true ou false.' }),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo para atualizar.');

export const listarObrigacoesSchema = z.object({
  contratoId: idReferencia('contratoId').optional(),
  periodicidade: periodicidade.optional(),
  origem: z.enum(ORIGENS, { error: `origem deve ser uma de: ${ORIGENS.join(', ')}.` }).optional(),
  ativa: booleanoQuery.optional(),
});
