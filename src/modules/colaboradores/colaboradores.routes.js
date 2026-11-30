import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { paramsId } from '../../lib/schemas-comuns.js';
import * as controller from './colaboradores.controller.js';
import {
  criarColaboradorSchema,
  atualizarColaboradorSchema,
  listarColaboradoresSchema,
} from './colaboradores.schemas.js';

// US02 / RF-02 — Quadro de colaboradores do contrato. Responsável: ver README.
export const colaboradoresRoutes = Router();

colaboradoresRoutes.post('/', validar({ body: criarColaboradorSchema }), controller.criar);
colaboradoresRoutes.get('/', validar({ query: listarColaboradoresSchema }), controller.listar);
colaboradoresRoutes.get('/:id', validar({ params: paramsId }), controller.buscar);
colaboradoresRoutes.patch(
  '/:id',
  validar({ params: paramsId, body: atualizarColaboradorSchema }),
  controller.atualizar,
);
colaboradoresRoutes.delete('/:id', validar({ params: paramsId }), controller.excluir);
