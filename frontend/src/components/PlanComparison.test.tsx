import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Plan } from "../types";
import { PlanComparison } from "./PlanComparison";

const timestamp = "2026-12-02T12:00:00Z";
const plans: Plan[] = [
  {
    id: "basic-id",
    name: "Básico",
    slug: "basic",
    billing_cycle: "monthly",
    duration_months: 1,
    price: "10.90",
    feature_codes: ["dashboard", "transactions", "payables", "receivables", "categories", "contacts"],
    ai_daily_limit: 0,
    is_active: true,
    description: null,
    created_at: timestamp,
    updated_at: timestamp,
  },
  {
    id: "intermediate-id",
    name: "Intermediário",
    slug: "intermediate",
    billing_cycle: "monthly",
    duration_months: 1,
    price: "21.90",
    feature_codes: ["dashboard", "assistant", "transactions", "payables", "receivables", "categories", "contacts"],
    ai_daily_limit: 2,
    is_active: true,
    description: null,
    created_at: timestamp,
    updated_at: timestamp,
  },
];

describe("PlanComparison", () => {
  it("shows plan prices, resource availability, and AI limits from the plan catalog", () => {
    const { container } = render(<PlanComparison plans={plans} currentPlanSlug="basic" />);
    const desktopTable = container.querySelector(".plan-comparison-table");
    expect(desktopTable).not.toBeNull();
    const desktop = within(desktopTable as HTMLElement);

    expect(desktop.getByText("R$ 10,90")).toBeInTheDocument();
    expect(desktop.getByText("R$ 21,90")).toBeInTheDocument();
    expect(desktop.getAllByText("Não incluído").length).toBeGreaterThan(0);
    expect(desktop.getByText("2 interações por dia")).toBeInTheDocument();
    expect(desktop.getByText("Plano atual")).toBeInTheDocument();

    const importsRow = desktop.getByRole("row", { name: /Importação CSV e XLSX/ });
    expect(within(importsRow).getAllByText("Não incluído")).toHaveLength(2);
  });

});
