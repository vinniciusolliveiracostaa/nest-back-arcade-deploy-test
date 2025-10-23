export interface ISimilarityService {
  calculateStringSimilarity(s1: string, s2: string): number;
  calculateLevenshteinDistance(s1: string, s2: string): number;
}