import { prisma } from '../../lib/prisma.js';
import { HttpError, naoEncontrado } from '../../lib/http-error.js';

const incluirPeca = { peca: { select: { id: true, tipo: true, nomeArquivo: true } } };

const apresentar = (o) => ({
  id: o.id,
  contratoId: o.contratoId,
  descricao: o.descricao,
  periodicidade: o.periodicidade,
  origem: o.origem,
  alteradaPeloFiscal: o.alteradaPeloFiscal,
  fundamento: o.fundamento,
  ativa: o.ativa,
  peca: o.peca ?? null,
});

const invalido = (campo, mensagem) => new HttpError(400, 'Dados de entrada inválidos.', [{ campo, mensagem }]);

async function garantirContrato(contratoId) {
  const contrato = await prisma.contrato.findUnique({ where: { id: contratoId }, select: { id: true } });
  if (!contrato) throw invalido('contratoId', `Contrato ${contratoId} não encontrado.`);
}

// A peça que fundamenta a obrigação tem de pertencer ao mesmo contrato.
async function garantirPeca(pecaId, contratoId) {
  if (pecaId == null) return;
  const peca = await prisma.pecaContratual.findUnique({ where: { id: pecaId }, select: { contratoId: true } });
  if (!peca) throw invalido('pecaId', `Peça contratual ${pecaId} não encontrada.`);
  if (peca.contratoId !== contratoId) throw invalido('pecaId', 'A peça contratual pertence a outro contrato.');
}

export async function criar(dados) {
  await garantirContrato(dados.contratoId);
  await garantirPeca(dados.pecaId, dados.contratoId);

  const obrigacao = await prisma.obrigacao.create({
    data: { ...dados, origem: 'INCLUIDA_PELO_FISCAL', alteradaPeloFiscal: false },
    include: incluirPeca,
  });
  return apresentar(obrigacao);
}

export async function listar(filtros) {
  const obrigacoes = await prisma.obrigacao.findMany({
    where: filtros,
    orderBy: [{ contratoId: 'asc' }, { periodicidade: 'asc' }, { id: 'asc' }],
    include: incluirPeca,
  });
  return { total: obrigacoes.length, dados: obrigacoes.map(apresentar) };
}

export async function buscarPorId(id) {
  const obrigacao = await prisma.obrigacao.findUnique({ where: { id }, include: incluirPeca });
  if (!obrigacao) throw naoEncontrado('Obrigação');
  return apresentar(obrigacao);
}

export async function atualizar(id, dados) {
  const atual = await prisma.obrigacao.findUnique({ where: { id } });
  if (!atual) throw naoEncontrado('Obrigação');
  if ('pecaId' in dados) await garantirPeca(dados.pecaId, atual.contratoId);

  // US04, critério 4: item que veio das peças ou do conjunto padronizado e foi modificado pelo
  // fiscal fica marcado. A origem, sozinha, não preserva essa informação (Seção 9.2).
  const alteradaPeloFiscal = atual.origem !== 'INCLUIDA_PELO_FISCAL' ? true : atual.alteradaPeloFiscal;

  const obrigacao = await prisma.obrigacao.update({
    where: { id },
    data: { ...dados, alteradaPeloFiscal },
    include: incluirPeca,
  });
  return apresentar(obrigacao);
}

export async function excluir(id) {
  const obrigacao = await prisma.obrigacao.findUnique({ where: { id }, select: { id: true } });
  if (!obrigacao) throw naoEncontrado('Obrigação');
  await prisma.obrigacao.delete({ where: { id } });
  return { mensagem: 'Obrigação excluída da relação de fiscalização.' };
}
