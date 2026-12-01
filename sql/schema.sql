CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(50) NOT NULL,
  idade INT CHECK (idade IS NULL OR idade >= 0),
  cargo VARCHAR(50) NOT NULL,
  status_conta VARCHAR(10) NOT NULL DEFAULT 'ativo' CHECK (status_conta IN ('ativo', 'inativo')),
  criado_em TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP(0)
);

CREATE TABLE IF NOT EXISTS feedback (
  id_feedback SERIAL PRIMARY KEY,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('positivo', 'construtivo')),
  descricao TEXT NOT NULL,
  fato TEXT,
  data_emissao TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP(0),
  id_emissor INT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  id_receptor INT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT feedback_emissor_diferente CHECK (id_emissor <> id_receptor)
);
