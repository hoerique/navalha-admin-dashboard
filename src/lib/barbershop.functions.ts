import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { Agendamento, Cliente } from "./barbershop";
import { readAllAppointments, readAllClients } from "./barbershop.server";

export type BarbershopDataResult =
  { ok: true; agendamentos: Agendamento[]; clientes: Cliente[] } | { ok: false };

export const getBarbershopData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<BarbershopDataResult> => {
    try {
      const url = process.env["SUPABASE_URL"];
      const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
      if (!url || !key) return { ok: false };

      const adminClient = createClient<Database>(url, key, {
        auth: {
          storage: undefined,
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
              headers.delete("Authorization");
            }
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          },
        },
      });

      const [agendamentos, clientes] = await Promise.all([
        readAllAppointments(adminClient),
        readAllClients(adminClient),
      ]);

      return { ok: true, agendamentos, clientes };
    } catch {
      return { ok: false };
    }
  });
