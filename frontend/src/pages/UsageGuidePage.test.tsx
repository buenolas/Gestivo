import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetchVideo } from "../api";
import { usageGuideVideos } from "../lib/usageGuide";
import { UsageGuidePage } from "./UsageGuidePage";

vi.mock("../api", () => ({ apiFetchVideo: vi.fn() }));

const createObjectURL = vi.fn(() => "blob:gestivo-test");
const revokeObjectURL = vi.fn();
beforeEach(() => {
  vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }));
  vi.mocked(apiFetchVideo).mockReset();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
});

describe("Guia de Uso", () => {
  it("lista as 11 aulas sem buscar vídeos antes de pedir reprodução", () => {
    render(<UsageGuidePage />);
    const list = within(screen.getByRole("region", { name: "Todas as aulas" }));
    expect(list.getAllByRole("button")).toHaveLength(11);
    expect(usageGuideVideos.map((video) => video.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(list.getByRole("button", { name: /Visão Geral/ })).toHaveAttribute("aria-current", "true");
    expect(apiFetchVideo).not.toHaveBeenCalled();
    expect(document.querySelector("iframe,video")).toBeNull();
    expect(screen.queryByRole("link", { name: /Drive/i })).toBeNull();
  });

  it("usa o player nativo e libera o vídeo anterior ao trocar de aula", async () => {
    vi.mocked(apiFetchVideo).mockResolvedValue(new Blob(["fixture"], { type: "video/mp4" }));
    render(<UsageGuidePage />);
    fireEvent.click(screen.getByRole("button", { name: "Assistir aula" }));
    const player = await screen.findByLabelText("Vídeo: Visão Geral");
    expect(player.tagName).toBe("VIDEO");
    expect(player).toHaveAttribute("src", "blob:gestivo-test");
    expect(apiFetchVideo).toHaveBeenLastCalledWith("/usage-guide/videos/1", expect.any(AbortSignal));

    fireEvent.click(screen.getByRole("button", { name: /Plano e Assinatura/ }));
    expect(screen.getByRole("heading", { name: "Plano e Assinatura" })).toBeInTheDocument();
    expect(document.querySelector("video")).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:gestivo-test");

    fireEvent.click(screen.getByRole("button", { name: "Assistir aula" }));
    await screen.findByLabelText("Vídeo: Plano e Assinatura");
    expect(apiFetchVideo).toHaveBeenLastCalledWith("/usage-guide/videos/11", expect.any(AbortSignal));
  });

  it("mostra um erro sem redirecionar e permite tentar novamente", async () => {
    vi.mocked(apiFetchVideo).mockRejectedValueOnce(new Error("Falha"));
    vi.mocked(apiFetchVideo).mockResolvedValueOnce(new Blob(["fixture"], { type: "video/mp4" }));
    render(<UsageGuidePage />);
    fireEvent.click(screen.getByRole("button", { name: "Assistir aula" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await waitFor(() => expect(screen.getByLabelText("Vídeo: Visão Geral")).toBeInTheDocument());
  });
});
