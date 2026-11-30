import express from 'express';
import { autenticar } from './middlewares/auth.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { contratosRoutes } from './modules/contratos/contratos.routes.js';
import { colaboradoresRoutes } from './modules/colaboradores/colaboradores.routes.js';
import { obrigacoesRoutes } from './modules/obrigacoes/obrigacoes.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({ api: 'ARGOS — Gestão e Fiscalização de Contratos (TRE-TO)', status: 'ok' });
});

// Rotas públicas
app.use('/auth', authRoutes);

// Rotas protegidas: exigem o JWT obtido em POST /auth/login
app.use('/contratos', autenticar, contratosRoutes);
app.use('/colaboradores', autenticar, colaboradoresRoutes);
app.use('/obrigacoes', autenticar, obrigacoesRoutes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);