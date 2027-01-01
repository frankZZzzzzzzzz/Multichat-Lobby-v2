export type Message = {
  userID: number,
  messageID: number,
  unixTimeStamp: number,
  text: string
}
export type Member = {
  userID: number,
  role: string
}