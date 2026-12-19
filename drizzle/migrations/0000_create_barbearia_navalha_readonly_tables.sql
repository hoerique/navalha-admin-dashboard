CREATE TABLE public.agendamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  name text NOT NULL,
  service text NOT NULL,
  price numeric(10,2) NOT NULL,
  date date NOT NULL,
  time text NOT NULL CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  status text NOT NULL CHECK (status IN ('ativo', 'cancelado')),
  "criadoEm" bigint NOT NULL,
  "canceladoEm" bigint
);

GRANT SELECT ON public.agendamentos TO anon, authenticated;
GRANT ALL ON public.agendamentos TO service_role;
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura pública de agendamentos" ON public.agendamentos FOR SELECT TO anon, authenticated USING (true);

CREATE INDEX agendamentos_date_time_idx ON public.agendamentos (date, time);
CREATE INDEX agendamentos_status_idx ON public.agendamentos (status);

CREATE TABLE public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL CHECK (phone ~ '^[0-9]+$'),
  name text NOT NULL,
  cancelamentos bigint[] NOT NULL DEFAULT '{}',
  "bloqueadoAte" bigint,
  "criadoEm" bigint NOT NULL
);

GRANT SELECT ON public.clientes TO anon, authenticated;
GRANT ALL ON public.clientes TO service_role;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura pública de clientes" ON public.clientes FOR SELECT TO anon, authenticated USING (true);

CREATE INDEX clientes_name_idx ON public.clientes (name);
CREATE INDEX clientes_bloqueado_ate_idx ON public.clientes ("bloqueadoAte");