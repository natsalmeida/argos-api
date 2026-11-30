// Valida body, params e query com schemas Zod e expõe o resultado em req.validado.
// (No Express 5, req.query é somente leitura; por isso o resultado não sobrescreve o original.)
export const validar = (schemas) => (req, _res, next) => {
  req.validado = {};
  for (const parte of ['params', 'query', 'body']) {
    if (schemas[parte]) {
      req.validado[parte] = schemas[parte].parse(req[parte] ?? {});
    }
  }
  next();
};
