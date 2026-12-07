import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usageGuideVideos } from "../lib/usageGuide";
import { isGuideVideoAvailable } from "../lib/usageGuideMedia";
import { UsageGuidePage } from "./UsageGuidePage";

vi.mock("../lib/usageGuideMedia", async (importOriginal) => ({
  ...await importOriginal<typeof import("../lib/usageGuideMedia")>(),
  isGuideVideoAvailable: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(isGuideVideoAvailable).mockReturnValue(true);
});


afterEach(cleanup);

describe("Guia de Uso", () => {
  it("lista as 11 aulas sem buscar vídeos antes de pedir reprodução", () => {
    render(<UsageGuidePage />);
    const list = within(screen.getByRole("region", { name: "Todas as aulas" }));
    expect(list.getAllByRole("button")).toHaveLength(11);
    expect(usageGuideVideos.map((video) => video.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(list.getByRole("button", { name: /Visão Geral/ })).toHaveAttribute("aria-current", "true");
    expect(document.querySelector("iframe,video")).toBeNull();
    expect(screen.queryByRole("link", { name: /Drive/i })).toBeNull();
  });

  it("não mostra botão de reprodução quando a aula ainda não foi publicada", () => {
    vi.mocked(isGuideVideoAvailable).mockReturnValue(false);
    render(<UsageGuidePage />);
    expect(screen.getByText("Vídeo em preparação.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assistir aula" })).toBeNull();
    expect(document.querySelector("video")).toBeNull();
  });

  it("carrega somente a aula solicitada pelo endereço estático do próprio Gestivo", () => {
    render(<UsageGuidePage />);
    fireEvent.click(screen.getByRole("button", { name: "Assistir aula" }));
    const player = screen.getByLabelText("Vídeo: Visão Geral");
    expect(player.tagName).toBe("VIDEO");
    expect(player).toHaveAttribute("src", "/guide-videos/01.mp4");
    expect(player).toHaveAttribute("controls");

    fireEvent.click(screen.getByRole("button", { name: /Plano e Assinatura/ }));
    expect(screen.getByRole("heading", { name: "Plano e Assinatura" })).toBeInTheDocument();
    expect(document.querySelector("video")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Assistir aula" }));
    expect(screen.getByLabelText("Vídeo: Plano e Assinatura")).toHaveAttribute("src", "/guide-videos/11.mp4");
  });

  it("mostra um erro de reprodução e permite tentar a mesma aula novamente", () => {
    render(<UsageGuidePage />);
    fireEvent.click(screen.getByRole("button", { name: "Assistir aula" }));
    fireEvent.error(screen.getByLabelText("Vídeo: Visão Geral"));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(document.querySelector("video")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(screen.getByLabelText("Vídeo: Visão Geral")).toHaveAttribute("src", "/guide-videos/01.mp4");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
