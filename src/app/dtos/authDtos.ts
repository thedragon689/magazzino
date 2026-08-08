export interface RegisterBody {
  email: string;
  password: string;
  role?: "ADMIN" | "OPERATOR" | "WAREHOUSE" | "VIEWER";
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    role: string;
    companyId: string;
  };
}
