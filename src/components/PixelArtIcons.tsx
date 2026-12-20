import type { SVGProps } from 'react';

interface PixelProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/** Crisp Minecraft-style pixel heart SVG */
export function PixelHeart({ size = 32, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 11 10"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      {/* Dark plum/burgundy outline */}
      <path
        d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1V0Z"
        fill="#3b0722"
      />
      {/* Main vibrant rose fill */}
      <path
        d="M2 1h2v1h1v1h1V2h1V1h2v1h1v3H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V2h1V1Z"
        fill="#fb4b8b"
      />
      {/* Soft inner shadow */}
      <path d="M9 3v2H8v1H7v1H6v1H5V7h1V6h1V5h1V4h1V3Z" fill="#db2777" />
      {/* Glossy highlight blocks */}
      <rect x="2" y="2" width="1" height="2" fill="#fbcfe8" />
      <rect x="3" y="2" width="1" height="1" fill="#fdf2f8" />
      <rect x="7" y="2" width="1" height="1" fill="#f9a8d4" />
    </svg>
  );
}

/** Minecraft-style diamond treasure icon */
export function PixelDiamond({ size = 24, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 10 10"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      <path d="M3 0h4v1h1v1h1v1h1v4H9v1H8v1H7v1H3V9H2V8H1V7H0V3h1V2h1V1h1V0Z" fill="#0e4f63" />
      <path d="M3 1h4v1h1v1h1v4H8v1H7v1H3V8H2V7H1V3h1V2h1V1Z" fill="#22d3ee" />
      <rect x="3" y="2" width="3" height="2" fill="#a5f3fc" />
      <rect x="2" y="3" width="2" height="2" fill="#cffafe" />
      <rect x="5" y="5" width="3" height="2" fill="#0891b2" />
      <rect x="4" y="7" width="3" height="1" fill="#0e7490" />
    </svg>
  );
}

/** Minecraft Poppy flower sprite */
export function PixelPoppy({ size = 40, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 10 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      {/* Stem & leaves */}
      <rect x="4" y="6" width="2" height="6" fill="#2d7a38" />
      <rect x="2" y="8" width="2" height="2" fill="#3da34d" />
      <rect x="6" y="7" width="2" height="2" fill="#3da34d" />
      <rect x="1" y="9" width="1" height="1" fill="#235c2c" />
      {/* Petals */}
      <rect x="3" y="1" width="4" height="5" fill="#e11d48" />
      <rect x="2" y="2" width="6" height="3" fill="#f43f5e" />
      <rect x="3" y="1" width="2" height="2" fill="#fb7185" />
      {/* Center */}
      <rect x="4" y="3" width="2" height="2" fill="#3f1d2e" />
      <rect x="4" y="3" width="1" height="1" fill="#fbbf24" />
    </svg>
  );
}

/** Minecraft Pink Tulip flower sprite */
export function PixelPinkTulip({ size = 40, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 10 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      <rect x="4" y="6" width="2" height="6" fill="#2e7d32" />
      <rect x="2" y="8" width="2" height="3" fill="#43a047" />
      <rect x="6" y="9" width="2" height="2" fill="#43a047" />
      {/* Tulip cup */}
      <rect x="2" y="2" width="6" height="4" fill="#ec4899" />
      <rect x="2" y="1" width="2" height="2" fill="#f472b6" />
      <rect x="4" y="2" width="2" height="1" fill="#f9a8d4" />
      <rect x="6" y="1" width="2" height="2" fill="#f472b6" />
      <rect x="3" y="5" width="4" height="1" fill="#be185d" />
      <rect x="3" y="2" width="1" height="2" fill="#fbcfe8" />
    </svg>
  );
}

/** Minecraft Allium (purple glow flower) */
export function PixelAllium({ size = 42, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 10 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      <rect x="4" y="6" width="2" height="6" fill="#388e3c" />
      <rect x="3" y="10" width="1" height="2" fill="#2e7d32" />
      <rect x="6" y="9" width="1" height="2" fill="#4caf50" />
      {/* Round puff petals */}
      <rect x="3" y="1" width="4" height="5" fill="#a855f7" />
      <rect x="2" y="2" width="6" height="3" fill="#c084fc" />
      <rect x="3" y="2" width="2" height="1" fill="#f3e8ff" />
      <rect x="5" y="4" width="2" height="1" fill="#9333ea" />
      <rect x="4" y="3" width="1" height="1" fill="#f5d0fe" />
    </svg>
  );
}

/** Minecraft Oxeye Daisy */
export function PixelDaisy({ size = 38, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 10 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      <rect x="4" y="6" width="2" height="6" fill="#2e7d32" />
      <rect x="2" y="9" width="2" height="2" fill="#43a047" />
      <rect x="2" y="2" width="6" height="4" fill="#f8fafc" />
      <rect x="3" y="1" width="4" height="6" fill="#e2e8f0" />
      <rect x="3" y="2" width="4" height="4" fill="#ffffff" />
      <rect x="4" y="3" width="2" height="2" fill="#facc15" />
    </svg>
  );
}

/** Small 2-block cherry blossom cluster */
export function PixelCherryBlossom({ size = 28, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      <rect x="2" y="1" width="2" height="2" fill="#fbcfe8" />
      <rect x="4" y="2" width="2" height="2" fill="#f9a8d4" />
      <rect x="1" y="3" width="2" height="2" fill="#f472b6" />
      <rect x="3" y="4" width="2" height="2" fill="#fbcfe8" />
      <rect x="5" y="4" width="2" height="2" fill="#f472b6" />
      <rect x="3" y="2" width="2" height="2" fill="#fff1f2" />
    </svg>
  );
}

/** Cute Minecraft-style dark chocolate bar with rose wrapper */
export function PixelChocolate({ size = 48, className = '', ...rest }: PixelProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pixel-render ${className}`}
      aria-hidden="true"
      {...rest}
    >
      {/* Outer dark cocoa outline */}
      <rect x="2" y="1" width="8" height="10" fill="#1e0e08" />
      <rect x="1" y="2" width="10" height="8" fill="#1e0e08" />
      {/* Rich dark chocolate squares */}
      <rect x="2" y="2" width="8" height="4" fill="#4b2618" />
      <rect x="2" y="2" width="3" height="2" fill="#633322" />
      <rect x="6" y="2" width="3" height="2" fill="#5c2f1f" />
      <rect x="2" y="5" width="3" height="1" fill="#3a1c11" />
      <rect x="6" y="5" width="3" height="1" fill="#3a1c11" />
      {/* Glossy chocolate highlights */}
      <rect x="2" y="2" width="1" height="1" fill="#8b523d" />
      <rect x="6" y="2" width="1" height="1" fill="#8b523d" />
      {/* Gold foil peek */}
      <rect x="2" y="6" width="8" height="1" fill="#fcd34d" />
      <rect x="3" y="6" width="2" height="1" fill="#fef08a" />
      <rect x="7" y="6" width="2" height="1" fill="#f59e0b" />
      {/* Romantic rose-pink wrapper */}
      <rect x="2" y="7" width="8" height="3" fill="#db2777" />
      <rect x="2" y="7" width="8" height="1" fill="#f472b6" />
      <rect x="5" y="8" width="2" height="1" fill="#fbcfe8" />
      <rect x="2" y="9" width="8" height="1" fill="#9d174d" />
    </svg>
  );
}

