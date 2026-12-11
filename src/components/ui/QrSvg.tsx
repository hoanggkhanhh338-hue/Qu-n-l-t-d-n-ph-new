import React, { useMemo } from 'react';

interface QrSvgProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * Deterministic crisp vector QR-style identifier matrix for Digital Household Cards.
 * Renders offline with zero external image requests.
 */
export const QrSvg: React.FC<QrSvgProps> = ({ value, size = 84, className = '' }) => {
  const grid = useMemo(() => {
    const dim = 21;
    const matrix: boolean[][] = Array.from({ length: dim }, () =>
      Array.from({ length: dim }, () => false)
    );

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = isOuter || isInner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, dim - 7);
    drawFinder(dim - 7, 0);

    // Timing patterns
    for (let i = 8; i < dim - 8; i += 1) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Deterministic hash stream from household identifier
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const inFinderZone = (r: number, c: number) =>
      (r < 8 && c < 8) ||
      (r < 8 && c >= dim - 8) ||
      (r >= dim - 8 && c < 8) ||
      r === 6 ||
      c === 6;

    for (let r = 0; r < dim; r += 1) {
      for (let c = 0; c < dim; c += 1) {
        if (inFinderZone(r, c)) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash >>> 24) % 2 === 0;
      }
    }

    return matrix;
  }, [value]);

  const dim = grid.length;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${dim + 2} ${dim + 2}`}
      role="img"
      aria-label={`Mã định danh QR ${value}`}
      className={className}
    >
      <rect width={dim + 2} height={dim + 2} rx="1.5" fill="#FFFFFF" />
      {grid.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c + 1}
              y={r + 1}
              width="0.96"
              height="0.96"
              rx="0.15"
              fill="#09090B"
            />
          ) : null
        )
      )}
    </svg>
  );
};
