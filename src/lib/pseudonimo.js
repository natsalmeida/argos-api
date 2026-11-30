import crypto from 'node:crypto';
import { env } from '../config/env.js';

// RNF-02 / Seção 9.2: o CPF é guardado apenas como HMAC-SHA256 com chave mantida fora do banco.
// Um SHA-256 simples seria reversível por força bruta (há só 10^9 bases de CPF possíveis).
export function pseudonimizarCpf(cpf) {
  return crypto.createHmac('sha256', env.cpfHmacKey).update(cpf).digest('hex');
}
