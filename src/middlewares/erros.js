import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { HttpError } from '../lib/http-error.js';

export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota ${req.method} ${req.originalUrl} não encontrada.` });
}

// eslint-disable-next-line no-unused-vars
export function tratarErros(erro, req, res, _next) {
  if (erro instanceof ZodError) {
    return res.status(400).json({
      erro: 'Dados de entrada inválidos.',
      detalhes: erro.issues.map((i) => ({ campo: i.path.join('.') || '(corpo)', mensagem: i.message })),
    });
  }

  if (erro instanceof HttpError) {
    return res.status(erro.status).json({ erro: erro.message, ...(erro.detalhes && { detalhes: erro.detalhes }) });
  }

  if (erro?.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Corpo da requisição não é um JSON válido.' });
  }

  if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    if (erro.code === 'P2002') {
      const campos = [].concat(erro.meta?.target ?? []).join(', ');
      return res.status(409).json({ erro: `Já existe registro com o mesmo valor em: ${campos || 'campo único'}.` });
    }
    if (erro.code === 'P2025') {
      return res.status(404).json({ erro: 'Registro não encontrado.' });
    }
    if (erro.code === 'P2003') {
      return res.status(409).json({
        erro: 'Operação recusada: o registro está vinculado a outros registros que não podem ser excluídos.',
      });
    }
  }

  // Restrições do banco (CHECK e gatilhos do parecer — Apêndice B).
  const mensagemBanco = String(erro?.message ?? '');
  if (/FOREIGN KEY constraint failed/i.test(mensagemBanco)) {
    return res.status(409).json({
      erro: 'Operação recusada: o registro está vinculado a outros registros que não podem ser excluídos.',
    });
  }
  if (/parecer gravado não pode/i.test(mensagemBanco)) {
    return res.status(409).json({ erro: 'Operação recusada: parecer gravado não pode ser alterado nem excluído.' });
  }
  if (/CHECK constraint failed/i.test(mensagemBanco)) {
    return res.status(400).json({ erro: 'Dados recusados por restrição de integridade do banco.' });
  }

  console.error(erro);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
}
