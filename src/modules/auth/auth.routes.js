import { Router } from 'express';
import { validar } from '../../middlewares/validar.js';
import { autenticar } from '../../middlewares/auth.js';
import * as controller from './auth.controller.js';
import { registrarSchema, loginSchema, esqueciSenhaSchema, redefinirSenhaSchema } from './auth.schemas.js';

export const authRoutes = Router();

authRoutes.post('/register', validar({ body: registrarSchema }), controller.registrar);
authRoutes.post('/login', validar({ body: loginSchema }), controller.login);
authRoutes.post('/forgot-password', validar({ body: esqueciSenhaSchema }), controller.esqueciSenha);
authRoutes.post('/reset-password', validar({ body: redefinirSenhaSchema }), controller.redefinirSenha);
authRoutes.get('/me', autenticar, controller.eu);
