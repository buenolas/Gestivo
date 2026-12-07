import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, Clock3, Play } from "lucide-react";
import { apiFetchVideo } from "../api";
import { usageGuideVideos } from "../lib/usageGuide";

export function UsageGuidePage() {
  const [selectedNumber, setSelectedNumber] = useState<number>(usageGuideVideos[0].number);
  const [requested, setRequested] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lesson = usageGuideVideos.find(({ number }) => number === selectedNumber) ?? usageGuideVideos[0];

  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    let url: string | null = null;
    apiFetchVideo("/usage-guide/videos/" + selectedNumber, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setVideoUrl(url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setVideoError(true);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [requested, selectedNumber, attempt]);

  function retryVideo() {
    setVideoError(false);
    setRequested(true);
    setAttempt((current) => current + 1);
  }

  function failVideo() {
    setRequested(false);
    setVideoUrl(null);
    setVideoError(true);
  }

  function selectLesson(number: (typeof usageGuideVideos)[number]["number"]) {
    if (number === selectedNumber) return;
    setSelectedNumber(number);
    setRequested(false);
    setVideoUrl(null);
    setVideoError(false);
  }

  return (
    <section aria-labelledby="usage-guide-title" className="mx-auto max-w-6xl space-y-5">
      <header className="rounded-xl border border-line bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <BookOpen aria-hidden="true" className="h-4 w-4" /> Aprenda no seu ritmo
        </div>
        <h2 id="usage-guide-title" className="mt-2 text-2xl font-bold text-ink sm:text-3xl">Guia de Uso do Gestivo</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          {usageGuideVideos.length} vídeos rápidos para aprender a usar as principais áreas do Gestivo. Escolha uma aula para começar.
        </p>
      </header>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(17rem,1fr)] xl:items-start">
        <article className="min-w-0 overflow-hidden rounded-xl border border-line bg-white" aria-labelledby="usage-guide-lesson">
          <div className="aspect-video bg-ink text-white">
            {videoUrl ? (
              <video
                className="block h-full w-full"
                src={videoUrl}
                aria-label={"Vídeo: " + lesson.title}
                controls
                autoPlay
                playsInline
                onError={failVideo}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
                {videoError && <p role="alert" className="text-sm text-slate-200">Não consegui carregar o vídeo agora.</p>}
                <button
                  type="button"
                  disabled={requested && !videoError}
                  onClick={retryVideo}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-ink hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-60"
                >
                  <Play aria-hidden="true" className="h-4 w-4" />
                  {videoError ? "Tentar novamente" : requested ? "Carregando vídeo…" : "Assistir aula"}
                </button>
              </div>
            )}
          </div>
          <div className="space-y-3 p-4 sm:p-5">
            <div aria-live="polite">
              <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                Aula {lesson.number} de {usageGuideVideos.length}
                <span aria-hidden="true">·</span>
                <Clock3 aria-hidden="true" className="h-3.5 w-3.5" /> {lesson.duration}
              </p>
              <h3 id="usage-guide-lesson" className="mt-1 text-xl font-bold text-ink">{lesson.title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">{lesson.description}</p>
            </div>
          </div>
        </article>

        <section aria-labelledby="usage-guide-list" className="min-w-0 rounded-xl border border-line bg-white p-3 sm:p-4">
          <h3 id="usage-guide-list" className="px-2 pb-3 text-base font-bold text-ink">Todas as aulas</h3>
          <ol className="space-y-1">
            {usageGuideVideos.map((video) => {
              const active = lesson.number === video.number;
              return (
                <li key={video.number}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg border px-2.5 py-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${active ? "border-emerald-200 bg-emerald-50" : "border-transparent hover:bg-slate-50"}`}
                    onClick={() => selectLesson(video.number)}
                  >
                    <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-slate-100 text-xs font-bold text-slate-700">
                      {String(video.number).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{video.title}</span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-600">{video.duration}</span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </section>
  );
}
