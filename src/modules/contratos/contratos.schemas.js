import { z } from 'zod';
import { dataIso, textoObrigatorio } from '../../lib/schemas-comuns.js';
import { normalizarCnpj, cnpjValido } from '../../lib/documentos.js';

// US01, critério 2: CNPJ da contratada com menos de 14 caracteres é ACEITO, com aviso de que a
// conferência de titularidade ficará inativa. Com 14 caracteres, o dígito verificador é exigido.
const cnpjContratada = z
  .string({ error: 'cnpjContratada é obrigatório.' })
  .transform(normalizarCnpj)
  .refine((v) => v.length >= 1, 'cnpjContratada é obrigatório.')
  .refine((v) => v.length <= 14, 'cnpjContratada deve ter no máximo 14 caracteres (sem pontuação).')
  .refine((v) => /^[A-Z0-9]+$/.test(v), 'cnpjContratada aceita apenas letras maiúsculas e números.')
  .refine((v) => v.length < 14 || cnpjValido(v), 'cnpjContratada com dígito verificador inválido.');

const cnpjTomador = z
  .string({ error: 'cnpjTomador é obrigatório.' })
  .transform(normalizarCnpj)
  .refine(cnpjValido, 'cnpjTomador inválido: informe os 14 caracteres com dígito verificador correto.');

const valorTotal = z
  .union([z.number(), z.string()], { error: 'valorTotal é obrigatório.' })
  .transform((v) => String(v).trim())
  .refine((v) => /^\d{1,12}(\.\d{1,2})?$/.test(v), 'valorTotal deve ser número não negativo com até 2 casas decimais (ex.: 1520000.50).');

const campos = {
  numero: textoObrigatorio('numero', 20),
  objeto: textoObrigatorio('objeto', 2000),
  razaoSocial: textoObrigatorio('razaoSocial', 150),
  cnpjContratada,
  cnpjTomador,
  valorTotal,
  dataInicio: dataIso,
  dataTermino: dataIso,
};

const terminoAposInicio = (d) => !d.dataInicio || !d.dataTermino || d.dataTermino > d.dataInicio;
const mensagemVigencia = { message: 'dataTermino deve ser posterior a dataInicio.', path: ['dataTermino'] };

export const criarContratoSchema = z.object(campos).refine(terminoAposInicio, mensagemVigencia);

export const atualizarContratoSchema = z
  .object(campos)
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo para atualizar.')
  .refine(terminoAposInicio, mensagemVigencia);

export const listarContratosSchema = z.object({
  busca: z.string().trim().min(1).max(150).optional(),
});
