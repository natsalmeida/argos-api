import { prisma } from '../../lib/prisma.js';
import { HttpError, naoEncontrado } from '../../lib/http-error.js';
import { cnpjValido } from '../../lib/documentos.js';
import { formatarData } from '../../lib/schemas-comuns.js';

const contagens = { _count: { select: { colaboradores: true, obrigacoes: true, conferencias: true } } };

function apresentar(c) {
  return {
    id: c.id,
    numero: c.numero,
    objeto: c.objeto,
    razaoSocial: c.razaoSocial,
    cnpjContratada: c.cnpjContratada,
    cnpjTomador: c.cnpjTomador,
    valorTotal: c.valorTotal.toFixed(2),
    dataInicio: formatarData(c.dataInicio),
    dataTermino: formatarData(c.dataTermino),
    conferenciaTitularidadeAtiva: cnpjValido(c.cnpjContratada),
    ...(c._count && { totais: c._count }),
  };
}

function avisos(c) {
  return cnpjValido(c.cnpjContratada)
    ? []
    : ['CNPJ da contratada não tem 14 caracteres: a conferência de titularidade dos documentos ficará inativa (US01).'];
}

async function garantirNumeroLivre(numero, idAtual) {
  const existente = await prisma.contrato.findUnique({ where: { numero } });
  if (existente && existente.id !== idAtual) {
    throw new HttpError(409, `Já existe contrato cadastrado com o número ${numero}.`);
  }
}

export async function criar(dados) {
  await garantirNumeroLivre(dados.numero);
  const contrato = await prisma.contrato.create({ data: dados });
  return { ...apresentar(contrato), avisos: avisos(contrato) };
}

export async function listar({ busca }) {
  const where = busca ? { OR: [{ numero: { contains: busca } }, { razaoSocial: { contains: busca } }] } : {};
  const contratos = await prisma.contrato.findMany({ where, orderBy: { id: 'asc' }, include: contagens });
  return { total: contratos.length, dados: contratos.map(apresentar) };
}

export async function buscarPorId(id) {
  const contrato = await prisma.contrato.findUnique({ where: { id }, include: contagens });
  if (!contrato) throw naoEncontrado('Contrato');
  return apresentar(contrato);
}

export async function atualizar(id, dados) {
  const atual = await prisma.contrato.findUnique({ where: { id } });
  if (!atual) throw naoEncontrado('Contrato');

  // A vigência é validada contra o estado resultante, não só contra os campos enviados.
  const inicio = dados.dataInicio ?? atual.dataInicio;
  const termino = dados.dataTermino ?? atual.dataTermino;
  if (termino <= inicio) {
    throw new HttpError(400, 'Dados de entrada inválidos.', [
      { campo: 'dataTermino', mensagem: 'dataTermino deve ser posterior a dataInicio.' },
    ]);
  }
  if (dados.numero) await garantirNumeroLivre(dados.numero, id);

  const contrato = await prisma.contrato.update({ where: { id }, data: dados });
  return { ...apresentar(contrato), avisos: avisos(contrato) };
}

export async function excluir(id) {
  const contrato = await prisma.contrato.findUnique({
    where: { id },
    include: { conferencias: { select: { _count: { select: { pareceres: true } } } } },
  });
  if (!contrato) throw naoEncontrado('Contrato');

  // RNF-05 / Quadro 9.6: contrato com parecer gravado não pode ser excluído.
  // O banco também recusa (FK sem cascata em parecer); a checagem aqui só dá a mensagem certa.
  const pareceres = contrato.conferencias.reduce((t, c) => t + c._count.pareceres, 0);
  if (pareceres > 0) {
    throw new HttpError(
      409,
      `Contrato ${contrato.numero} possui ${pareceres} parecer(es) gravado(s) e não pode ser excluído (RNF-05).`,
    );
  }

  await prisma.contrato.delete({ where: { id } });
  return { mensagem: `Contrato ${contrato.numero} excluído, com seu quadro de colaboradores e obrigações.` };
}
