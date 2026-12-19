import { describe, expect, it } from "vitest";

import type { Agendamento, Cliente } from "@/lib/barbershop";
import {
  countRecentCancellations,
  filterAppointments,
  formatAppointmentDate,
  formatPrice,
  getDashboardSummary,
  getLocalDateKey,
  sortClients,
  summarizeActiveAppointments,
} from "@/lib/barbershop";

function appointment(overrides: Partial<Agendamento> = {}): Agendamento {
  return {
    id: "a1",
    phone: "11999999999",
    name: "Cliente",
    service: "Corte",
    price: 40,
    date: "2026-12-23",
    time: "09:00",
    status: "ativo",
    criadoEm: 1,
    canceladoEm: null,
    ...overrides,
  };
}

function client(overrides: Partial<Cliente> = {}): Cliente {
  return {
    id: "c1",
    phone: "11999999999",
    name: "Cliente",
    cancelamentos: [],
    bloqueadoAte: null,
    criadoEm: 1,
    ...overrides,
  };
}

describe("regras do painel", () => {
  it("calcula hoje no fuso local e resume somente os status pedidos", () => {
    const now = new Date(2026, 11, 23, 12, 0, 0);
    const appointments = [
      appointment({ id: "hoje-ativo" }),
      appointment({ id: "hoje-cancelado", status: "cancelado" }),
      appointment({ id: "amanha", date: "2026-12-24" }),
    ];
    const clients = [
      client({ id: "bloqueado", bloqueadoAte: now.getTime() + 1000 }),
      client({ id: "liberado", bloqueadoAte: now.getTime() }),
    ];

    expect(getLocalDateKey(now)).toBe("2026-12-23");
    expect(getDashboardSummary(appointments, clients, now)).toEqual({
      today: 1,
      todayRevenue: 40,
      active: 2,
      cancelled: 1,
      clients: 2,
      blocked: 1,
    });
  });

  it("soma o faturamento apenas dos agendamentos ativos", () => {
    const appointments = [
      appointment({ id: "a", price: 40 }),
      appointment({ id: "b", price: 60, service: "Corte + Barba" }),
      appointment({ id: "c", price: 25, status: "cancelado" }),
    ];

    expect(summarizeActiveAppointments(appointments)).toEqual({ count: 2, total: 100 });
    expect(summarizeActiveAppointments([])).toEqual({ count: 0, total: 0 });
  });

  it("ordena agendamentos por data e horário e aplica os dois filtros", () => {
    const appointments = [
      appointment({ id: "b", date: "2026-12-24", time: "08:00" }),
      appointment({ id: "c", date: "2026-12-23", time: "10:00" }),
      appointment({ id: "a", date: "2026-12-23", time: "09:00", status: "cancelado" }),
    ];

    expect(filterAppointments(appointments, "todos", "").map((item) => item.id)).toEqual([
      "a",
      "c",
      "b",
    ]);
    expect(filterAppointments(appointments, "cancelado", "2026-12-23")).toHaveLength(1);
    expect(filterAppointments(appointments, "ativo", "2026-12-25")).toHaveLength(0);
  });

  it("conta apenas cancelamentos das últimas 30 dias", () => {
    const now = Date.parse("2026-12-23T12:00:00Z");
    const customer = client({
      cancelamentos: [now, now - 29 * 24 * 60 * 60 * 1000, now - 31 * 24 * 60 * 60 * 1000],
    });

    expect(countRecentCancellations(customer, now)).toBe(2);
  });

  it("ordena clientes alfabeticamente sem alterar a lista original", () => {
    const clients = [client({ id: "2", name: "Zeca" }), client({ id: "1", name: "Álvaro" })];

    expect(sortClients(clients).map((item) => item.name)).toEqual(["Álvaro", "Zeca"]);
    expect(clients.map((item) => item.name)).toEqual(["Zeca", "Álvaro"]);
  });

  it("formata data por extenso e preço em reais", () => {
    expect(formatAppointmentDate("2026-12-23")).toBe("qua., 23/12/2026");
    expect(formatPrice(40)).toBe("R$ 40");
  });
});
