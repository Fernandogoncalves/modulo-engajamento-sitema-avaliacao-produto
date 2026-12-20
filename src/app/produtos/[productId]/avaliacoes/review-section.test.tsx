// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import { ReviewSection } from "./review-section";

const emptyResult = {
  items: [],
  nextCursor: null,
  summary: { count: 0, average: null },
};

const existingItem = {
  id: "rev_1",
  rating: 4,
  comment: "<img src=x onerror=alert(1)>",
  createdAt: "2026-12-19T10:00:00.000Z",
  firstName: "Ana",
  lastName: "Souza",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ReviewSection", () => {
  it("escapa HTML do comentário e renderiza como texto", () => {
    const { container } = render(
      <ReviewSection
        productId="prod_1"
        initialResult={{
          items: [existingItem],
          nextCursor: null,
          summary: { count: 1, average: 4 },
        }}
        isLoggedIn={false}
      />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();
  });

  it("visitante não vê formulário e vê link para /auth/sign-in", () => {
    render(
      <ReviewSection
        productId="prod_1"
        initialResult={emptyResult}
        isLoggedIn={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Enviar avaliação" }),
    ).toBeNull();
    const link = screen.getByRole("link", { name: /entrar/i });
    expect(link.getAttribute("href")).toBe("/auth/sign-in");
  });

  it("envia nota e comentário e mostra a avaliação na lista após 201, sem recarregar", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ review: { id: "rev_2" } }), {
          status: 201,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: "rev_2",
                rating: 5,
                comment: "Muito bom",
                createdAt: "2026-12-19T11:00:00.000Z",
                firstName: "Bruno",
                lastName: "Lima",
              },
            ],
            nextCursor: null,
            summary: { count: 1, average: 5 },
          }),
          { status: 200 },
        ),
      );

    render(
      <ReviewSection
        productId="prod_1"
        initialResult={emptyResult}
        isLoggedIn={true}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "5 estrelas" }));
    fireEvent.change(screen.getByLabelText(/comentário/i), {
      target: { value: "Muito bom" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar avaliação" }));

    expect(await screen.findByText("Bruno Lima")).toBeTruthy();
    expect(screen.getByText("Muito bom")).toBeTruthy();

    const [postUrl, postInit] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(postUrl).toBe("/api/v1/reviews");
    expect(JSON.parse(String(postInit.body))).toEqual({
      productId: "prod_1",
      rating: 5,
      comment: "Muito bom",
    });
  });

  it("mostra alert vermelho com a mensagem da API em 409", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Você já avaliou este produto" }), {
        status: 409,
      }),
    );

    render(
      <ReviewSection
        productId="prod_1"
        initialResult={emptyResult}
        isLoggedIn={true}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "4 estrelas" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar avaliação" }));

    const alert = await screen.findByRole("alert");
    await waitFor(() =>
      expect(alert.textContent).toContain("Você já avaliou este produto"),
    );
  });
});
