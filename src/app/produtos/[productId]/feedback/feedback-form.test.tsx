// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeedbackForm } from "./feedback-form";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function chooseScore(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

describe("FeedbackForm", () => {
  it("mostra erro de validação e não envia sem comentário", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<FeedbackForm productId="prod_1" />);

    chooseScore("4 estrelas");
    fireEvent.click(screen.getByRole("button", { name: "Enviar feedback" }));

    expect(await screen.findByText("Escreva um comentário")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envia nota e comentário e confirma o envio com status 201", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ feedback: { id: "fb_1" } }), {
        status: 201,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<FeedbackForm productId="prod_1" />);

    chooseScore("5 estrelas");
    fireEvent.change(screen.getByLabelText("Comentário"), {
      target: { value: "Excelente" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar feedback" }));

    expect(await screen.findByText("Feedback enviado. Obrigado!")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/feedbacks",
      expect.objectContaining({ method: "POST" }),
    );
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(sent).toEqual({
      productId: "prod_1",
      score: 5,
      comment: "Excelente",
    });
  });

  it("mostra alert vermelho com a mensagem da API quando o produto não existe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Produto não encontrado" }), {
          status: 404,
        }),
      ),
    );
    render(<FeedbackForm productId="prod_x" />);

    chooseScore("3 estrelas");
    fireEvent.change(screen.getByLabelText("Comentário"), {
      target: { value: "ok" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar feedback" }));

    await waitFor(() =>
      expect(screen.getByText("Produto não encontrado")).toBeTruthy(),
    );
  });
});
