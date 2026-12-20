// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

import { NpsForm } from "./nps-form";

const submitButton = () => screen.getByRole("button", { name: "Enviar" });

function pickScore(score: number) {
  fireEvent.click(screen.getByRole("button", { name: `Nota ${score} de 10` }));
}

describe("NpsForm", () => {
  beforeEach(() => {
    router.push.mockReset();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("mostra 11 botões de nota com rótulos de 0 a 10", () => {
    render(<NpsForm />);
    for (let score = 0; score <= 10; score++) {
      expect(
        screen.getByRole("button", { name: `Nota ${score} de 10` }),
      ).toBeTruthy();
    }
  });

  it("mantém o botão de envio desabilitado até escolher uma nota", async () => {
    render(<NpsForm />);
    expect((submitButton() as HTMLButtonElement).disabled).toBe(true);

    pickScore(7);

    await waitFor(() => {
      expect((submitButton() as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it("ignora cliques repetidos durante o envio (uma única chamada de fetch)", async () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    render(<NpsForm />);
    pickScore(9);
    await waitFor(() => {
      expect((submitButton() as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(submitButton());
    fireEvent.click(submitButton());

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  it("mostra alert vermelho em erro 500, reabilita o botão e mantém o comentário", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: "Erro interno" }), { status: 500 }),
    );
    render(<NpsForm />);
    pickScore(4);
    fireEvent.change(screen.getByLabelText(/comentário/i), {
      target: { value: "quero uma funcionalidade" },
    });

    await waitFor(() => {
      expect((submitButton() as HTMLButtonElement).disabled).toBe(false);
    });
    fireEvent.click(submitButton());

    expect(await screen.findByRole("alert")).toBeTruthy();
    await waitFor(() => {
      expect((submitButton() as HTMLButtonElement).disabled).toBe(false);
    });
    expect(
      (screen.getByLabelText(/comentário/i) as HTMLTextAreaElement).value,
    ).toBe("quero uma funcionalidade");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("navega para /nps/obrigado quando a API responde 201", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ id: "abc" }), { status: 201 }),
    );
    render(<NpsForm />);
    pickScore(10);

    await waitFor(() => {
      expect((submitButton() as HTMLButtonElement).disabled).toBe(false);
    });
    fireEvent.click(submitButton());

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith("/nps/obrigado");
    });
  });
});
