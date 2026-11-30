import { z } from 'zod';
import { idReferencia, textoObrigatorio } from '../../lib/schemas-comuns.js';
import { normalizarCpf, cpfValido } from '../../lib/documentos.js';

// O CPF chega na requisição, é validado e convertido em pseudônimo; nunca é gravado nem devolvido.
const cpf = z
  .string({ error: 'cpf é obrigatório.' })
  .transform(normalizarCpf)
  .refine(cpfValido, 'cpf inválido: informe 11 dígitos com dígito verificador correto.');

export const criarColaboradorSchema = z.object({
  contratoId: idReferencia('contratoId'),
  nome: textoObrigatorio('nome', 150),
  cpf,
});

// contratoId não é alterável: o vínculo ao quadro de outro contrato exige novo cadastro.
export const atualizarColaboradorSchema = z
  .object({ nome: textoObrigatorio('nome', 150), cpf })
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo para atualizar (nome ou cpf).');

export const listarColaboradoresSchema = z.object({
  contratoId: idReferencia('contratoId').optional(),
  nome: z.string().trim().min(1).max(150).optional(),
});
