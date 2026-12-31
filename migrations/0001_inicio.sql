-- Valores em centavos. Horários em milissegundos. Chaves de acesso só entram como resumo SHA-256.
CREATE TABLE cofres (
  id TEXT PRIMARY KEY,
  dono TEXT NOT NULL,
  casa TEXT NOT NULL,
  dest TEXT NOT NULL,
  data TEXT NOT NULL,
  meta INTEGER NOT NULL,
  codigo TEXT NOT NULL UNIQUE,
  pago INTEGER NOT NULL DEFAULT 0,
  versao INTEGER NOT NULL DEFAULT 1,
  origem TEXT NOT NULL DEFAULT '',
  criado INTEGER NOT NULL,
  mexido INTEGER NOT NULL
);
CREATE TABLE pessoas (
  id TEXT PRIMARY KEY,
  cofre TEXT NOT NULL REFERENCES cofres(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  chave TEXT NOT NULL,
  criado INTEGER NOT NULL
);
CREATE INDEX pessoas_cofre ON pessoas(cofre);
CREATE TABLE aportes (
  id TEXT PRIMARY KEY,
  cofre TEXT NOT NULL REFERENCES cofres(id) ON DELETE CASCADE,
  pessoa TEXT NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
  v INTEGER NOT NULL,
  d TEXT NOT NULL,
  criado INTEGER NOT NULL
);
CREATE INDEX aportes_cofre ON aportes(cofre);
CREATE INDEX aportes_pessoa ON aportes(pessoa);
-- Um pedido por clique em "pagar". Fica guardado mesmo se o cofre for apagado, para a contabilidade.
CREATE TABLE pedidos (
  id TEXT PRIMARY KEY,
  cofre TEXT NOT NULL,
  valor INTEGER NOT NULL,
  origem TEXT NOT NULL DEFAULT '',
  pagamento TEXT,
  situacao TEXT NOT NULL DEFAULT 'aberto',
  criado INTEGER NOT NULL
);
CREATE INDEX pedidos_cofre ON pedidos(cofre);
CREATE INDEX cofres_criado ON cofres(criado);
