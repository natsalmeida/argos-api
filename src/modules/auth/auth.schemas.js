import { z } from 'zod';

const email = z
  .string({ error: 'email é obrigatório.' })
  .trim()
  .toLowerCase()
  .pipe(z.email('email em formato inválido.'));

const senha = (campo) =>
  z
    .string({ error: `${campo} é obrigatória.` })
    .min(8, `${campo} deve ter ao menos 8 caracteres.`)
    .max(72, `${campo} deve ter no máximo 72 caracteres.`) // limite efetivo do bcrypt
    .regex(/[A-Za-z]/, `${campo} deve conter ao menos uma letra.`)
    .regex(/\d/, `${campo} deve conter ao menos um número.`);

export const registrarSchema = z.object({
  nome: z.string({ error: 'nome é obrigatório.' }).trim().min(3, 'nome deve ter ao menos 3 caracteres.').max(100),
  email,
  senha: senha('senha'),
});

export const loginSchema = z.object({
  email,
  senha: z.string({ error: 'senha é obrigatória.' }).min(1, 'senha é obrigatória.'),
});

export const esqueciSenhaSchema = z.object({ email });

export const redefinirSenhaSchema = z.object({
  token: z.string({ error: 'token é obrigatório.' }).regex(/^[a-f0-9]{64}$/, 'token em formato inválido.'),
  novaSenha: senha('novaSenha'),
});
