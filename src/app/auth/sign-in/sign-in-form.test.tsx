// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const { SignInForm } = await import("./sign-in-form");

describe("SignInForm", () => {
  beforeEach(() => {
    push.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("não envia enquanto e-mail é inválido", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<SignInForm />);
    fireEvent.change(screen.getByLabelText(/^e-mail$/i), {
      target: { value: "x" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));
    await waitFor(() =>
      expect(screen.getByText(/e-mail válido/i)).toBeTruthy(),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mostra alert vermelho com a mensagem da API em 401 e não navega", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "E-mail ou senha inválidos" }), {
          status: 401,
        }),
      ),
    );
    render(<SignInForm />);
    fireEvent.change(screen.getByLabelText(/^e-mail$/i), {
      target: { value: "a@b.com" },
    });
    fireEvent.change(screen.getByLabelText(/^senha$/i), {
      target: { value: "errada" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));
    expect(await screen.findByText("E-mail ou senha inválidos")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("navega para / em 200", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ id: "1" }), { status: 200 }),
        ),
    );
    render(<SignInForm />);
    fireEvent.change(screen.getByLabelText(/^e-mail$/i), {
      target: { value: "a@b.com" },
    });
    fireEvent.change(screen.getByLabelText(/^senha$/i), {
      target: { value: "certa" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });
});
