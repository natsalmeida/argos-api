import * as servico from './colaboradores.service.js';

export const criar = async (req, res) => res.status(201).json(await servico.criar(req.validado.body));
export const listar = async (req, res) => res.status(200).json(await servico.listar(req.validado.query));
export const buscar = async (req, res) => res.status(200).json(await servico.buscarPorId(req.validado.params.id));
export const atualizar = async (req, res) =>
  res.status(200).json(await servico.atualizar(req.validado.params.id, req.validado.body));
export const excluir = async (req, res) => res.status(200).json(await servico.excluir(req.validado.params.id));
