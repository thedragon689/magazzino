import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { AuthService } from "../services/authService";

export function createAuthController(authService: AuthService) {
  return {
    async register(req: AuthRequest, res: Response): Promise<void> {
      const result = await authService.register(req.body);
      res.status(201).json(result);
    },

    /** Registrazione pubblica: crea utente con ruolo VIEWER (nessun auth richiesto) */
    async registerPublic(req: AuthRequest, res: Response): Promise<void> {
      const result = await authService.register({ ...req.body, role: "VIEWER" });
      res.status(201).json(result);
    },

    async login(req: AuthRequest, res: Response): Promise<void> {
      const result = await authService.login(req.body);
      res.json(result);
    },
  };
}
