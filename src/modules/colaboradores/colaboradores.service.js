import { prisma } from '../../lib/prisma.js';
import { HttpError, naoEncontrado } from '../../lib/http-error.js';
import { pseudonimizarCpf } from '../../lib/pseudonimo.js';
import { formatarData } from '../../lib/schemas-comuns.js';

// Alocação vigente = sem data de fim. Define se o colaborador está ativo no quadro (US02, critério 3).
const incluirAlocacoes = {
  alocacoes: {
    orderBy: { dataInicio: 'desc' },
    include: { posto: { include: { lotacao: true } } },
  },
};

function apresentar(c) {
  const vigente = c.alocacoes?.find((a) => a.dataFim === null);
  return {
    id: c.id,
    contratoId: c.contratoId,
    nome: c.nome,
    ativo: Boolean(vigente),
    alocacaoVigente: vigente
      ? {
          posto: vigente.posto.identificador,
          cargo: vigente.posto.cargo,
          lotacao: vigente.posto.lotacao.descricao,
          municipio: vigente.posto.lotacao.municipio,
          desde: formatarData(vigente.dataInicio),
        }
      : null,
    // O pseudônimo do CPF não é exposto: continua sendo dado pessoal (LGPD), ainda que não reversível sem a chave.
  };
}

async function garantirContrato(contratoId) {
  const contrato = await prisma.contrato.findUnique({ where: { id: contratoId }, select: { id: true } });
  if (!contrato) {
    throw new HttpError(400, 'Dados de entrada inválidos.', [
      { campo: 'contratoId', mensagem: `Contrato ${contratoId} não encontrado.` },
    ]);
  }
}

async function garantirCpfLivre(contratoId, cpfPseudonimo, idAtual) {
  const existente = await prisma.colaborador.findUnique({
    where: { contratoId_cpfPseudonimo: { contratoId, cpfPseudonimo } },
    select: { id: true },
  });
  if (existente && existente.id !== idAtual) {
    throw new HttpError(409, 'CPF já cadastrado no quadro deste contrato.');
  }
}

export async function criar({ contratoId, nome, cpf }) {
  await garantirContrato(contratoId);
  const cpfPseudonimo = pseudonimizarCpf(cpf);
  await garantirCpfLivre(contratoId, cpfPseudonimo);

  const colaborador = await prisma.colaborador.create({
    data: { contratoId, nome, cpfPseudonimo },
    include: incluirAlocacoes,
  });
  return apresentar(colaborador);
}

export async function listar({ contratoId, nome }) {
  const where = {
    ...(contratoId && { contratoId }),
    ...(nome && { nome: { contains: nome } }),
  };
  const colaboradores = await prisma.colaborador.findMany({
    where,
    orderBy: [{ contratoId: 'asc' }, { nome: 'asc' }],
    include: incluirAlocacoes,
  });
  const dados = colaboradores.map(apresentar);
  return { total: dados.length, totalAtivos: dados.filter((c) => c.ativo).length, dados };
}

export async function buscarPorId(id) {
  const colaborador = await prisma.colaborador.findUnique({ where: { id }, include: incluirAlocacoes });
  if (!colaborador) throw naoEncontrado('Colaborador');
  return apresentar(colaborador);
}

export async function atualizar(id, { nome, cpf }) {
  const atual = await prisma.colaborador.findUnique({ where: { id } });
  if (!atual) throw naoEncontrado('Colaborador');

  const data = { ...(nome && { nome }) };
  if (cpf) {
    data.cpfPseudonimo = pseudonimizarCpf(cpf);
    await garantirCpfLivre(atual.contratoId, data.cpfPseudonimo, id);
  }

  const colaborador = await prisma.colaborador.update({ where: { id }, data, include: incluirAlocacoes });
  return apresentar(colaborador);
}

export async function excluir(id) {
  const colaborador = await prisma.colaborador.findUnique({
    where: { id },
    include: { _count: { select: { alocacoes: true, achados: true } } },
  });
  if (!colaborador) throw naoEncontrado('Colaborador');

  // Colaborador com histórico de alocação ou achado de conferência não é apagado:
  // a exclusão faria a conferência de competências passadas perder a referência (Seção 9.2).
  const { alocacoes, achados } = colaborador._count;
  if (alocacoes > 0 || achados > 0) {
    throw new HttpError(
      409,
      `Colaborador possui histórico (${alocacoes} alocação(ões), ${achados} achado(s)) e não pode ser excluído. ` +
        'Encerre a alocação vigente em vez de excluir o cadastro.',
    );
  }

  await prisma.colaborador.delete({ where: { id } });
  return { mensagem: 'Colaborador excluído do quadro.' };
}
