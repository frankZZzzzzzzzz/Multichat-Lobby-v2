export type AuthContextType = {
  userID: number | null;
  setUserID: (userId: number) => void;
  refreshUser: () => void;
  logout: () => void;
};
export type AuthenticationResult = AuthenticationSuccess | AuthenticationFailure
export type AuthenticationSuccess = {
  success: true;
  userID: number;
}
export type AuthenticationFailure = {
  success: false;
  error: "Invalid Credentials" | "Authentication Error";
}
export type SessionValidationResult = {
  valid: true;
  userID: number;
} | {
  valid: false;
}