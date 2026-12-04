import { ArrowRight, CheckCircle2, FileSpreadsheet } from "lucide-react";

const card = "flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4";
const example = "mt-auto rounded-lg border border-slate-200 bg-white p-3";

function StepTitle({ number, title }: { number: number; title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-900" aria-hidden="true">{number}</span>
      {title}
    </h3>
  );
}

export function ImportMappingGuide() {
  return (
    <ol className="grid gap-3 lg:grid-cols-3" aria-label="Etapas da importação">
      <li className={card}>
        <StepTitle number={1} title="Envie sua planilha" />
        <p className="text-sm text-muted">Use o arquivo que você já tem. Não precisa renomear as colunas.</p>
        <div className={example + " flex items-center gap-3"}>
          <FileSpreadsheet className="h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
          <div className="min-w-0">
            <p className="break-words text-sm font-medium">Meu financeiro.xlsx</p>
            <p className="text-xs text-muted">CSV ou XLSX · até 5 MB</p>
          </div>
        </div>
      </li>
      <li className={card}>
        <StepTitle number={2} title="Associe as colunas" />
        <p className="text-sm text-muted">Escolha a coluna da sua planilha para cada campo do Gestivo.</p>
        <div className={example + " text-xs"} aria-label="Exemplo de correspondência de colunas">
          <div className="mb-1 grid grid-cols-[minmax(0,1fr)_0.875rem_minmax(0,1fr)] gap-x-2 text-muted" aria-hidden="true">
            <span>Sua planilha</span><span /><span>No Gestivo</span>
          </div>
          <ul className="space-y-1">
            {[["Histórico", "Descrição"], ["Total", "Valor"]].map(([column, field]) => (
              <li key={column} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2">
                <span className="break-words rounded bg-slate-100 px-2 py-1 font-medium">{column}</span>
                <ArrowRight className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span className="break-words rounded bg-emerald-50 px-2 py-1 font-medium text-emerald-900"><span className="sr-only">vai para</span>{field}</span>
              </li>
            ))}
          </ul>
        </div>
      </li>
      <li className={card}>
        <StepTitle number={3} title="Valide e confirme" />
        <p className="text-sm text-muted">Confira os avisos e os totais. Nada é lançado antes de confirmar.</p>
        <div className={example + " space-y-2"}>
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> 2 linhas válidas · exemplo</p>
          <dl className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-xs">
            <div><dt className="text-muted">Entradas</dt><dd className="font-semibold">R$ 150,00</dd></div>
            <div><dt className="text-muted">Saídas</dt><dd className="font-semibold">R$ 45,90</dd></div>
          </dl>
        </div>
      </li>
    </ol>
  );
}
