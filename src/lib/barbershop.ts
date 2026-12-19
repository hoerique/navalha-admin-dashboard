export type Agendamento = {
  id: string;
  phone: string;
  name: string;
  service: string;
  price: number;
  date: string;
  time: string;
  status: string;
  criadoEm: number;
  canceladoEm: number | null;
};

export type Cliente = {
  id: string;
  phone: string;
  name: string;
  cancelamentos: number[];
  bloqueadoAte: number | null;
  criadoEm: number;
};

export type StatusFilter = "todos" | "ativo" | "cancelado";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const appointmentDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatAppointmentDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) return value;
  return appointmentDateFormatter.format(new Date(year, month - 1, day));
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCreatedAt(timestamp: number): string {
  return dateFormatter.format(new Date(timestamp));
}

export function formatBlockedUntil(timestamp: number): string {
  return dateTimeFormatter.format(new Date(timestamp));
}

export function filterAppointments(
  appointments: Agendamento[],
  status: StatusFilter,
  date: string,
): Agendamento[] {
  return appointments
    .filter(
      (appointment) =>
        (status === "todos" || appointment.status === status) &&
        (date === "" || appointment.date === date),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.id.localeCompare(b.id),
    );
}

export function sortClients(clients: Cliente[]): Cliente[] {
  return [...clients].sort(
    (a, b) =>
      a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }) || a.id.localeCompare(b.id),
  );
}

export function countRecentCancellations(client: Cliente, nowMs: number): number {
  const cutoff = nowMs - THIRTY_DAYS_MS;
  return client.cancelamentos.filter((timestamp) => timestamp >= cutoff && timestamp <= nowMs)
    .length;
}

export function isClientBlocked(client: Cliente, nowMs: number): boolean {
  return client.bloqueadoAte !== null && client.bloqueadoAte > nowMs;
}

export function summarizeActiveAppointments(appointments: Agendamento[]): {
  count: number;
  total: number;
} {
  return appointments.reduce(
    (accumulator, appointment) =>
      appointment.status === "ativo"
        ? {
            count: accumulator.count + 1,
            total: accumulator.total + appointment.price,
          }
        : accumulator,
    { count: 0, total: 0 },
  );
}

export function getDashboardSummary(appointments: Agendamento[], clients: Cliente[], now: Date) {
  const today = getLocalDateKey(now);
  const nowMs = now.getTime();
  const todayActive = appointments.filter(
    (appointment) => appointment.date === today && appointment.status === "ativo",
  );

  return {
    today: todayActive.length,
    todayRevenue: todayActive.reduce((sum, appointment) => sum + appointment.price, 0),
    active: appointments.filter((appointment) => appointment.status === "ativo").length,
    cancelled: appointments.filter((appointment) => appointment.status === "cancelado").length,
    clients: clients.length,
    blocked: clients.filter((client) => isClientBlocked(client, nowMs)).length,
  };
}
