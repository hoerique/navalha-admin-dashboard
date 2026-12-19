import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Agendamento, Cliente } from "./barbershop";

export type BarbershopDataResult =
  | { ok: true; agendamentos: Agendamento[]; clientes: Cliente[] }
  | { ok: false };

const PAGE_SIZE = 1000;

async function readAllAppointments(client: SupabaseClient<Database>): Promise<Agendamento[]> {
  const rows: Agendamento[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("agendamentos")
      .select("id, phone, name, service, price, date, time, status, criado_em, cancelado_em")
      .order("date")
      .order("time")
      .order("id")
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    if (data.length === 0) return rows;

    rows.push(
      ...data.map((row) => ({
        id: row.id,
        phone: row.phone,
        name: row.name,
        service: row.service,
        price: row.price,
        date: row.date,
        time: row.time,
        status: row.status,
        criadoEm: row.criado_em,
        canceladoEm: row.cancelado_em,
      })),
    );
    offset += data.length;
  }
}

async function readAllClients(client: SupabaseClient<Database>): Promise<Cliente[]> {
  const rows: Cliente[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("clientes")
      .select("phone, name, cancelamentos, bloqueado_ate, criado_em")
      .order("name")
      .order("phone")
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    if (data.length === 0) return rows;

    rows.push(
      ...data.map((row) => ({
        id: row.phone,
        phone: row.phone,
        name: row.name,
        cancelamentos: row.cancelamentos,
        bloqueadoAte: row.bloqueado_ate,
        criadoEm: row.criado_em,
      })),
    );
    offset += data.length;
  }
}

export async function fetchBarbershopData(): Promise<BarbershopDataResult> {
  try {
    const [agendamentos, clientes] = await Promise.all([
      readAllAppointments(supabase),
      readAllClients(supabase),
    ]);

    return { ok: true, agendamentos, clientes };
  } catch {
    return { ok: false };
  }
}
