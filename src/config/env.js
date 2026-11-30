import 'dotenv/config';

function obrigatoria(nome) {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variável de ambiente ${nome} não definida. Crie o .env a partir do .env.example.`);
  }
  return valor;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: obrigatoria('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  cpfHmacKey: obrigatoria('CPF_HMAC_KEY'),
  resetTokenTtlMin: Number(process.env.RESET_TOKEN_TTL_MIN ?? 15),
  exposeResetToken: process.env.EXPOSE_RESET_TOKEN === 'true',
};
