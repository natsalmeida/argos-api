import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { paramsId } from '../../lib/schemas-comuns.js';
import * as controller from './obrigacoes.controller.js';
import { criarObrigacaoSchema, atualizarObrigacaoSchema, listarObrigacoesSchema } from './obrigacoes.schemas.js';

// US04 / RF-04 — Relação de obrigações de fiscalização. Responsável: ver README.
export const obrigacoesRoutes = Router();

obrigacoesRoutes.post('/', validar({ body: criarObrigacaoSchema }), controller.criar);
obrigacoesRoutes.get('/', validar({ query: listarObrigacoesSchema }), controller.listar);
obrigacoesRoutes.get('/:id', validar({ params: paramsId }), controller.buscar);
obrigacoesRoutes.patch('/:id', validar({ params: paramsId, body: atualizarObrigacaoSchema }), controller.atualizar);
obrigacoesRoutes.delete('/:id', validar({ params: paramsId }), controller.excluir);
