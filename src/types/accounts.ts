export type AccountCreationResult = AccountCreationSuccess | AccountCreationFailure;
export type AccountCreationSuccess = {
  success: true,
  userID: number
};
export type AccountCreationFailure = {
  success: false,
  error: string
};