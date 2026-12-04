import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronRight, Download, FileUp, History, Upload, X } from "lucide-react";
import { apiFetch, apiUrl, getToken } from "../api";
import { ImportMappingGuide } from "../components/ImportMappingGuide";
import { importMapping } from "../importMapping";
import { money, statusText } from "../format";
import type { ImportBatch, ImportHistoryPage } from "../types";

const mappingFields = [
  ["date_column", "Data"],
  ["description_column", "Descrição"],
  ["type_column", "Tipo"],
  ["amount_column", "Valor"],
  ["income_amount_column", "Valor de entrada"],
  ["expense_amount_column", "Valor de saída"],
  ["due_date_column", "Vencimento"],
  ["payment_method_column", "Forma de pagamento"],
  ["notes_column", "Observações"],
] as const;

const importUrl = "/imports/financial-transactions";
const historyKey = ["import-history"] as const;
const historyDateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

function historyDate(value: string | null) {
  return value ? historyDateFormat.format(new Date(value)) : "—";
}

export function ImportsPage() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [batch, setBatch] = useState<ImportBatch | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [historyPage, setHistoryPage] = useState(1);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [replacement, setReplacement] = useState<{ id: string; filename: string } | null>(null);
  const historyDialog = useRef<HTMLDialogElement>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const focusSelected = useRef(false);
  const [mappingMode, setMappingMode] = useState<"single" | "split">("single");
  const [mappingDirty, setMappingDirty] = useState(false);
  const [templateError, setTemplateError] = useState<string | null>(null);

  const headers = batch?.headers ?? [];
  const requiredReady = Boolean(mapping.date_column && mapping.description_column);
  const singleModeReady = Boolean(mapping.type_column && mapping.amount_column);
  const splitModeReady = Boolean(mapping.income_amount_column && mapping.expense_amount_column);
  const canValidate = Boolean(batch && requiredReady && (mappingMode === "single" ? singleModeReady : splitModeReady));
  const canConfirm = !mappingDirty && batch?.status === "validated" && (batch.validation_errors?.length ?? 0) === 0;

  const history = useQuery({
    queryKey: [...historyKey, historyPage],
    queryFn: () => apiFetch<ImportHistoryPage>(`${importUrl}?page=${historyPage}`),
    enabled: historyOpen,
  });

  useEffect(() => {
    detailHeading.current?.scrollIntoView?.({ block: "start" });
  }, [batch?.id]);

  useEffect(() => {
    if (!historyOpen && focusSelected.current) {
      focusSelected.current = false;
      detailHeading.current?.scrollIntoView?.({ block: "start" });
      detailHeading.current?.focus({ preventScroll: true });
    }
  }, [historyOpen]);

  function selectBatch(data: ImportBatch) {
    const next = importMapping(data);
    const mode = next.income_amount_column && next.expense_amount_column ? "split" : "single";
    if (mode === "split") { delete next.type_column; delete next.amount_column; }
    else { delete next.income_amount_column; delete next.expense_amount_column; }
    setBatch(data);
    setMapping(next);
    setMappingMode(mode);
    setMappingDirty(false);
    validate.reset();
    confirm.reset();
  }

  function changeMappingMode(mode: "single" | "split") {
    const next = { ...mapping };
    const suggested = batch ? importMapping({ ...batch, mapping: null }, mode) : {};
    if (mode === "single") {
      delete next.income_amount_column;
      delete next.expense_amount_column;
      next.type_column = suggested.type_column ?? "";
      next.amount_column = suggested.amount_column ?? "";
    } else {
      delete next.type_column;
      delete next.amount_column;
      next.income_amount_column = suggested.income_amount_column ?? "";
      next.expense_amount_column = suggested.expense_amount_column ?? "";
    }
    setMapping(next);
    setMappingMode(mode);
    setMappingDirty(true);
  }

  const openBatch = useMutation({
    mutationFn: (id: string) => apiFetch<ImportBatch>(`${importUrl}/${id}`),
    onSuccess: (data) => {
      focusSelected.current = true;
      selectBatch(data);
      closeHistory();
    },
  });

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Selecione um arquivo CSV ou XLSX.");
      if (!/\.(csv|xlsx)$/i.test(file.name)) throw new Error("O arquivo precisa ser CSV ou XLSX.");
      if (file.size > 5 * 1024 * 1024) throw new Error("O arquivo ultrapassa 5 MB.");
      const body = new FormData();
      body.append("file", file);
      return apiFetch<ImportBatch>("/imports/financial-transactions/upload", {
        method: "POST",
        body,
      });
    },
    onSuccess: async (data) => {
      selectBatch(data);
      setHistoryPage(1);
      await queryClient.invalidateQueries({ queryKey: historyKey });
    },
  });

  const validate = useMutation({
    mutationFn: () =>
      apiFetch<ImportBatch>(`/imports/financial-transactions/${batch?.id}/validate`, {
        method: "POST",
        body: JSON.stringify({
          date_column: mapping.date_column,
          description_column: mapping.description_column,
          type_column: mapping.type_column || null,
          amount_column: mapping.amount_column || null,
          income_amount_column: mapping.income_amount_column || null,
          expense_amount_column: mapping.expense_amount_column || null,
          due_date_column: mapping.due_date_column || null,
          payment_method_column: mapping.payment_method_column || null,
          notes_column: mapping.notes_column || null,
        }),
      }),
    onSuccess: async (data) => {
      setBatch(data);
      setMappingDirty(false);
      await queryClient.invalidateQueries({ queryKey: historyKey });
    },
  });

  const confirm = useMutation({
    mutationFn: () =>
      apiFetch<{ batch: ImportBatch; created_transaction_ids: string[] }>(`/imports/financial-transactions/${batch?.id}/confirm`, {
        method: "POST",
      }),
    onSuccess: async (data) => {
      setBatch(data.batch);
      await queryClient.invalidateQueries();
    },
  });

  const busy = upload.isPending || openBatch.isPending || validate.isPending || confirm.isPending;
  const confirmed = batch?.status === "confirmed";

  const columns = useMemo(
    () => (
      <>
        {headers.map((header) => (
          <option key={header} value={header}>
            {header}
          </option>
        ))}
      </>
    ),
    [headers],
  );

  function onUpload(event: FormEvent) {
    event.preventDefault();
    if (file && !busy) upload.mutate();
  }

  function showHistory() {
    setHistoryPage(1);
    setReplacement(null);
    openBatch.reset();
    historyDialog.current?.showModal();
    setHistoryOpen(true);
  }

  function closeHistory() {
    historyDialog.current?.close();
    setHistoryOpen(false);
    if (!focusSelected.current) historyButton.current?.focus();
  }

  function chooseHistory(item: { id: string; filename: string }) {
    openBatch.reset();
    if (item.id === batch?.id) {
      focusSelected.current = true;
      closeHistory();
    } else if (mappingDirty) {
      setReplacement(item);
    } else {
      openBatch.mutate(item.id);
    }
  }

  async function downloadTemplate() {
    setTemplateError(null);
    try {
      const token = getToken();
      const response = await fetch(`${apiUrl}/imports/financial-transactions/template.csv`, {
        headers: token ?{ Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error("Template request failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "modelo-importacao-lancamentos.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setTemplateError("Não foi possível baixar o modelo CSV.");
    }
  }

  return (
    <section className="space-y-5">
      <form className="panel space-y-4" onSubmit={onUpload}>
        <div className="table-header">
          <div>
            <h2 className="panel-title">Importar lançamentos</h2>
            <p className="section-subtitle">Traga seu histórico financeiro usando a planilha que você já tem.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button ref={historyButton} className="btn-secondary" type="button" aria-haspopup="dialog" disabled={busy} onClick={showHistory}>
              <History className="h-4 w-4" /> Ver histórico
            </button>
          </div>
        </div>
        <div className="grid gap-3 rounded-lg border border-dashed border-slate-300 p-4 md:grid-cols-[1fr_auto]">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            <label className="btn-secondary cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2" htmlFor="import-file">
              <FileUp className="h-4 w-4" /> Selecionar arquivo
              <input
                id="import-file"
                className="sr-only"
                type="file"
                accept=".csv,.xlsx"
                onChange={(event) => { upload.reset(); setFile(event.target.files?.[0] ?? null); }}
              />
            </label>
            <span className="break-all text-sm text-muted">{file?.name ?? "Nenhum arquivo selecionado"}</span>
          </div>
          <button className="btn-primary" disabled={!file || busy}>
            <Upload className="h-4 w-4" />
            {upload.isPending ? "Enviando…" : "Enviar e revisar"}
          </button>
        </div>
        {upload.error && <div className="alert-error" role="alert">{upload.error.message}</div>}
      </form>

      <div className="panel">
        <div className="table-header"><h2 className="panel-title">Como importar sua planilha</h2></div>
        <ImportMappingGuide />
        <div className="mt-3 grid items-start gap-2 text-sm sm:grid-cols-2">
          <details className="rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer font-medium">Dicas de leitura do arquivo</summary>
            <figure className="mt-3 space-y-2">
              <figcaption id="import-read-example" className="text-xs font-medium text-muted">Exemplo: planilha de controle financeiro</figcaption>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs" aria-labelledby="import-read-example">
                  <thead className="bg-emerald-50 text-emerald-900 [&_th]:bg-emerald-50 [&_th]:text-emerald-900">
                    <tr>
                      <td className="px-2 py-2 font-medium">1</td>
                      <th scope="col" className="px-2 py-2">Data</th>
                      <th scope="col" className="px-2 py-2">Histórico</th>
                      <th scope="col" className="px-2 py-2">Movimento</th>
                      <th scope="col" className="px-2 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr><td className="p-2 text-muted">2</td><td className="whitespace-nowrap p-2">03/12/2026</td><td className="p-2">Venda no balcão</td><td className="p-2">Receita</td><td className="p-2 text-right tabular-nums">150,00</td></tr>
                    <tr><td className="p-2 text-muted">3</td><td className="whitespace-nowrap p-2">04/12/2026</td><td className="p-2">Material de escritório</td><td className="p-2">Despesa</td><td className="p-2 text-right tabular-nums">45,90</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted"><strong>Linha 1:</strong> comece pelos títulos, sem colocar “Controle de dezembro” acima deles. Os lançamentos vêm logo abaixo. Pode manter os nomes das suas colunas.</p>
            </figure>
          </details>
          <details className="rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer font-medium">Modelo CSV (opcional)</summary>
            <button className="btn-secondary mt-2" type="button" onClick={downloadTemplate}>
              <Download className="h-4 w-4" /> Baixar modelo CSV
            </button>
            {templateError && <div className="alert-error mt-2" role="alert">{templateError}</div>}
          </details>
        </div>
      </div>

      {batch && (
        <section className="space-y-5" aria-label="Importação selecionada">
          <div className="panel">
            <div className="table-header">
              <div>
                <h2 ref={detailHeading} tabIndex={-1} className="panel-title scroll-mt-4">{batch.filename}</h2>
                <p className="section-subtitle">
                  {statusText(batch.status)} · {batch.file_type.toUpperCase()} · Prévia de até 10 linhas
                </p>
              </div>
            </div>
            <div className="table-wrap responsive-cards">
              <table aria-label="Prévia das linhas da planilha">
                <thead className="sr-only sm:not-sr-only">
                  <tr>{headers.map((header) => <th scope="col" key={header}>{header}</th>)}</tr>
                </thead>
                <tbody>
                  {batch.preview_rows.map((row, index) => (
                    <tr key={index}>
                      {headers.map((header) => <td data-label={header} key={header}>{row[header] ?? ""}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {confirmed ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">Importação confirmada. <a className="font-medium underline" href="#/transactions">Ver lançamentos</a></div>
          ) : (
            <div className="panel space-y-4">
              <div>
                <h2 className="panel-title">Mapeie as colunas da sua planilha</h2>
                <p className="section-subtitle">Escolha a coluna da sua planilha em cada menu. Campos com * são obrigatórios.</p>
              </div>
              <fieldset className="flex flex-wrap gap-x-6 gap-y-2 text-sm" disabled={busy}>
                <legend className="mb-2 font-medium">Como os valores estão organizados?</legend>
                <div className="grid w-full gap-2 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 p-3 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                    <input type="radio" className="mt-0.5 accent-emerald-700" name="import-mode" checked={mappingMode === "single"} onChange={() => changeMappingMode("single")} aria-labelledby="import-mode-single-title" aria-describedby="import-mode-single" />
                    <span><span id="import-mode-single-title" className="block font-medium">Uma coluna de valor + tipo</span><span id="import-mode-single" className="text-xs text-muted">Ex.: “Total” informa o valor e “Movimento” informa receita ou despesa.</span></span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 p-3 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                    <input type="radio" className="mt-0.5 accent-emerald-700" name="import-mode" checked={mappingMode === "split"} onChange={() => changeMappingMode("split")} aria-labelledby="import-mode-split-title" aria-describedby="import-mode-split" />
                    <span><span id="import-mode-split-title" className="block font-medium">Entrada e saída em colunas separadas</span><span id="import-mode-split" className="text-xs text-muted">Ex.: “Recebimentos” e “Pagamentos”. Só uma coluna tem valor por linha.</span></span>
                  </label>
                </div>
                <p className="text-xs text-muted">Os valores devem ser maiores que zero.</p>
              </fieldset>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {mappingFields.filter(([field]) => mappingMode === "single"
                  ? field !== "income_amount_column" && field !== "expense_amount_column"
                  : field !== "type_column" && field !== "amount_column").map(([field, label]) => {
                  const optional = field === "due_date_column" || field === "payment_method_column" || field === "notes_column";
                  const selectedColumn = mapping[field];
                  const example = selectedColumn ? batch.preview_rows.map((row) => row[selectedColumn]).find((value) => value?.trim()) : null;
                  const helperId = `example-${field}`;
                  return <div className="field min-w-0" key={field}>
                    <label htmlFor={`mapping-${field}`}>{label}{!optional && <span aria-hidden="true"> *</span>}</label>
                    <select id={`mapping-${field}`} aria-required={!optional} aria-describedby={helperId} disabled={busy} value={selectedColumn ?? ""} onChange={(event) => {
                      setMapping({ ...mapping, [field]: event.target.value });
                      setMappingDirty(true);
                    }}>
                      <option value="">{optional ? "Não importar este campo" : "Selecione a coluna"}</option>
                      {columns}
                    </select>
                    <small id={helperId} className="break-words text-xs text-muted">
                      {selectedColumn ? (example ? `Exemplo do arquivo: ${example.length > 80 ? example.slice(0, 80) + "…" : example}` : "Sem valor na prévia desta coluna.") : (optional ? "Opcional" : "Obrigatório")}
                    </small>
                  </div>;
                })}
              </div>
              <div className="flex flex-wrap gap-3">
                <button className="btn-primary" disabled={!canValidate || busy} onClick={() => validate.mutate()}>
                  {validate.isPending ? "Validando…" : "Validar planilha"}
                </button>
                <button
                  className="btn-secondary"
                  disabled={!canConfirm || busy}
                  onClick={() => confirm.mutate()}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {confirm.isPending ? "Confirmando…" : "Confirmar importação"}
                </button>
              </div>
              {(validate.error || confirm.error) && <div className="alert-error" role="alert">{validate.error?.message ?? confirm.error?.message}</div>}
              {mappingDirty && batch.status !== "uploaded" && <p className="text-sm text-muted">Valide novamente depois de alterar as colunas.</p>}
            </div>
          )}

          {batch.summary && (
            <div className="grid gap-4 md:grid-cols-4">
              <div className="metric"><p>Total de linhas</p><strong>{batch.summary.total_rows}</strong></div>
              <div className="metric"><p>Linhas válidas</p><strong>{batch.summary.valid_rows}</strong></div>
              <div className="metric"><p>Entradas</p><strong>{money(batch.summary.income_total)}</strong></div>
              <div className="metric"><p>Saídas</p><strong>{money(batch.summary.expense_total)}</strong></div>
            </div>
          )}

          {(batch.validation_errors.length > 0 || batch.duplicate_warnings.length > 0) && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="panel">
                <h2 className="panel-title">Erros de validação</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {batch.validation_errors.map((error, index) => (
                    <li className="alert-error" key={index}>
                      Linha {error.row_number}: {error.message}
                      {error.value ?` Valor recebido: ${error.value}` : ""}
                    </li>
                  ))}
                  {batch.validation_errors.length === 0 && <li className="text-muted">Nenhum erro.</li>}
                </ul>
              </div>
              <div className="panel">
                <h2 className="panel-title">Possíveis duplicidades</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {batch.duplicate_warnings.map((warning, index) => (
                    <li className="alert-warning" key={index}>
                      Linha {warning.row_number}: {warning.message}
                    </li>
                  ))}
                  {batch.duplicate_warnings.length === 0 && <li className="text-muted">Nenhum aviso.</li>}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}

      <dialog ref={historyDialog} aria-labelledby="import-history-title"
        className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-0 text-inherit shadow-xl backdrop:bg-slate-950/50"
        onCancel={(event) => { event.preventDefault(); if (!openBatch.isPending) closeHistory(); }}>
        <div className="space-y-4 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="import-history-title" className="panel-title">Histórico de importações</h2>
              <p className="section-subtitle">Selecione uma planilha para ver os detalhes ou retomar uma importação.</p>
            </div>
            <button className="btn-secondary" type="button" autoFocus disabled={openBatch.isPending} onClick={closeHistory} aria-label="Fechar histórico">
              <X className="h-4 w-4" />
            </button>
          </div>
          {openBatch.isPending && <p className="text-sm text-muted" role="status">Abrindo importação.</p>}
          {openBatch.error && <div className="alert-error" role="alert">{openBatch.error.message}</div>}
          {replacement && (
            <div className="alert-warning space-y-2" role="group" aria-label="Alterações não salvas">
              <p>Você tem alterações de colunas não salvas. Abrir <strong>{replacement.filename}</strong> descarta esses ajustes.</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary" type="button" onClick={() => setReplacement(null)}>Cancelar troca</button>
                <button className="btn-primary" type="button" onClick={() => { openBatch.mutate(replacement.id); setReplacement(null); }}>Descartar ajustes e abrir</button>
              </div>
            </div>
          )}
          {historyOpen && history.isPending && <p className="text-sm text-muted" role="status">Carregando histórico…</p>}
          {history.isError && (
            <div className="alert-error" role="alert">
              Não foi possível carregar o histórico.{" "}
              <button className="underline" type="button" onClick={() => void history.refetch()}>Tentar novamente</button>
            </div>
          )}
          {history.isSuccess && history.data.items.length === 0 && <p className="text-sm text-muted">Nenhuma importação nesta página.</p>}
          {history.data && history.data.items.length > 0 && (
            <ul className="space-y-2" aria-label="Planilhas importadas">
              {history.data.items.map((item) => (
                <li key={item.id}>
                  <button className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 disabled:opacity-60"
                    type="button" aria-label={`${item.status === "confirmed" ? "Ver detalhes de" : "Retomar"} ${item.filename}`}
                    disabled={busy} onClick={() => chooseHistory(item)}>
                    <span className="min-w-0">
                      <span className="block break-all font-medium">{item.filename}</span>
                      <span className="mt-1 block text-xs text-muted">
                        Enviado em {historyDate(item.created_at)}
                        {item.valid_rows !== null && ` · ${item.valid_rows} ${item.valid_rows === 1 ? "linha válida" : "linhas válidas"}`}
                        {item.confirmed_at && ` · Confirmado em ${historyDate(item.confirmed_at)}`}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${item.status === "confirmed" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{statusText(item.status)}</span>
                      <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(historyPage > 1 || history.data?.has_more) && (
            <nav className="flex flex-wrap items-center justify-end gap-2 text-sm" aria-label="Páginas do histórico de importações">
              <button className="btn-secondary" type="button" disabled={historyPage === 1 || history.isFetching} onClick={() => setHistoryPage((page) => page - 1)}>Anterior</button>
              <span>Página {historyPage}</span>
              <button className="btn-secondary" type="button" disabled={!history.data?.has_more || history.isFetching} onClick={() => setHistoryPage((page) => page + 1)}>Próxima</button>
            </nav>
          )}
        </div>
      </dialog>
    </section>
  );
}
