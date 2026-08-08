export type UserRole = "ADMIN" | "OPERATOR" | "WAREHOUSE" | "VIEWER";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSafe {
  id: string;
  email: string;
  role: UserRole;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
}
