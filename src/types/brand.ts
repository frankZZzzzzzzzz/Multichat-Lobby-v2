declare const __brand: unique symbol;

export type Brand<T, B extends string> = T & { [__brand]: B}
type BaseOf<X> = 
  X extends { [__brand]: infer B } ? 
  X extends infer T & { [__brand]: B } ?
  T : never : never

export function brandCast<T extends Brand<unknown, string>>(value: BaseOf<T>){
  return value as T;
}
export type UserID = Brand<number, "UserID">;
export type LobbyID = Brand<number, "LobbyID">;
export type MessageID = Brand<number, "MessageID">;
export type UnixTimestamp = Brand<number, "UnixTimestamp">;
export type Email = Brand<string, "Email">;
export type MemberRole = Brand<string, "MemberRole">;
export type MessageText = Brand<string, "MessageText">;
export type PasswordHash = Brand<string, "PasswordHash">;

export type LobbyName = Brand<string, "LobbyName">;
