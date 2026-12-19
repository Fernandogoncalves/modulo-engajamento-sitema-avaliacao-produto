import "server-only";
import { nanoid } from "nanoid";
import type { NpsInput } from "@/lib/validations/nps";
import { supabaseAdmin } from "@/server/supabase";

// Somente score e comment: nada que identifique o visitante (sem nome, e-mail, IP, cookie ou conta).
export async function saveNpsResponse(
  input: NpsInput,
): Promise<{ id: string }> {
  const { data, error } = await supabaseAdmin
    .from("nps_responses")
    .insert({
      id: nanoid(),
      score: input.score,
      comment: input.comment,
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(`Falha ao salvar a resposta NPS: ${error.message}`);
  }

  return data;
}
