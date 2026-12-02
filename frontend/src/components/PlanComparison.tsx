import type { ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import type { Plan } from "../types";
import { Button } from "@/components/ui/button";

const planFeatures = [
  ["dashboard", "Visão geral"],
  ["transactions", "Lançamentos financeiros"],
  ["payables", "Contas a pagar"],
  ["receivables", "Contas a receber"],
  ["categories", "Categorias financeiras"],
  ["contacts", "Contrapartes"],
  ["cashflow", "Fluxo de caixa"],
  ["product_outputs", "Saída de produtos"],
  ["imports", "Importação CSV e XLSX"],
  ["employees", "Funcionários"],
  ["users", "Usuários da empresa"],
] as const;

type PlanComparisonProps = {
  plans: Plan[];
  currentPlanSlug?: string | null;
  renderAction?: (plan: Plan) => ReactNode;
};

export function PlanComparison({ plans, currentPlanSlug, renderAction }: PlanComparisonProps) {
  if (plans.length === 0) return null;

  return (
    <div className="plan-comparison space-y-4">
      <div className="plan-comparison-mobile">
        {plans.map((plan) => {
          const includedFeatureCount = planFeatures.filter(([code]) => plan.feature_codes.includes(code)).length;

          return (
            <article key={plan.slug} className="rounded-lg border border-line bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-ink">{plan.name}</h3>
                  <p className="mt-1 text-xl font-bold text-accent">{formatBRL(plan.price)}</p>
                  <p className="text-xs font-medium text-muted">por mês</p>
                </div>
                {plan.slug === currentPlanSlug && (
                  <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    Plano atual
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-md bg-panel p-3">
                <p className="text-xs font-semibold text-muted">Assistente financeiro com IA</p>
                <p className="mt-1 text-sm font-medium text-ink">{assistantLimitText(plan)}</p>
              </div>

              {renderAction && <div className="mt-4">{renderAction(plan)}</div>}

              <details className="mt-4 rounded-md border border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold text-ink">
                  Ver recursos ({includedFeatureCount} de {planFeatures.length} incluídos)
                </summary>
                <ul className="mt-3 space-y-2 border-t border-line pt-3">
                  {planFeatures.map(([code, label]) => {
                    const included = plan.feature_codes.includes(code);
                    return (
                      <li key={code} className="flex items-center gap-2 text-sm">
                        {included
                          ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700" />
                          : <Minus aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />}
                        <span className="min-w-0 flex-1">{label}</span>
                        <span className="shrink-0 text-xs text-muted">{included ? "Incluído" : "Não incluído"}</span>
                      </li>
                    );
                  })}
                </ul>
              </details>
            </article>
          );
        })}
      </div>

      <div className="plan-comparison-table rounded-lg border border-line bg-white">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">Comparação de recursos por plano</caption>
          <thead>
            <tr className="border-b border-line bg-panel">
              <th scope="col" className="w-56 px-4 py-4 font-semibold text-muted">Recurso</th>
              {plans.map((plan) => (
                <th scope="col" key={plan.slug} className="min-w-32 px-4 py-4 align-top">
                  <span className="block font-bold text-ink">{plan.name}</span>
                  <span className="mt-1 block text-lg font-bold text-accent">{formatBRL(plan.price)}</span>
                  <span className="block text-xs font-medium text-muted">por mês</span>
                  {plan.slug === currentPlanSlug && (
                    <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      Plano atual
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <th scope="row" className="px-4 py-3 font-medium text-ink">Assistente financeiro com IA</th>
              {plans.map((plan) => (
                <td key={plan.slug} className="px-4 py-3 text-muted">
                  {assistantLimitText(plan)}
                </td>
              ))}
            </tr>
            {planFeatures.map(([code, label]) => (
              <tr key={code} className="border-t border-line">
                <th scope="row" className="px-4 py-3 font-medium text-ink">{label}</th>
                {plans.map((plan) => {
                  const included = plan.feature_codes.includes(code);
                  return (
                    <td key={plan.slug} className="px-4 py-3">
                      <span className={included ? "inline-flex items-center gap-1.5 font-medium text-emerald-800" : "inline-flex items-center gap-1.5 text-muted"}>
                        {included ? <Check aria-hidden="true" className="h-4 w-4" /> : <Minus aria-hidden="true" className="h-4 w-4" />}
                        {included ? "Incluído" : "Não incluído"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
            {renderAction && (
              <tr className="border-t border-line bg-panel">
                <th scope="row" className="px-4 py-3 font-medium text-ink">Escolha do plano</th>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-4 py-3">
                    {renderAction(plan)}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-5 text-muted">
        Os recursos são liberados conforme o plano ativo. Durante o trial gratuito de 30 dias, o acesso segue os recursos do plano Básico.
      </p>
    </div>
  );
}

export function PlanActionButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button className="w-full" variant="premium" disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}

function assistantLimitText(plan: Plan) {
  if (!plan.feature_codes.includes("assistant") || plan.ai_daily_limit === 0) return "Não incluído";
  if (plan.ai_daily_limit === null) return "Interações ilimitadas";
  return `${plan.ai_daily_limit} ${plan.ai_daily_limit === 1 ? "interação" : "interações"} por dia`;
}

function formatBRL(value: string) {
  const [wholePart, fractionalPart = "00"] = value.split(".");
  const whole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraction = fractionalPart.slice(0, 2).padEnd(2, "0");
  return `R$ ${whole},${fraction}`;
}
