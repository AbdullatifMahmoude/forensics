// Verified Forensics Math Engine — FCS482 (Dr. Mai Kamal El Den Mohamed, 2026)
// Every default preset & equation matches the official 7 lecture PDFs exactly.

export type Matrix2D = number[][];

const normZero = (v: number): number => (Object.is(v, -0) || v === 0 ? 0 : v);
const clampInt = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

// ============================================================================
// 1. LSB Spatial Watermarking (Lecture 2, p.27)
// ============================================================================
export const DEFAULT_LSB_PIXELS: Matrix2D = [
  [240, 187],
  [90, 136],
];
export const DEFAULT_LSB_BITS = '1010';

export interface LSBPixelStep {
  row: number;
  col: number;
  original: number;
  originalBin: string;
  bit: '0' | '1';
  watermarkedBin: string;
  watermarked: number;
  delta: number;
}

export interface LSBResult {
  originalPixels: Matrix2D;
  watermarkedPixels: Matrix2D;
  bitsUsed: string;
  extractedBits: string;
  steps: LSBPixelStep[];
  mse: number;
  psnr: number | null;
}

export function solveLSB(pixels: Matrix2D, bitsInput: string): LSBResult {
  const cleanBits = bitsInput.replace(/[^01]/g, '');
  const steps: LSBPixelStep[] = [];
  const watermarkedPixels: Matrix2D = pixels.map((r) => [...r]);
  let idx = 0;
  let sqErr = 0;
  let extracted = '';

  for (let r = 0; r < pixels.length; r++) {
    for (let c = 0; c < pixels[r].length; c++) {
      const original = clampInt(pixels[r][c], 0, 255);
      const originalBin = original.toString(2).padStart(8, '0');
      const bit = (cleanBits[idx % Math.max(1, cleanBits.length)] || '0') as '0' | '1';
      const watermarkedBin = originalBin.slice(0, 7) + bit;
      const watermarked = parseInt(watermarkedBin, 2);
      const delta = watermarked - original;

      watermarkedPixels[r][c] = watermarked;
      extracted += watermarkedBin[7];
      sqErr += delta * delta;

      steps.push({
        row: r,
        col: c,
        original,
        originalBin,
        bit,
        watermarkedBin,
        watermarked,
        delta,
      });
      idx++;
    }
  }

  const mse = sqErr / Math.max(1, steps.length);
  const psnr = mse === 0 ? null : 10 * Math.log10((255 * 255) / mse);

  return {
    originalPixels: pixels.map((r) => r.map((v) => clampInt(v, 0, 255))),
    watermarkedPixels,
    bitsUsed: steps.map((s) => s.bit).join(''),
    extractedBits: extracted,
    steps,
    mse,
    psnr,
  };
}

// ============================================================================
// 2. DWT 1-Level Haar Watermarking (Lecture 2, pp.35-38)
// ============================================================================
export const DEFAULT_DWT_IMAGE: Matrix2D = [
  [100, 102, 98, 97],
  [105, 108, 101, 99],
  [110, 115, 107, 103],
  [112, 118, 110, 105],
];
export const DEFAULT_DWT_WATERMARK: Matrix2D = [
  [1, 0],
  [0, -1],
];
export const DEFAULT_DWT_ALPHA = 5;

export interface DWTResult {
  image: Matrix2D;
  watermark: Matrix2D;
  alpha: number;
  rowLP: Matrix2D;
  rowHP: Matrix2D;
  LL: Matrix2D;
  HL: Matrix2D;
  LH: Matrix2D;
  HH: Matrix2D;
  LLRound: Matrix2D;
  HLRound: Matrix2D;
  LHRound: Matrix2D;
  HHRound: Matrix2D;
  LLWatermarked: Matrix2D;
  LLWatermarkedExact: Matrix2D;
}

export function solveDWT(image: Matrix2D, watermark: Matrix2D, alpha: number): DWTResult {
  const rows = image.length;
  const cols = image[0].length;
  const halfR = Math.floor(rows / 2);
  const halfC = Math.floor(cols / 2);

  // Step 1: Row-wise low-pass (average) and high-pass (difference)
  const rowLP: Matrix2D = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: halfC }, (_, c) => (image[r][2 * c] + image[r][2 * c + 1]) / 2)
  );
  const rowHP: Matrix2D = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: halfC }, (_, c) => (image[r][2 * c] - image[r][2 * c + 1]) / 2)
  );

  // Step 2: Column-wise (exact slide p.36 naming: LL, HL from rowLP; LH, HH from rowHP)
  const LL: Matrix2D = Array.from({ length: halfR }, (_, r) =>
    Array.from({ length: halfC }, (_, c) => (rowLP[2 * r][c] + rowLP[2 * r + 1][c]) / 2)
  );
  const HL: Matrix2D = Array.from({ length: halfR }, (_, r) =>
    Array.from({ length: halfC }, (_, c) => (rowLP[2 * r][c] - rowLP[2 * r + 1][c]) / 2)
  );
  const LH: Matrix2D = Array.from({ length: halfR }, (_, r) =>
    Array.from({ length: halfC }, (_, c) => (rowHP[2 * r][c] + rowHP[2 * r + 1][c]) / 2)
  );
  const HH: Matrix2D = Array.from({ length: halfR }, (_, r) =>
    Array.from({ length: halfC }, (_, c) => (rowHP[2 * r][c] - rowHP[2 * r + 1][c]) / 2)
  );

  const roundMat = (m: Matrix2D): Matrix2D =>
    m.map((r) => r.map((v) => normZero(Math.round(v))));

  const LLRound = roundMat(LL);
  const HLRound = roundMat(HL);
  const LHRound = roundMat(LH);
  const HHRound = roundMat(HH);

  // Step 3: Embed watermark in LL: LL' = LL + alpha * Watermark
  const LLWatermarked: Matrix2D = LLRound.map((r, ri) =>
    r.map((v, ci) => normZero(v + alpha * (watermark[ri]?.[ci] ?? 0)))
  );
  const LLWatermarkedExact: Matrix2D = LL.map((r, ri) =>
    r.map((v, ci) => normZero(v + alpha * (watermark[ri]?.[ci] ?? 0)))
  );

  return {
    image,
    watermark,
    alpha,
    rowLP,
    rowHP,
    LL,
    HL,
    LH,
    HH,
    LLRound,
    HLRound,
    LHRound,
    HHRound,
    LLWatermarked,
    LLWatermarkedExact,
  };
}

// ============================================================================
// 3. Spread-Spectrum Watermarking (Lecture 2, pp.40-41)
// ============================================================================
export const DEFAULT_SS_SIGNAL = [12, 15, 18, 10, 20, 25, 22, 17];
export const DEFAULT_SS_PN = [1, -1, 1, -1, 1, -1, 1, -1];
export const DEFAULT_SS_W = 1;
export const DEFAULT_SS_ALPHA = 2;

export interface SpreadSpectrumResult {
  signal: number[];
  pn: number[];
  wBit: number;
  alpha: number;
  deltas: number[];
  watermarked: number[];
  correlation: number;
  detectedW: number;
}

export function solveSpreadSpectrum(
  signal: number[],
  pn: number[],
  wBit: number,
  alpha: number
): SpreadSpectrumResult {
  const n = Math.min(signal.length, pn.length);
  const deltas: number[] = [];
  const watermarked: number[] = [];
  let corrSum = 0;

  for (let i = 0; i < n; i++) {
    const d = alpha * wBit * pn[i];
    deltas.push(d);
    const xp = signal[i] + d;
    watermarked.push(xp);
    corrSum += (xp - signal[i]) * pn[i];
  }

  const correlation = corrSum / Math.max(1, n);
  return {
    signal: signal.slice(0, n),
    pn: pn.slice(0, n),
    wBit,
    alpha,
    deltas,
    watermarked,
    correlation,
    detectedW: correlation >= 0 ? 1 : -1,
  };
}

// ============================================================================
// 4. GLCM & 5 Texture Features (Lecture 4, pp.15-20)
// ============================================================================
export type GLCMAngle = 0 | 45 | 90 | 135;

export const DEFAULT_GLCM_IMAGE: Matrix2D = [
  [2, 1, 2, 0, 1],
  [0, 2, 1, 1, 2],
  [0, 1, 2, 2, 0],
  [1, 2, 2, 0, 1],
  [2, 0, 1, 0, 1],
];

export interface GLCMPair {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  i: number;
  j: number;
}

export interface GLCMResult {
  angle: GLCMAngle;
  levels: number;
  pairs: GLCMPair[];
  raw: Matrix2D;
  totalPairs: number;
  normalized: Matrix2D;
  px: number[];
  py: number[];
  muX: number;
  muY: number;
  sigmaX: number;
  sigmaY: number;
  energy: number;
  entropy: number;
  contrast: number;
  homogeneity: number;
  correlation: number;
}

export function solveGLCM(image: Matrix2D, angle: GLCMAngle = 135, levels = 3): GLCMResult {
  const rows = image.length;
  const cols = image[0].length;
  const raw: Matrix2D = Array.from({ length: levels }, () => Array(levels).fill(0));
  const pairs: GLCMPair[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let r2 = r;
      let c2 = c;
      if (angle === 135) {
        r2 = r + 1;
        c2 = c + 1;
      } else if (angle === 0) {
        r2 = r;
        c2 = c + 1;
      } else if (angle === 90) {
        r2 = r - 1;
        c2 = c;
      } else if (angle === 45) {
        r2 = r - 1;
        c2 = c + 1;
      }

      if (r2 >= 0 && r2 < rows && c2 >= 0 && c2 < cols) {
        const i = clampInt(image[r][c], 0, levels - 1);
        const j = clampInt(image[r2][c2], 0, levels - 1);
        raw[i][j]++;
        pairs.push({ r1: r, c1: c, r2, c2, i, j });
      }
    }
  }

  const totalPairs = pairs.length;
  const normalized: Matrix2D = raw.map((row) =>
    row.map((val) => (totalPairs > 0 ? val / totalPairs : 0))
  );

  // Marginals
  const px = Array(levels).fill(0);
  const py = Array(levels).fill(0);
  for (let i = 0; i < levels; i++) {
    for (let j = 0; j < levels; j++) {
      px[i] += normalized[i][j];
      py[j] += normalized[i][j];
    }
  }

  let muX = 0;
  let muY = 0;
  for (let k = 0; k < levels; k++) {
    muX += k * px[k];
    muY += k * py[k];
  }

  let varX = 0;
  let varY = 0;
  for (let k = 0; k < levels; k++) {
    varX += (k - muX) ** 2 * px[k];
    varY += (k - muY) ** 2 * py[k];
  }
  const sigmaX = Math.sqrt(varX);
  const sigmaY = Math.sqrt(varY);

  let energy = 0;
  let entropy = 0;
  let contrast = 0;
  let homogeneity = 0;
  let corrNum = 0;

  for (let i = 0; i < levels; i++) {
    for (let j = 0; j < levels; j++) {
      const p = normalized[i][j];
      energy += p * p;
      if (p > 0) entropy -= p * Math.log2(p);
      contrast += (i - j) ** 2 * p;
      homogeneity += p / (1 + Math.abs(i - j)); // Exact slide formula: linear |i-j|
      corrNum += (i - muX) * (j - muY) * p;
    }
  }

  const correlation = sigmaX * sigmaY > 0 ? corrNum / (sigmaX * sigmaY) : 0;

  return {
    angle,
    levels,
    pairs,
    raw,
    totalPairs,
    normalized,
    px,
    py,
    muX,
    muY,
    sigmaX,
    sigmaY,
    energy,
    entropy,
    contrast,
    homogeneity,
    correlation,
  };
}

// ============================================================================
// 5. LBP — Local Binary Pattern (Lecture 4, pp.24-26)
// ============================================================================
export const DEFAULT_LBP_IMAGE: Matrix2D = [
  [5, 4, 2, 2, 1],
  [3, 5, 8, 1, 3],
  [2, 5, 4, 1, 2],
  [4, 3, 7, 2, 7],
  [1, 4, 4, 2, 6],
];

// Clockwise starting from top-left: 2^7 down to 2^0
export const LBP_OFFSETS: ReadonlyArray<{ dr: number; dc: number; weight: number; bitLabel: string }> = [
  { dr: -1, dc: -1, weight: 128, bitLabel: '2⁷' },
  { dr: -1, dc: 0, weight: 64, bitLabel: '2⁶' },
  { dr: -1, dc: 1, weight: 32, bitLabel: '2⁵' },
  { dr: 0, dc: 1, weight: 16, bitLabel: '2⁴' },
  { dr: 1, dc: 1, weight: 8, bitLabel: '2³' },
  { dr: 1, dc: 0, weight: 4, bitLabel: '2²' },
  { dr: 1, dc: -1, weight: 2, bitLabel: '2¹' },
  { dr: 0, dc: -1, weight: 1, bitLabel: '2⁰' },
];

export interface LBPNeighborStep {
  order: number;
  dr: number;
  dc: number;
  r: number;
  c: number;
  value: number;
  isPad: boolean;
  bit: 0 | 1;
  weight: number;
  bitLabel: string;
  contribution: number;
}

export interface LBPResult {
  image: Matrix2D;
  outputGrid: Matrix2D;
  centerR: number;
  centerC: number;
  centerVal: number;
  neighbors: LBPNeighborStep[];
  binary: string;
  decimal: number;
}

export function solveLBP(image: Matrix2D, centerR = 2, centerC = 2): LBPResult {
  const rows = image.length;
  const cols = image[0].length;

  const getPixel = (r: number, c: number): { value: number; isPad: boolean } => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return { value: 0, isPad: true };
    return { value: image[r][c], isPad: false };
  };

  const computeCell = (cr: number, cc: number) => {
    const centerVal = image[cr][cc];
    let decimal = 0;
    let binary = '';
    const neighbors: LBPNeighborStep[] = LBP_OFFSETS.map((off, order) => {
      const nr = cr + off.dr;
      const nc = cc + off.dc;
      const { value, isPad } = getPixel(nr, nc);
      const bit: 0 | 1 = value >= centerVal ? 1 : 0;
      const contribution = bit * off.weight;
      decimal += contribution;
      binary += String(bit);
      return {
        order,
        dr: off.dr,
        dc: off.dc,
        r: nr,
        c: nc,
        value,
        isPad,
        bit,
        weight: off.weight,
        bitLabel: off.bitLabel,
        contribution,
      };
    });
    return { centerVal, neighbors, binary, decimal };
  };

  const outputGrid: Matrix2D = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => computeCell(r, c).decimal)
  );

  const safeR = clampInt(centerR, 0, rows - 1);
  const safeC = clampInt(centerC, 0, cols - 1);
  const detail = computeCell(safeR, safeC);

  return {
    image,
    outputGrid,
    centerR: safeR,
    centerC: safeC,
    centerVal: detail.centerVal,
    neighbors: detail.neighbors,
    binary: detail.binary,
    decimal: detail.decimal,
  };
}

// ============================================================================
// 6. Sobel Edge Detection (Lecture 4, pp.29-31)
// ============================================================================
export const DEFAULT_SOBEL_IMAGE: Matrix2D = [
  [10, 9, 9, 4, 0],
  [0, 6, 6, 2, 2],
  [5, 9, 8, 4, 3],
  [7, 5, 5, 4, 3],
  [8, 10, 8, 5, 0],
];

export const SOBEL_KX: Matrix2D = [
  [-1, 0, 1],
  [-2, 0, 2],
  [-1, 0, 1],
];

export const SOBEL_KY: Matrix2D = [
  [1, 2, 1],
  [0, 0, 0],
  [-1, -2, -1],
];

export interface SobelCellDetail {
  outR: number;
  outC: number;
  patch: Matrix2D;
  gx: number;
  gy: number;
  gxTerms: string;
  gyTerms: string;
  gExact: number;
  gRound: number;
  gAbs: number;
  isEdge: 0 | 1;
}

export interface SobelResult {
  image: Matrix2D;
  outputSize: number;
  gx: Matrix2D;
  gy: Matrix2D;
  gExact: Matrix2D;
  gRound: Matrix2D;
  gAbs: Matrix2D;
  sumRound: number;
  meanExact: number;
  thresholdT: number;
  edges: Matrix2D;
  details: SobelCellDetail[];
}

export function solveSobel(image: Matrix2D): SobelResult {
  const n = image.length;
  const outputSize = n - 3 + 1;
  const gx: Matrix2D = [];
  const gy: Matrix2D = [];
  const gExact: Matrix2D = [];
  const gRound: Matrix2D = [];
  const gAbs: Matrix2D = [];
  const rawDetails: Omit<SobelCellDetail, 'isEdge'>[] = [];

  let sumRound = 0;

  for (let r = 0; r < outputSize; r++) {
    const rowGx: number[] = [];
    const rowGy: number[] = [];
    const rowGE: number[] = [];
    const rowGR: number[] = [];
    const rowGA: number[] = [];

    for (let c = 0; c < outputSize; c++) {
      let sx = 0;
      let sy = 0;
      const gxParts: string[] = [];
      const gyParts: string[] = [];
      const patch: Matrix2D = [];

      for (let kr = 0; kr < 3; kr++) {
        const pRow: number[] = [];
        for (let kc = 0; kc < 3; kc++) {
          const val = image[r + kr][c + kc];
          pRow.push(val);
          const wx = SOBEL_KX[kr][kc];
          const wy = SOBEL_KY[kr][kc];
          const px = val * wx;
          const py = val * wy;
          sx += px;
          sy += py;
          gxParts.push(`${px >= 0 && gxParts.length > 0 ? '+' : ''}${px}`);
          gyParts.push(`${py >= 0 && gyParts.length > 0 ? '+' : ''}${py}`);
        }
        patch.push(pRow);
      }

      const exact = Math.sqrt(sx * sx + sy * sy);
      const rounded = Math.round(exact);
      const absMag = Math.abs(sx) + Math.abs(sy);

      rowGx.push(normZero(sx));
      rowGy.push(normZero(sy));
      rowGE.push(exact);
      rowGR.push(rounded);
      rowGA.push(absMag);
      sumRound += rounded;

      rawDetails.push({
        outR: r,
        outC: c,
        patch,
        gx: normZero(sx),
        gy: normZero(sy),
        gxTerms: gxParts.join(' '),
        gyTerms: gyParts.join(' '),
        gExact: exact,
        gRound: rounded,
        gAbs: absMag,
      });
    }

    gx.push(rowGx);
    gy.push(rowGy);
    gExact.push(rowGE);
    gRound.push(rowGR);
    gAbs.push(rowGA);
  }

  const meanExact = sumRound / (outputSize * outputSize);
  const thresholdT = Math.round(meanExact);

  const edges: Matrix2D = gRound.map((row) => row.map((v) => (v > thresholdT ? 1 : 0)));
  const details: SobelCellDetail[] = rawDetails.map((d) => ({
    ...d,
    isEdge: d.gRound > thresholdT ? 1 : 0,
  }));

  return {
    image,
    outputSize,
    gx,
    gy,
    gExact,
    gRound,
    gAbs,
    sumRound,
    meanExact,
    thresholdT,
    edges,
    details,
  };
}

// ============================================================================
// 7. SIFT Helpers (Lecture 6, pp.19-30)
// ============================================================================
export const DEFAULT_SIFT_CUBE: number[][][] = [
  // Scale sigma - 1 (9 neighbors)
  [
    [12, 18, 15],
    [14, 24, 19],
    [11, 16, 13],
  ],
  // Scale sigma (center at [1][1])
  [
    [15, 22, 17],
    [20, 42, 23],
    [16, 21, 14],
  ],
  // Scale sigma + 1 (9 neighbors)
  [
    [13, 19, 14],
    [18, 28, 16],
    [12, 17, 15],
  ],
];

export interface SIFTExtremaResult {
  centerValue: number;
  maxNeighbor: number;
  minNeighbor: number;
  isLocalMax: boolean;
  isLocalMin: boolean;
  isExtrema: boolean;
  comparedCount: number;
  higherNeighbors: number;
  lowerNeighbors: number;
}

export function solveSIFTExtrema(cube: number[][][]): SIFTExtremaResult {
  const centerValue = cube[1][1][1];
  let maxNeighbor = -Infinity;
  let minNeighbor = Infinity;
  let comparedCount = 0;
  let higherNeighbors = 0;
  let lowerNeighbors = 0;

  for (let s = 0; s < 3; s++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (s === 1 && r === 1 && c === 1) continue;
        const v = cube[s][r][c];
        comparedCount++;
        if (v > maxNeighbor) maxNeighbor = v;
        if (v < minNeighbor) minNeighbor = v;
        if (v >= centerValue) higherNeighbors++;
        if (v <= centerValue) lowerNeighbors++;
      }
    }
  }

  const isLocalMax = centerValue > maxNeighbor;
  const isLocalMin = centerValue < minNeighbor;
  return {
    centerValue,
    maxNeighbor,
    minNeighbor,
    isLocalMax,
    isLocalMin,
    isExtrema: isLocalMax || isLocalMin,
    comparedCount,
    higherNeighbors,
    lowerNeighbors,
  };
}

export interface SIFTGradientResult {
  dx: number;
  dy: number;
  magnitude: number;
  thetaDeg: number;
  bin36: number;
  bin8: number;
}

export function solveSIFTGradient(
  lxPlus: number,
  lxMinus: number,
  lyPlus: number,
  lyMinus: number
): SIFTGradientResult {
  const dx = lxPlus - lxMinus;
  const dy = lyPlus - lyMinus;
  const magnitude = Math.sqrt(dx * dx + dy * dy);
  const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const thetaDeg = ((rawDeg % 360) + 360) % 360;
  return {
    dx,
    dy,
    magnitude,
    thetaDeg,
    bin36: Math.min(35, Math.floor(thetaDeg / 10)),
    bin8: Math.min(7, Math.floor(thetaDeg / 45)),
  };
}

export function solveSIFTMatch(vecA: number[], vecB: number[]): { distance: number; diffs: number[] } {
  const n = Math.min(vecA.length, vecB.length);
  const diffs: number[] = [];
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const d = vecA[i] - vecB[i];
    diffs.push(d);
    sumSq += d * d;
  }
  return { distance: Math.sqrt(sumSq), diffs };
}

// ============================================================================
// 8. JPEG Pipeline & Double JPEG Forensics (Lecture 7, pp.23-43)
// ============================================================================
export const LUMINANCE_Q_TABLE: Matrix2D = [
  [16, 11, 10, 16, 24, 40, 51, 61],
  [12, 12, 14, 19, 26, 58, 60, 55],
  [14, 13, 16, 24, 40, 57, 69, 56],
  [14, 17, 22, 29, 51, 87, 80, 62],
  [18, 22, 37, 56, 68, 109, 103, 77],
  [24, 35, 55, 64, 81, 104, 113, 92],
  [49, 64, 78, 87, 103, 121, 120, 101],
  [72, 92, 95, 98, 112, 100, 103, 99],
];

export const CHROMINANCE_Q_TABLE: Matrix2D = [
  [17, 18, 24, 47, 99, 99, 99, 99],
  [18, 21, 26, 66, 99, 99, 99, 99],
  [24, 26, 56, 99, 99, 99, 99, 99],
  [47, 66, 99, 99, 99, 99, 99, 99],
  [99, 99, 99, 99, 99, 99, 99, 99],
  [99, 99, 99, 99, 99, 99, 99, 99],
  [99, 99, 99, 99, 99, 99, 99, 99],
  [99, 99, 99, 99, 99, 99, 99, 99],
];

// Exact 8x8 DCT coefficients F(u,v) from Lecture 7 p.33 ('Lena' block)
export const LENA_DCT_F: Matrix2D = [
  [-80, -40, 89, -73, 44, 32, 53, -3],
  [-135, -59, -26, 6, 14, -3, -13, -28],
  [47, -76, 66, -3, -108, -78, 33, 59],
  [-2, 10, -18, 0, 33, 11, -21, 1],
  [-1, -9, -22, 8, 32, 65, -36, -1],
  [5, -20, 28, -46, 3, 24, -30, 24],
  [6, -20, 37, -28, 12, -35, 33, 17],
  [-5, -23, 33, -30, 17, -5, -4, 20],
];

// Exact 8x8 quantized matrix from Lecture 7 p.38 (Zig-Zag example, DC=85)
export const LEC7_ZIGZAG_MATRIX: Matrix2D = [
  [85, 4, 6, 2, 2, -1, 0, 0],
  [3, -3, -2, -1, 1, 0, 0, 0],
  [1, 2, -1, -1, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

export const ZIGZAG_ORDER: ReadonlyArray<[number, number]> = (() => {
  const order: [number, number][] = [];
  for (let s = 0; s <= 14; s++) {
    if (s % 2 === 0) {
      let r = Math.min(s, 7);
      let c = s - r;
      while (r >= 0 && c <= 7) {
        order.push([r, c]);
        r--;
        c++;
      }
    } else {
      let c = Math.min(s, 7);
      let r = s - c;
      while (c >= 0 && r <= 7) {
        order.push([r, c]);
        r++;
        c--;
      }
    }
  }
  return order;
})();

export interface RGBYUVResult {
  r: number;
  g: number;
  b: number;
  y: number;
  u: number;
  v: number;
  width: number;
  height: number;
  yPixels: number;
  uvWidth: number;
  uvHeight: number;
  uvPixels: number;
  total444: number;
  total420: number;
  savingPercent: number;
}

export function solveRGBtoYUV(
  r: number,
  g: number,
  b: number,
  width = 640,
  height = 480
): RGBYUVResult {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const u = b - y;
  const v = r - y;
  const yPixels = width * height;
  const uvWidth = Math.round(width / 2);
  const uvHeight = Math.round(height / 2);
  const uvPixels = uvWidth * uvHeight;
  const total444 = yPixels * 3;
  const total420 = yPixels + uvPixels * 2;
  const savingPercent = ((total444 - total420) / total444) * 100;
  return { r, g, b, y, u, v, width, height, yPixels, uvWidth, uvHeight, uvPixels, total444, total420, savingPercent };
}

export interface JPEGQuantResult {
  scale: number;
  fHat: Matrix2D;
  fTilde: Matrix2D;
  error: Matrix2D;
  zeroCount: number;
  sparsityPercent: number;
  avgAbsError: number;
}

export function solveJPEGQuant(
  dctF: Matrix2D = LENA_DCT_F,
  qTable: Matrix2D = LUMINANCE_Q_TABLE,
  scale = 1
): JPEGQuantResult {
  let zeroCount = 0;
  let sumErr = 0;
  const fHat: Matrix2D = [];
  const fTilde: Matrix2D = [];
  const error: Matrix2D = [];

  for (let r = 0; r < 8; r++) {
    const rHat: number[] = [];
    const rTilde: number[] = [];
    const rErr: number[] = [];
    for (let c = 0; c < 8; c++) {
      const q = Math.max(1, qTable[r][c] * scale);
      const qVal = normZero(Math.round(dctF[r][c] / q));
      const deq = normZero(Math.round(qVal * q));
      const err = normZero(dctF[r][c] - deq);
      if (qVal === 0) zeroCount++;
      sumErr += Math.abs(err);
      rHat.push(qVal);
      rTilde.push(deq);
      rErr.push(err);
    }
    fHat.push(rHat);
    fTilde.push(rTilde);
    error.push(rErr);
  }

  return {
    scale,
    fHat,
    fTilde,
    error,
    zeroCount,
    sparsityPercent: (zeroCount / 64) * 100,
    avgAbsError: sumErr / 64,
  };
}

export interface ZigZagResult {
  dc: number;
  acStream: number[];
  vector: number[];
  trailingZeros: number;
}

export function solveZigZag(matrix: Matrix2D = LEC7_ZIGZAG_MATRIX): ZigZagResult {
  const vector = ZIGZAG_ORDER.map(([r, c]) => matrix[r][c]);
  const dc = vector[0];
  const acStream = vector.slice(1);
  let trailingZeros = 0;
  for (let i = vector.length - 1; i >= 1; i--) {
    if (vector[i] === 0) trailingZeros++;
    else break;
  }
  return { dc, acStream, vector, trailingZeros };
}

export interface DoubleJPEGResult {
  stepB: number;
  stepA: number;
  maxBin: number;
  singleAHist: number[];
  doubleHist: number[];
  emptyInteriorBins: number;
  peakRatio: number;
  artifactType: 'empty-bins' | 'double-peaks' | 'none';
}

// Deterministic seeded PRNG (Mulberry32) so Double-JPEG histograms are crisp & reproducible
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CACHED_DCT_SAMPLES: number[] = (() => {
  const rand = mulberry32(20260482);
  const samples: number[] = [];
  for (let i = 0; i < 6000; i++) {
    const u1 = Math.max(1e-7, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const val = Math.max(0, Math.min(127, Math.round(64 + z * 16)));
    samples.push(val);
  }
  return samples;
})();

export function solveDoubleJPEG(stepB = 3, stepA = 2): DoubleJPEGResult {
  const b = clampInt(stepB, 1, 8);
  const a = clampInt(stepA, 1, 8);
  const maxBin = Math.floor(127 / a) + 1;
  const singleAHist = Array(maxBin).fill(0);
  const doubleHist = Array(maxBin).fill(0);

  for (const c of CACHED_DCT_SAMPLES) {
    const sa = Math.floor(c / a);
    const qab = Math.floor((Math.floor(c / b) * b) / a);
    if (sa >= 0 && sa < maxBin) singleAHist[sa]++;
    if (qab >= 0 && qab < maxBin) doubleHist[qab]++;
  }

  // Detect interior empty bins (between first & last bin with singleAHist > 10)
  const firstActive = singleAHist.findIndex((v) => v > 15);
  let lastActive = maxBin - 1;
  for (let i = maxBin - 1; i >= 0; i--) {
    if (singleAHist[i] > 15) {
      lastActive = i;
      break;
    }
  }

  let emptyInteriorBins = 0;
  let evenSum = 0;
  let oddSum = 0;
  let evenCount = 0;
  let oddCount = 0;

  for (let i = firstActive; i <= lastActive; i++) {
    if (doubleHist[i] === 0 && singleAHist[i] > 0) emptyInteriorBins++;
    if (i % 2 === 0) {
      evenSum += doubleHist[i];
      evenCount++;
    } else {
      oddSum += doubleHist[i];
      oddCount++;
    }
  }

  const evenAvg = evenSum / Math.max(1, evenCount);
  const oddAvg = oddSum / Math.max(1, oddCount);
  const peakRatio = Math.max(evenAvg, oddAvg) / Math.max(1, Math.min(evenAvg, oddAvg));

  let artifactType: DoubleJPEGResult['artifactType'] = 'none';
  if (b !== a) {
    if (emptyInteriorBins > 0) artifactType = 'empty-bins';
    else if (peakRatio > 1.25) artifactType = 'double-peaks';
  }

  return {
    stepB: b,
    stepA: a,
    maxBin,
    singleAHist,
    doubleHist,
    emptyInteriorBins,
    peakRatio,
    artifactType,
  };
}
