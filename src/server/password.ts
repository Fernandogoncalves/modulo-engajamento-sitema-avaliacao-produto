import bcrypt from "bcryptjs";

// Custo 12: ~190 ms por hash nesta máquina, dentro da recomendação da OWASP (custo >= 10).
const COST_FACTOR = 12;

export async function hashPassword(
  password: string,
): Promise<{ hash: string; salt: string }> {
  const salt = await bcrypt.genSalt(COST_FACTOR);
  const hash = await bcrypt.hash(password, salt);
  return { hash, salt };
}
