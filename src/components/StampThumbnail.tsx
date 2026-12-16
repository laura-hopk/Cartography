import React, { useEffect, useRef } from 'react';
import { drawStampGlyph } from '../data/stamps';

interface StampThumbnailProps {
  stampId: string;
  inkColor?: string;
  paperColor?: string;
  accentColor?: string;
  size?: number;
}

export const StampThumbnail: React.FC<StampThumbnailProps> = ({
  stampId,
  inkColor = '#EAE5DA',
  paperColor = '#27272E',
  accentColor = '#C8923A',
  size = 54,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(size / 2, size / 2);
    const glyphScale = size / 74;
    ctx.scale(glyphScale, glyphScale);
    drawStampGlyph(ctx, stampId, inkColor, paperColor, accentColor);
    ctx.restore();
  }, [stampId, inkColor, paperColor, accentColor, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-hidden="true"
      className="pointer-events-none shrink-0"
    />
  );
};
