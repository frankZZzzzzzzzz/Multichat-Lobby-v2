import type { UserID } from "./brand";
export type AccountCreationResult = AccountCreationSuccess | AccountCreationFailure;
export type AccountCreationSuccess = {
  success: true,
  userID: UserID
};
export type AccountCreationFailure = {
  success: false,
  error: string
};