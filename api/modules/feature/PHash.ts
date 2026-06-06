import { IPerceptualHash } from './IPerceptualHash';
import { ImageInput } from './IFeatureExtractor';
import sharp from 'sharp';

export class PHash implements IPerceptualHash {
  readonly algorithm = 'phash';
  readonly hashSize: number;

  constructor(hashSize: number = 8) {
    this.hashSize = hashSize;
  }

  async compute(image: ImageInput): Promise<string> {
    const buffer = typeof image === 'string' 
      ? await sharp(image).resize(32, 32).grayscale().raw().toBuffer()
      : 'buffer' in image
        ? await sharp(image.buffer).resize(32, 32).grayscale().raw().toBuffer()
        : await sharp(image).resize(32, 32).grayscale().raw().toBuffer();

    const pixels = new Uint8Array(buffer);
    const size = 32;
    const dctSize = this.hashSize;

    const dct = this.performDCT(pixels, size);
    const dctLow = dct.slice(0, dctSize * dctSize);

    const avg = dctLow.reduce((a, b) => a + b, 0) / (dctSize * dctSize);
    const bits = dctLow.map(v => v > avg ? 1 : 0);

    let hash = '';
    for (let i = 0; i < bits.length; i += 4) {
      const nibble = bits[i] * 8 + bits[i + 1] * 4 + bits[i + 2] * 2 + bits[i + 3];
      hash += nibble.toString(16);
    }

    return hash;
  }

  private performDCT(pixels: Uint8Array, size: number): Float64Array {
    const result = new Float64Array(size * size);
    
    for (let u = 0; u < size; u++) {
      for (let v = 0; v < size; v++) {
        let sum = 0;
        for (let x = 0; x < size; x++) {
          for (let y = 0; y < size; y++) {
            sum += pixels[x * size + y] 
              * Math.cos((2 * x + 1) * u * Math.PI / (2 * size))
              * Math.cos((2 * y + 1) * v * Math.PI / (2 * size));
          }
        }
        const cu = u === 0 ? Math.sqrt(1 / size) : Math.sqrt(2 / size);
        const cv = v === 0 ? Math.sqrt(1 / size) : Math.sqrt(2 / size);
        result[u * size + v] = cu * cv * sum;
      }
    }
    
    return result;
  }

  distance(hash1: string, hash2: string): number {
    let distance = 0;
    for (let i = 0; i < hash1.length; i++) {
      const nibble1 = parseInt(hash1[i], 16);
      const nibble2 = parseInt(hash2[i], 16);
      let xor = nibble1 ^ nibble2;
      while (xor > 0) {
        distance += xor & 1;
        xor >>= 1;
      }
    }
    return distance;
  }
}
