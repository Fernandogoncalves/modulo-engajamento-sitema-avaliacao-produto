import { TRPCError } from "@trpc/server";
import { signUpSchema } from "@/lib/validations/sign-up";
import { EmailAlreadyRegisteredError, signUp } from "@/server/account/sign-up";
import { publicProcedure, router } from "../init";

export const appRouter = router({
  account: router({
    signUp: publicProcedure.input(signUpSchema).mutation(async ({ input }) => {
      try {
        const account = await signUp(input);
        return { id: account.id, email: account.email };
      } catch (error) {
        if (error instanceof EmailAlreadyRegisteredError) {
          throw new TRPCError({ code: "CONFLICT", message: error.message });
        }
        throw error;
      }
    }),
  }),
});

export type AppRouter = typeof appRouter;
