// Seed de demonstração. Idempotente: se o usuário de teste já existir, nada é feito.
// Identificação do contrato e das partes: dados públicos (contrato administrativo).
// Valor do contrato, lotações, colaboradores e CPFs: FICTÍCIOS. Não use dados reais de
// trabalhadores terceirizados em ambiente de desenvolvimento (LGPD).
import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import { pseudonimizarCpf } from '../src/lib/pseudonimo.js';

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const data = (s) => new Date(`${s}T00:00:00Z`);

// Completa uma base de 9 dígitos com os dígitos verificadores do CPF (gera CPF fictício válido).
function cpfFicticio(base) {
  const dv = (digitos) => {
    const n = digitos.length + 1;
    const soma = [...digitos].reduce((acc, d, i) => acc + Number(d) * (n - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = dv(base);
  return base + d1 + dv(base + d1);
}

export const USUARIO_TESTE = { email: 'fiscal.teste@argos.local', senha: 'Fiscal@2026' };

async function main() {
  if (await prisma.usuario.findUnique({ where: { email: USUARIO_TESTE.email } })) {
    console.log('Seed já aplicado anteriormente — nada a fazer.');
    return;
  }

  await prisma.usuario.create({
    data: {
      nome: 'Fiscal de Teste',
      email: USUARIO_TESTE.email,
      senhaHash: await bcrypt.hash(USUARIO_TESTE.senha, 10),
    },
  });

  const contrato = await prisma.contrato.create({
    data: {
      numero: '24/2026',
      objeto:
        'Prestação de serviços contínuos de apoio administrativo, com regime de dedicação exclusiva de mão de obra, ' +
        'em postos de Auxiliar Administrativo nas zonas eleitorais.',
      razaoSocial: 'CENTRAL NORTE SERVICOS TERCEIRIZADOS LTDA',
      cnpjContratada: '36990588000115',
      cnpjTomador: '05789902000172',
      valorTotal: '1000000.00', // ilustrativo
      dataInicio: data('2026-07-08'),
      dataTermino: data('2027-07-08'),
    },
  });

  const lotacao = await prisma.lotacao.create({
    data: { contratoId: contrato.id, descricao: 'Zona Eleitoral 14 (sede e posto avançado)', municipio: 'Município ilustrativo' },
  });
  const [posto1, posto2] = await Promise.all([
    prisma.postoTrabalho.create({ data: { lotacaoId: lotacao.id, identificador: 'ZE14-SEDE', cargo: 'Auxiliar Administrativo' } }),
    prisma.postoTrabalho.create({ data: { lotacaoId: lotacao.id, identificador: 'ZE14-PA', cargo: 'Auxiliar Administrativo' } }),
  ]);

  const novoColaborador = (nome, base) =>
    prisma.colaborador.create({
      data: { contratoId: contrato.id, nome, cpfPseudonimo: pseudonimizarCpf(cpfFicticio(base)) },
    });
  const substituido = await novoColaborador('Colaborador Fictício Substituído', '111222333');
  const substituto = await novoColaborador('Colaboradora Fictícia Substituta', '444555666');
  const titular = await novoColaborador('Colaborador Fictício Titular', '777888999');

  // Substituição no meio da vigência: é o caso que a classe Alocação existe para registrar (Seção 9.2).
  await prisma.alocacao.createMany({
    data: [
      { postoId: posto1.id, colaboradorId: substituido.id, dataInicio: data('2026-07-08'), dataFim: data('2026-09-15') },
      { postoId: posto1.id, colaboradorId: substituto.id, dataInicio: data('2026-09-16') },
      { postoId: posto2.id, colaboradorId: titular.id, dataInicio: data('2026-07-08') },
    ],
  });

  const conteudoPeca = Buffer.from('Conteúdo ilustrativo do instrumento contratual (documento público).');
  const peca = await prisma.pecaContratual.create({
    data: {
      contratoId: contrato.id,
      tipo: 'CONTRATO',
      nomeArquivo: 'contrato_24-2026.pdf',
      sha256: sha256(conteudoPeca),
      conteudo: conteudoPeca,
      baseRelacaoVigente: true,
    },
  });

  // Simula o resultado da parametrização (US03): itens extraídos das peças e do conjunto padronizado.
  await prisma.obrigacao.createMany({
    data: [
      {
        contratoId: contrato.id,
        pecaId: peca.id,
        descricao: 'Conferir a apresentação da garantia contratual.',
        periodicidade: 'INICIAL',
        origem: 'EXTRAIDA',
        fundamento: 'Lei nº 14.133/2021, art. 96',
      },
      {
        contratoId: contrato.id,
        pecaId: peca.id,
        descricao:
          'Conferir o pagamento dos salários e o recolhimento do FGTS dos colaboradores, ' +
          'observando que a guia do FGTS se refere à competência anterior (regra N-1).',
        periodicidade: 'MENSAL_OU_DIARIA',
        origem: 'EXTRAIDA',
        fundamento: 'Lei nº 14.133/2021, art. 121, § 3º',
      },
      {
        contratoId: contrato.id,
        descricao: 'Verificar a vigência das certidões de regularidade na data da verificação.',
        periodicidade: 'MENSAL_OU_DIARIA',
        origem: 'PADRONIZADA',
      },
      {
        contratoId: contrato.id,
        descricao: 'Verificar a quitação das verbas rescisórias dos colaboradores no encerramento do contrato.',
        periodicidade: 'ENCERRAMENTO',
        origem: 'PADRONIZADA',
      },
    ],
  });

  // Competência julho/2026 com parecer gravado: torna o contrato não excluível (RNF-05).
  const conferencia = await prisma.conferencia.create({
    data: {
      contratoId: contrato.id,
      competencia: '2026-07',
      dataVerificacao: data('2026-08-10'),
      situacao: 'CONSOLIDADA',
      situacaoGeral: 'APTA_COM_RESSALVAS',
    },
  });
  const documento = await prisma.documento.create({
    data: {
      conferenciaId: conferencia.id,
      tipo: 'CERTIDAO',
      nomeArquivo: 'certidao_federal.pdf',
      sha256: sha256('certidao_federal.pdf ilustrativa'),
      possuiCamadaTexto: true,
      competenciaIdentificada: '2026-07',
      cnpjEmitente: '36990588000115',
      esferaCertidao: 'FEDERAL',
      dataValidade: data('2026-12-31'),
    },
  });
  await prisma.achado.create({
    data: {
      conferenciaId: conferencia.id,
      documentoId: documento.id,
      regra: 'VIGENCIA_CERTIDAO',
      resultado: 'CONFORME',
      gravidade: 'BAIXA',
      descricao: 'Certidão federal vigente na data da verificação.',
    },
  });

  const conteudoParecer = {
    conferenciaId: conferencia.id,
    versao: 1,
    dataVerificacao: '2026-08-10',
    situacao: 'APTA_COM_RESSALVAS',
    fundamentacao: 'Parecer ilustrativo gerado pelo seed.',
    responsavel: 'Fiscal de Teste',
  };
  await prisma.parecer.create({
    data: {
      ...conteudoParecer,
      dataVerificacao: data(conteudoParecer.dataVerificacao),
      sha256: sha256(JSON.stringify(conteudoParecer) + ''), // versão 1: sem elo anterior
      sha256Anterior: null,
    },
  });

  console.log('Seed aplicado.');
  console.log(`  Usuário de teste: ${USUARIO_TESTE.email} / ${USUARIO_TESTE.senha}`);
  console.log(`  Contrato ${contrato.numero} (id ${contrato.id}) com parecer gravado — exclusão recusada (409).`);
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
