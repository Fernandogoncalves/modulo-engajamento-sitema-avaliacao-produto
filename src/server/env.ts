function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente ausente: ${name}`);
  }
  return value;
}

export const env = {
  supabaseUrl: requireEnv("SUPABASE_URL"),
  supabaseSecretKey: requireEnv("SUPABASE_SECRET_KEY"),
  // Lazy: só exige SESSION_SECRET quando a sessão é usada (não quebra o sign-up nem o build sem ela).
  get sessionSecret(): string {
    return requireEnv("SESSION_SECRET");
  },
};
