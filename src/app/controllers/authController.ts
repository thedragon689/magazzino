import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { AuthService } from "../services/authService";
import { env } from "../../config/env";
import { ForbiddenError } from "../utils/errors";
import { requireCompanyId } from "../utils/tenant";

export function createAuthController(authService: AuthService) {
  return {
    async register(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const result = await authService.register(req.body, companyId);
      res.status(201).json(result);
    },

    /** Self-serve: nuova azienda + primo ADMIN */
    async registerPublic(req: AuthRequest, res: Response): Promise<void> {
      if (!env.ALLOW_PUBLIC_REGISTER) {
        throw new ForbiddenError(
          "Registrazione pubblica disabilitata. Contatta un amministratore."
        );
      }
      const result = await authService.registerPublic(req.body);
      res.status(201).json(result);
    },

    async publicConfig(_req: AuthRequest, res: Response): Promise<void> {
      res.json({ publicRegistration: env.ALLOW_PUBLIC_REGISTER });
    },

    async login(req: AuthRequest, res: Response): Promise<void> {
      const result = await authService.login(req.body);
      res.json(result);
    },
  };
}
