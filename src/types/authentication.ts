import type { UserID } from "./brand";
export type AuthContextType = {
  userID: UserID | null;
  setUserID: (userId: UserID) => void;
  refreshUser: () => void;
  logout: () => void;
};
export type AuthenticationResult = AuthenticationSuccess | AuthenticationFailure
export type AuthenticationSuccess = {
  success: true;
  userID: UserID;
}
export type AuthenticationFailure = {
  success: false;
  error: "Invalid Credentials" | "Authentication Error";
}
export type SessionValidationResult = {
  valid: true;
  userID: UserID;
} | {
  valid: false;
}