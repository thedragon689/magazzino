import type { UserRepository } from "../repositories/userRepository";
import type { CompanyRepository } from "../repositories/companyRepository";
import { hashPassword, verifyPassword } from "../../utils/password";
import { signToken } from "../../utils/jwt";
import { ConflictError, UnauthorizedError, BadRequestError } from "../utils/errors";
import type { RegisterInput, LoginInput } from "../validators/authValidators";
import { db } from "../../config/db";
import { createUserRepository } from "../repositories/userRepository";
import { createCompanyRepository } from "../repositories/companyRepository";

function authResponse(user: {
  id: string;
  email: string;
  role: string;
  companyId: string;
}) {
  const token = signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    companyId: user.companyId,
  });
  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    },
  };
}

export function createAuthService(userRepo: UserRepository, _companyRepo: CompanyRepository) {
  return {
    /** ADMIN invite: new user in the same company as the requester. */
    async register(input: RegisterInput, companyId: string) {
      if (!companyId) throw new BadRequestError("companyId richiesto");
      const existing = await userRepo.findByEmail(input.email);
      if (existing) {
        throw new ConflictError("Email già registrata");
      }
      const passwordHash = await hashPassword(input.password);
      const user = await userRepo.create({
        email: input.email,
        passwordHash,
        role: input.role ?? "VIEWER",
        companyId,
      });
      return authResponse(user);
    },

    /**
     * Self-serve signup: creates a new company + first ADMIN in one transaction.
     */
    async registerPublic(input: { email: string; password: string }) {
      const existing = await userRepo.findByEmail(input.email);
      if (existing) {
        throw new ConflictError("Email già registrata");
      }
      const passwordHash = await hashPassword(input.password);
      const local = input.email.split("@")[0] || "Azienda";
      const companyName = `Azienda ${local}`;

      const user = await db.transaction(async (tx) => {
        const companyRepoTx = createCompanyRepository(tx);
        const userRepoTx = createUserRepository(tx);
        const company = await companyRepoTx.create({ name: companyName });
        return userRepoTx.create({
          email: input.email,
          passwordHash,
          role: "ADMIN",
          companyId: company.id,
        });
      });

      return authResponse(user);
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
      return authResponse(user);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
