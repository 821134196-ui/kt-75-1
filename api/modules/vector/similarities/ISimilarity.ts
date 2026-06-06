export interface ISimilarity {
  name: string;
  
  compute(a: number[], b: number[]): number;
  
  normalize?(score: number): number;
  
  isBetter(a: number, b: number): boolean;
}
