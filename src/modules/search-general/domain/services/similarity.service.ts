import { Injectable } from '@nestjs/common';
import { ISimilarityService } from './similarity.service.interface';

@Injectable()
export class SimilarityService implements ISimilarityService {
  calculateStringSimilarity(s1: string, s2: string): number {
    if (!s1 || !s2) return 0;

    if (s1 === s2) return 1;

    if (s2.includes(s1)) {
      return 0.9 * (s1.length / s2.length);
    }

    const longer = s1.length > s2.length ? s1 : s2;
    const shorter = s1.length > s2.length ? s2 : s1;

    if (longer.length === 0) return 1;

    const distance = this.calculateLevenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  calculateLevenshteinDistance(s1: string, s2: string): number {
    const track = Array(s2.length + 1)
      .fill(null)
      .map(() => Array(s1.length + 1).fill(null));

    for (let i = 0; i <= s1.length; i++) track[0][i] = i;
    for (let j = 0; j <= s2.length; j++) track[j][0] = j;

    for (let j = 1; j <= s2.length; j++) {
      for (let i = 1; i <= s1.length; i++) {
        const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
        track[j][i] = Math.min(
          track[j][i - 1] + 1,
          track[j - 1][i] + 1,
          track[j - 1][i - 1] + indicator,
        );
      }
    }

    return track[s2.length][s1.length];
  }
}