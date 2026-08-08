import type { JwtPayload } from "../../utils/jwt";
import { UnauthorizedError } from "../utils/errors";

/**
 * Company id from JWT — required for all tenant-scoped operations.
 * Missing claim → 401 so clients clear the session and re-login.
 */
export function requireCompanyId(user?: JwtPayload): string {
  const companyId = user?.companyId;
  if (!companyId) {
    throw new UnauthorizedError(
      "Sessione non valida o senza azienda: effettua di nuovo l'accesso"
    );
  }
  return companyId;
}
