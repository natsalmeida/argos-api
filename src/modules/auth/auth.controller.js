import * as servico from './auth.service.js';

export async function registrar(req, res) {
  res.status(201).json(await servico.registrar(req.validado.body));
}

export async function login(req, res) {
  res.status(200).json(await servico.login(req.validado.body));
}

export async function esqueciSenha(req, res) {
  res.status(200).json(await servico.solicitarRecuperacao(req.validado.body));
}

export async function redefinirSenha(req, res) {
  res.status(200).json(await servico.redefinirSenha(req.validado.body));
}

export function eu(req, res) {
  res.status(200).json(req.usuario);
}
