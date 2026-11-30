import { z } from 'zod';

export const paramsId = z.object({
  id: z.coerce.number({ error: 'id deve ser numérico.' }).int().positive('id deve ser inteiro positivo.'),
});

// Data no formato AAAA-MM-DD, convertida para Date (UTC, meia-noite).
export const dataIso = z
  .string({ error: 'Informe a data no formato AAAA-MM-DD.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD.')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, 'Data inexistente.')
  .transform((s) => new Date(`${s}T00:00:00Z`));

export const textoObrigatorio = (campo, max) =>
  z
    .string({ error: `${campo} é obrigatório.` })
    .trim()
    .min(1, `${campo} é obrigatório.`)
    .max(max, `${campo} deve ter no máximo ${max} caracteres.`);

export const idReferencia = (campo) =>
  z.coerce.number({ error: `${campo} é obrigatório.` }).int().positive(`${campo} deve ser inteiro positivo.`);

export const booleanoQuery = z.enum(['true', 'false']).transform((v) => v === 'true');

export const formatarData = (d) => (d ? d.toISOString().slice(0, 10) : null);
