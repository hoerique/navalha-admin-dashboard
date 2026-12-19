import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { Agendamento, Cliente } from "./barbershop";

const PAGE_SIZE = 1000;

export async function readAllAppointments(
  client: SupabaseClient<Database>,
): Promise<Agendamento[]> {
  const rows: Agendamento[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("agendamentos")
      .select("id, phone, name, service, price, date, time, status, criadoEm, canceladoEm")
      .order("date")
      .order("time")
      .order("id")
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    if (data.length === 0) return rows;

    rows.push(...data);
    offset += data.length;
  }
}

export async function readAllClients(client: SupabaseClient<Database>): Promise<Cliente[]> {
  const rows: Cliente[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("clientes")
      .select("id, phone, name, cancelamentos, bloqueadoAte, criadoEm")
      .order("name")
      .order("id")
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    if (data.length === 0) return rows;

    rows.push(...data);
    offset += data.length;
  }
}
