import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';

// Valida o JWT do cabeçalho Authorization: Bearer <token>.
// Além da assinatura e da expiração, confere a versão do token contra o banco:
// a redefinição de senha incrementa tokenVersao e derruba os tokens emitidos antes dela.
export async function autenticar(req, _res, next) {
  const [esquema, token] = (req.headers.authorization ?? '').split(' ');
  if (esquema !== 'Bearer' || !token) {
    throw new HttpError(401, 'Token de acesso ausente. Envie o cabeçalho Authorization: Bearer <token>.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (erro) {
    const mensagem = erro.name === 'TokenExpiredError' ? 'Token de acesso expirado.' : 'Token de acesso inválido.';
    throw new HttpError(401, mensagem);
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, nome: true, email: true, tokenVersao: true },
  });
  if (!usuario || usuario.tokenVersao !== payload.ver) {
    throw new HttpError(401, 'Token de acesso inválido.');
  }

  req.usuario = { id: usuario.id, nome: usuario.nome, email: usuario.email };
  next();
}
