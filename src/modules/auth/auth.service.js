import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';

const CUSTO_BCRYPT = 10;
const sha256 = (texto) => crypto.createHash('sha256').update(texto).digest('hex');
const semSenha = ({ id, nome, email, criadoEm }) => ({ id, nome, email, criadoEm });

// Hash fixo usado quando o e-mail não existe, para que o tempo de resposta do login
// não revele se a conta está cadastrada.
const HASH_FICTICIO = bcrypt.hashSync('senha-ficticia-para-tempo-constante', CUSTO_BCRYPT);

export async function registrar({ nome, email, senha }) {
  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) throw new HttpError(409, 'Já existe usuário cadastrado com este e-mail.');

  const senhaHash = await bcrypt.hash(senha, CUSTO_BCRYPT);
  const usuario = await prisma.usuario.create({ data: { nome, email, senhaHash } });
  return semSenha(usuario);
}

export async function login({ email, senha }) {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  const senhaConfere = await bcrypt.compare(senha, usuario?.senhaHash ?? HASH_FICTICIO);
  if (!usuario || !senhaConfere) throw new HttpError(401, 'E-mail ou senha inválidos.');

  const token = jwt.sign({ sub: String(usuario.id), ver: usuario.tokenVersao }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  return { token, tipo: 'Bearer', expiraEm: env.jwtExpiresIn, usuario: semSenha(usuario) };
}

export async function solicitarRecuperacao({ email }) {
  const resposta = {
    mensagem: 'Se o e-mail estiver cadastrado, um token de recuperação foi gerado e enviado.',
  };

  const usuario = await prisma.usuario.findUnique({ where: { email } });
  if (!usuario) return resposta;

  const token = crypto.randomBytes(32).toString('hex');
  const expiraEm = new Date(Date.now() + env.resetTokenTtlMin * 60 * 1000);

  await prisma.$transaction([
    // Só o token mais recente vale: os pendentes anteriores são invalidados.
    prisma.tokenRecuperacao.updateMany({
      where: { usuarioId: usuario.id, usadoEm: null },
      data: { usadoEm: new Date() },
    }),
    prisma.tokenRecuperacao.create({ data: { usuarioId: usuario.id, tokenHash: sha256(token), expiraEm } }),
  ]);

  // Envio real de e-mail fora do escopo: o token é exibido no console do servidor
  // e, com EXPOSE_RESET_TOKEN=true (apenas desenvolvimento/avaliação), também na resposta.
  console.log(`[recuperação de senha] ${email} → token ${token} (expira em ${expiraEm.toISOString()})`);

  return env.exposeResetToken
    ? { ...resposta, tokenRecuperacao: token, expiraEm: expiraEm.toISOString() }
    : resposta;
}

export async function redefinirSenha({ token, novaSenha }) {
  const registro = await prisma.tokenRecuperacao.findUnique({ where: { tokenHash: sha256(token) } });
  if (!registro || registro.usadoEm || registro.expiraEm <= new Date()) {
    throw new HttpError(400, 'Token de recuperação inválido, expirado ou já utilizado.');
  }

  const senhaHash = await bcrypt.hash(novaSenha, CUSTO_BCRYPT);

  await prisma.$transaction(async (tx) => {
    // Marcação condicional: se duas requisições usarem o mesmo token ao mesmo tempo, só uma passa.
    const { count } = await tx.tokenRecuperacao.updateMany({
      where: { id: registro.id, usadoEm: null },
      data: { usadoEm: new Date() },
    });
    if (count === 0) throw new HttpError(400, 'Token de recuperação inválido, expirado ou já utilizado.');

    await tx.usuario.update({
      where: { id: registro.usuarioId },
      data: { senhaHash, tokenVersao: { increment: 1 } }, // derruba os JWT emitidos antes
    });
  });

  return { mensagem: 'Senha redefinida com sucesso. Faça login com a nova senha.' };
}
