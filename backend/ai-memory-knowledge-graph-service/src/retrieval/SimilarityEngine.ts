export class SimilarityEngine {
  cosine(a: number[], b: number[]) {
    const length = Math.min(a.length, b.length);
    let dot = 0;
    let aMag = 0;
    let bMag = 0;
    for (let i = 0; i < length; i += 1) {
      dot += a[i] * b[i];
      aMag += a[i] * a[i];
      bMag += b[i] * b[i];
    }
    const denominator = Math.sqrt(aMag) * Math.sqrt(bMag);
    return denominator === 0 ? 0 : dot / denominator;
  }
}
