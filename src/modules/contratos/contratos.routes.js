import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { paramsId } from '../../lib/schemas-comuns.js';
import * as controller from './contratos.controller.js';
import { criarContratoSchema, atualizarContratoSchema, listarContratosSchema } from './contratos.schemas.js';

// US01 / RF-01 — Cadastro do contrato. Responsável: ver README.
export const contratosRoutes = Router();

contratosRoutes.post('/', validar({ body: criarContratoSchema }), controller.criar);
contratosRoutes.get('/', validar({ query: listarContratosSchema }), controller.listar);
contratosRoutes.get('/:id', validar({ params: paramsId }), controller.buscar);
contratosRoutes.patch('/:id', validar({ params: paramsId, body: atualizarContratoSchema }), controller.atualizar);
contratosRoutes.delete('/:id', validar({ params: paramsId }), controller.excluir);
