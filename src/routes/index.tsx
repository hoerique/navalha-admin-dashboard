import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import {
  Banknote,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  CircleAlert,
  Eraser,
  LoaderCircle,
  LogOut,
  RefreshCw,
  ShieldBan,
  UsersRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { getBarbershopData } from "@/lib/barbershop.functions";
import {
  countRecentCancellations,
  filterAppointments,
  formatAppointmentDate,
  formatBlockedUntil,
  formatCreatedAt,
  formatPrice,
  getDashboardSummary,
  isClientBlocked,
  sortClients,
  summarizeActiveAppointments,
  type StatusFilter,
} from "@/lib/barbershop";

const searchSchema = z.object({
  aba: z.string().default("agendamentos").catch("agendamentos"),
  status: z.string().default("todos").catch("todos"),
  data: z.string().default("").catch(""),
});

const barbershopQueryOptions = queryOptions({
  queryKey: ["barbearia-navalha", "painel"],
  queryFn: () => getBarbershopData(),
  retry: false,
});

export const Route = createFileRoute("/")({
  ssr: false,
  validateSearch: searchSchema,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/login" });
    }
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(barbershopQueryOptions),
  component: BarbershopDashboard,
  pendingComponent: DashboardPending,
  errorComponent: DashboardError,
  notFoundComponent: DashboardNotFound,
  head: () => ({
    meta: [
      { title: "Barbearia Navalha · Painel de consulta" },
      {
        name: "description",
        content:
          "Consulta de agendamentos e clientes da Barbearia Navalha, em modo somente leitura.",
      },
      { property: "og:title", content: "Barbearia Navalha · Painel de consulta" },
      {
        property: "og:description",
        content: "Agendamentos e clientes em um painel seguro, objetivo e somente leitura.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function DashboardPending() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <p role="status" className="flex items-center gap-3 font-medium text-foreground">
        <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
        Carregando dados…
      </p>
    </main>
  );
}

function DashboardError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
        <CircleAlert className="mx-auto size-8 text-danger" aria-hidden="true" />
        <p role="alert" className="mt-4 text-card-foreground">
          Não consegui conectar ao banco agora. Tente de novo em instantes.
        </p>
        <Button
          className="mt-6"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Atualizar
        </Button>
      </div>
    </main>
  );
}

function DashboardNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="text-center">
        <h1 className="font-serif text-3xl text-foreground">Página não encontrada</h1>
        <Button asChild className="mt-6">
          <Link to="/">Voltar ao painel</Link>
        </Button>
      </div>
    </main>
  );
}

function PageHeader({ loading, onRefresh }: { loading: boolean; onRefresh: () => void }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    await router.navigate({ to: "/login", replace: true });
  }

  return (
    <header className="brand-banner relative overflow-hidden rounded-3xl border border-white/10 bg-primary px-6 py-8 text-white sm:px-8 sm:py-10">
      <div className="relative z-10 flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-primary-foreground/70 uppercase">
            Área do proprietário
          </p>
          <h1 className="font-serif text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Barbearia Navalha
          </h1>
          <p className="mt-3 text-sm text-primary-foreground/80 sm:text-base">
            Painel de consulta · somente leitura
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-11 shrink-0 rounded-full border border-gold/60 bg-primary px-5 text-primary-foreground shadow-sm hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            <RefreshCw
              className={loading ? "motion-safe:animate-spin" : undefined}
              aria-hidden="true"
            />
            Atualizar
          </Button>
          <Button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="h-11 shrink-0 rounded-full border border-white/25 bg-transparent px-5 text-primary-foreground shadow-sm hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            {signingOut ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            Sair
          </Button>
        </div>
      </div>
    </header>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  className = "",
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={`summary-card rounded-2xl border bg-card p-5 text-card-foreground ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-h-10 text-sm leading-5 font-medium text-muted-foreground">{label}</p>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-gold">
          {icon}
        </span>
      </div>
      <p className="mt-3 font-serif text-4xl font-semibold tabular-nums">{value}</p>
    </article>
  );
}

function StatusBadge({ status }: { status: string }) {
  const active = status === "ativo";
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${
        active
          ? "bg-success-soft text-success-soft-foreground"
          : "bg-danger-soft text-danger-soft-foreground"
      }`}
    >
      {status}
    </span>
  );
}

function BarbershopDashboard() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, refetch, isRefetching, isError } = useSuspenseQuery(barbershopQueryOptions);

  const activeTab = search.aba === "clientes" ? "clientes" : "agendamentos";
  const statusFilter: StatusFilter =
    search.status === "ativo" || search.status === "cancelado" ? search.status : "todos";
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(search.data) ? search.data : "";
  const refresh = () => {
    void refetch();
  };

  if (isError || !data.ok) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
        <PageHeader loading={isRefetching} onRefresh={refresh} />
        {isRefetching && (
          <p role="status" className="mt-5 flex items-center gap-2 text-sm font-medium">
            <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            Carregando dados…
          </p>
        )}
        <section className="mt-6 rounded-2xl border border-danger/30 bg-card p-8 text-center">
          <CircleAlert className="mx-auto size-8 text-danger" aria-hidden="true" />
          <p role="alert" className="mt-4 text-card-foreground">
            Não consegui conectar ao banco agora. Tente de novo em instantes.
          </p>
        </section>
      </main>
    );
  }

  const now = new Date();
  const summary = getDashboardSummary(data.agendamentos, data.clientes, now);
  const appointments = filterAppointments(data.agendamentos, statusFilter, selectedDate);
  const filteredSummary = summarizeActiveAppointments(appointments);
  const clients = sortClients(data.clientes);

  return (
    <main
      aria-busy={isRefetching}
      className="mx-auto min-h-screen w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10"
    >
      <PageHeader loading={isRefetching} onRefresh={refresh} />

      <div className="min-h-7" aria-live="polite">
        {isRefetching && (
          <p role="status" className="mt-3 flex items-center gap-2 text-sm font-medium">
            <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            Carregando dados…
          </p>
        )}
      </div>

      <section aria-label="Resumo" className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <SummaryCard
          label="Faturamento de hoje"
          value={formatPrice(summary.todayRevenue)}
          icon={<Banknote className="size-5" aria-hidden="true" />}
        />
        <SummaryCard
          label="Agendamentos de hoje"
          value={summary.today}
          icon={<CalendarDays className="size-5" aria-hidden="true" />}
        />
        <SummaryCard
          label="Agendamentos ativos no total"
          value={summary.active}
          icon={<CalendarCheck2 className="size-5" aria-hidden="true" />}
        />
        <SummaryCard
          label="Agendamentos cancelados"
          value={summary.cancelled}
          icon={<CalendarX2 className="size-5" aria-hidden="true" />}
        />
        <SummaryCard
          label="Clientes cadastrados"
          value={summary.clients}
          icon={<UsersRound className="size-5" aria-hidden="true" />}
        />
        <SummaryCard
          label="Clientes bloqueados"
          value={summary.blocked}
          icon={<ShieldBan className="size-5 text-danger" aria-hidden="true" />}
        />
      </section>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          void navigate({ to: ".", search: (previous) => ({ ...previous, aba: value }) });
        }}
        className="mt-6"
      >
        <section className="overflow-hidden rounded-3xl border bg-card text-card-foreground shadow-sm">
          <div className="border-b p-4 sm:px-6">
            <TabsList
              aria-label="Seções do painel"
              className="grid h-12 w-full grid-cols-2 rounded-xl bg-muted p-1 sm:w-[380px]"
            >
              <TabsTrigger
                value="agendamentos"
                className="gap-2 rounded-lg data-[state=active]:bg-card data-[state=active]:text-gold data-[state=active]:shadow-sm"
              >
                <CalendarDays className="size-4" aria-hidden="true" />
                Agendamentos
              </TabsTrigger>
              <TabsTrigger
                value="clientes"
                className="gap-2 rounded-lg data-[state=active]:bg-card data-[state=active]:text-gold data-[state=active]:shadow-sm"
              >
                <UsersRound className="size-4" aria-hidden="true" />
                Clientes
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="agendamentos" className="mt-0">
            <div className="grid items-end gap-4 border-b bg-secondary/35 p-4 sm:p-6 md:grid-cols-[190px_minmax(200px,1fr)_auto]">
              <div className="grid gap-2">
                <label htmlFor="status-filter" className="text-sm font-semibold">
                  Status
                </label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(event) => {
                    void navigate({
                      to: ".",
                      search: (previous) => ({ ...previous, status: event.target.value }),
                    });
                  }}
                  className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-card-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <option value="todos">Todos</option>
                  <option value="ativo">Ativos</option>
                  <option value="cancelado">Cancelados</option>
                </select>
              </div>
              <div className="grid gap-2">
                <label htmlFor="date-filter" className="text-sm font-semibold">
                  Data
                </label>
                <input
                  id="date-filter"
                  type="date"
                  value={selectedDate}
                  suppressHydrationWarning
                  onChange={(event) => {
                    void navigate({
                      to: ".",
                      search: (previous) => ({ ...previous, data: event.target.value }),
                    });
                  }}
                  className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-card-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={selectedDate === ""}
                onClick={() => {
                  void navigate({
                    to: ".",
                    search: (previous) => ({ ...previous, data: "" }),
                  });
                }}
                className="h-11 rounded-xl border-input bg-card px-4 hover:bg-muted"
              >
                <Eraser aria-hidden="true" />
                Limpar data
              </Button>
            </div>

            <div className="table-scroll overflow-x-auto">
              <table className="w-full min-w-[940px] border-collapse text-left text-sm">
                <caption className="sr-only">Lista de agendamentos</caption>
                <thead className="bg-secondary/45 text-xs tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-6 py-4 font-semibold">
                      Data
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Horário
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Cliente
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Telefone
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Serviço
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Preço
                    </th>
                    <th scope="col" className="px-6 py-4 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-muted-foreground">
                        Nenhum agendamento encontrado com esses filtros.
                      </td>
                    </tr>
                  ) : (
                    appointments.map((appointment) => (
                      <tr key={appointment.id} className="transition-colors hover:bg-muted/35">
                        <td className="px-6 py-4 whitespace-nowrap">
                          {formatAppointmentDate(appointment.date)}
                        </td>
                        <td className="px-4 py-4 font-medium tabular-nums">{appointment.time}</td>
                        <td className="px-4 py-4 font-semibold">{appointment.name}</td>
                        <td className="px-4 py-4 whitespace-nowrap">{appointment.phone}</td>
                        <td className="px-4 py-4">{appointment.service}</td>
                        <td className="px-4 py-4 font-semibold whitespace-nowrap">
                          {formatPrice(appointment.price)}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={appointment.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t bg-secondary/35 px-6 py-4 text-sm">
              <p className="text-muted-foreground">
                {appointments.length}{" "}
                {appointments.length === 1 ? "agendamento listado" : "agendamentos listados"}
              </p>
              <p className="font-semibold">
                Faturamento do período: {formatPrice(filteredSummary.total)}
                <span className="ml-2 font-normal text-muted-foreground">
                  ({filteredSummary.count}{" "}
                  {filteredSummary.count === 1 ? "serviço ativo" : "serviços ativos"})
                </span>
              </p>
            </div>
          </TabsContent>

          <TabsContent value="clientes" className="mt-0">
            <div className="table-scroll overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <caption className="sr-only">Lista de clientes</caption>
                <thead className="bg-secondary/45 text-xs tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-6 py-4 font-semibold">
                      Nome
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Telefone
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Cancelamentos (30 dias)
                    </th>
                    <th scope="col" className="px-4 py-4 font-semibold">
                      Situação
                    </th>
                    <th scope="col" className="px-6 py-4 font-semibold">
                      Cadastrado em
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {clients.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center text-muted-foreground">
                        Nenhum cliente cadastrado ainda.
                      </td>
                    </tr>
                  ) : (
                    clients.map((client) => {
                      const blocked = isClientBlocked(client, now.getTime());
                      return (
                        <tr key={client.id} className="transition-colors hover:bg-muted/35">
                          <td className="px-6 py-4 font-semibold">{client.name}</td>
                          <td className="px-4 py-4 whitespace-nowrap">{client.phone}</td>
                          <td className="px-4 py-4 text-center tabular-nums">
                            {countRecentCancellations(client, now.getTime())}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${
                                blocked
                                  ? "bg-danger-soft text-danger-soft-foreground"
                                  : "bg-success-soft text-success-soft-foreground"
                              }`}
                            >
                              {blocked && client.bloqueadoAte !== null
                                ? `Bloqueado até ${formatBlockedUntil(client.bloqueadoAte)}`
                                : "Liberado"}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {formatCreatedAt(client.criadoEm)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </section>
      </Tabs>
    </main>
  );
}
