import type { UserRepository } from "../repositories/userRepository";
import { hashPassword, verifyPassword } from "../../utils/password";
import { signToken } from "../../utils/jwt";
import { ConflictError, UnauthorizedError } from "../utils/errors";
import type { RegisterInput, LoginInput } from "../validators/authValidators";

export function createAuthService(userRepo: UserRepository) {
  return {
    async register(input: RegisterInput) {
      const existing = await userRepo.findByEmail(input.email);
      if (existing) {
        throw new ConflictError("Email già registrata");
      }
      const passwordHash = await hashPassword(input.password);
      const user = await userRepo.create({
        email: input.email,
        passwordHash,
        role: input.role ?? "VIEWER",
      });
      const token = signToken({ sub: user.id, email: user.email, role: user.role });
      return {
        token,
        user: { id: user.id, email: user.email, role: user.role },
      };
    },

    async login(input: LoginInput) {
      const user = await userRepo.findByEmail(input.email);
      if (!user) {
        throw new UnauthorizedError("Credenziali non valide");
      }
      let ok = false;
      try {
        ok = await verifyPassword(user.passwordHash, input.password);
      } catch {
        throw new UnauthorizedError("Credenziali non valide");
      }
      if (!ok) {
        throw new UnauthorizedError("Credenziali non valide");
      }
      const token = signToken({ sub: user.id, email: user.email, role: user.role });
      return {
        token,
        user: { id: user.id, email: user.email, role: user.role },
      };
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
