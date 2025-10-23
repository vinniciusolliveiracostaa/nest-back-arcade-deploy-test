export interface UserTokenRepository {
  getUserTokenBalance(userId: string): Promise<number>;
  updateUserTokenBalance(userId: string, newBalance: number): Promise<void>;
  incrementUserTokens(userId: string, amount: number): Promise<number>;
  decrementUserTokens(userId: string, amount: number): Promise<number>;
}
