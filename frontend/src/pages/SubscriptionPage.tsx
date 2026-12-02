import { useMutation, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api";
import { SubscriptionCheckout } from "../components/SubscriptionCheckout";
import type { Plan, Subscription } from "../types";
import { Badge } from "@/components/ui/badge";
import { PlanActionButton, PlanComparison } from "../components/PlanComparison";

const planOrder: Record<Plan["slug"], number> = {
  basic: 0,
  intermediate: 1,
  advanced: 2,
  pro: 3,
};

type Props = {
  subscription: Subscription;
  canManage: boolean;
};

export function SubscriptionPage({ subscription, canManage }: Props) {
  const plans = useQuery({
    queryKey: ["public-plans"],
    queryFn: () => apiFetch<Plan[]>("/plans"),
  });
  const changePlan = useMutation({
    mutationFn: (planSlug: Plan["slug"]) =>
      apiFetch<{ url: string }>("/subscription/change-plan", {
        method: "POST",
        body: JSON.stringify({ plan_slug: planSlug }),
      }),
    onSuccess: ({ url }) => window.location.assign(url),
  });

  if (subscription.status !== "active") {
    return (
      <section className="panel max-w-5xl space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">CONTA E COBRANÇA</p>
          <h2 className="panel-title">Planos e assinatura</h2>
        </div>
        <div className="rounded-lg border border-line bg-white p-4">
          <Badge variant={subscription.status === "blocked" ? "warning" : "outline"}>
            {subscriptionStatusLabel(subscription.status)}
          </Badge>
          <p className="mt-3 text-sm leading-6 text-muted">
            {subscription.status === "trialing"
              ? `Seu teste gratuito está ativo${subscription.access_until ? ` até ${formatDate(subscription.access_until)}` : ""}. Você pode continuar no teste ou assinar um plano agora. Ao concluir a contratação no Stripe, o ciclo mensal começa nessa data; o tempo restante do teste não é somado.`
              : subscription.status === "blocked"
                ? "A assinatura foi bloqueada pela administração da plataforma. Entre em contato com o suporte."
                : "Escolha um plano mensal para contratar ou reativar sua assinatura pelo Checkout seguro do Stripe."}
          </p>
        </div>
        {subscription.status !== "blocked" && (
          <SubscriptionCheckout canManage={canManage} trialActive={subscription.status === "trialing"} />
        )}
        {!canManage && (
          <p className="rounded-md border border-line bg-panel p-3 text-sm text-muted">
            Apenas o administrador da empresa pode contratar ou alterar o plano.
          </p>
        )}
      </section>
    );
  }

  const currentPlan = plans.data?.find((plan) => plan.slug === subscription.plan_slug);
  const currentRank = currentPlan ? planOrder[currentPlan.slug] : -1;
  const canChangePlan = canManage && subscription.can_manage_billing && currentRank >= 0;

  return (
    <section className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">CONTA E COBRANÇA</p>
        <h2 className="section-title">Planos e assinatura</h2>
        <p className="section-subtitle">Compare os recursos incluídos e escolha o plano que atende à sua empresa.</p>
      </header>

      <section className="panel space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-muted">Plano atual</p>
            <h3 className="mt-1 text-xl font-bold text-ink">{subscription.plan_name ?? currentPlan?.name ?? "Assinatura ativa"}</h3>
          </div>
          <Badge variant="success">Ativa</Badge>
        </div>
        {currentPlan && (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-2xl font-bold text-ink">{formatBRL(currentPlan.price)}</span>
            <span className="text-sm text-muted">por mês</span>
          </div>
        )}
        <p className="text-sm leading-6 text-muted">
          {currentPlan?.description ?? "A cobrança é mensal e processada pelo Stripe."}
        </p>
        {subscription.access_until && (
          <p className="text-sm text-muted">Acesso atual até {formatDate(subscription.access_until)}.</p>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="panel-title">Compare os planos</h3>
          <p className="mt-1 text-sm leading-6 text-muted">
            A alteração será confirmada no Stripe. O Gestivo atualiza os recursos após receber a confirmação da assinatura.
          </p>
        </div>

        {plans.isLoading && <p className="text-sm text-muted">Carregando planos...</p>}
        {plans.isError && <p className="alert-error">{plans.error.message}</p>}
        {changePlan.error && <p className="alert-error">{changePlan.error.message}</p>}
        {!canChangePlan && (
          <p className="rounded-md border border-line bg-white p-3 text-sm text-muted">
            {canManage
              ? "Não foi possível identificar o vínculo de cobrança Stripe desta assinatura. Entre em contato com o suporte para continuar."
              : "Apenas o administrador da empresa pode alterar o plano."}
          </p>
        )}
        {plans.data && (
          <PlanComparison
            plans={plans.data}
            currentPlanSlug={subscription.plan_slug}
            renderAction={(plan) => plan.slug === subscription.plan_slug ? (
              <PlanActionButton disabled onClick={() => undefined}>Plano atual</PlanActionButton>
            ) : (
              <PlanActionButton
                disabled={!canChangePlan || changePlan.isPending}
                onClick={() => changePlan.mutate(plan.slug)}
              >
                {changePlan.isPending ? "Abrindo confirmação..." : `Mudar para ${plan.name}`}
              </PlanActionButton>
            )}
          />
        )}
      </section>
    </section>
  );
}

function subscriptionStatusLabel(status: Subscription["status"]) {
  const labels: Record<Subscription["status"], string> = {
    trialing: "Teste gratuito",
    active: "Ativa",
    pending_payment: "Pagamento pendente",
    canceled: "Cancelada",
    blocked: "Bloqueada",
  };
  return labels[status];
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR");
}

function formatBRL(value: string) {
  const [wholePart, fractionalPart = "00"] = value.split(".");
  const whole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraction = fractionalPart.slice(0, 2).padEnd(2, "0");
  return `R$ ${whole},${fraction}`;
}
