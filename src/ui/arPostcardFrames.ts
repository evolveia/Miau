export type PostcardFrameId =
  | 'none'
  | 'classic_lilac'
  | 'magic_stars'
  | 'party_confetti'
  | 'explorer_space';

export interface PostcardFrameDef {
  id: PostcardFrameId;
  label: string;
  emoji: string;
  borderHex: string;
  accentHex: string;
  bannerBg: string;
  textColor: string;
  subtitle: string;
  stickers: [string, string, string, string];
}

export const POSTCARD_FRAMES: PostcardFrameDef[] = [
  {
    id: 'none',
    label: 'Sem Moldura',
    emoji: '📷',
    borderHex: 'transparent',
    accentHex: '#ffffff',
    bannerBg: 'rgba(45, 27, 78, 0.72)',
    textColor: '#ffffff',
    subtitle: 'Foto em Realidade Aumentada',
    stickers: ['', '', '', ''],
  },
  {
    id: 'classic_lilac',
    label: 'Cartão Lilás',
    emoji: '📮',
    borderHex: '#f5f3ff',
    accentHex: '#8b5cf6',
    bannerBg: '#ede9fe',
    textColor: '#3b1f6e',
    subtitle: 'Lembrança Especial do Miau',
    stickers: ['🐾', '💖', '🌸', '✨'],
  },
  {
    id: 'magic_stars',
    label: 'Estrelas Mágicas',
    emoji: '🌟',
    borderHex: '#fef9c3',
    accentHex: '#eab308',
    bannerBg: '#4c1d95',
    textColor: '#fef08a',
    subtitle: 'Noite de Brilho e Carinho',
    stickers: ['🌟', '🌙', '✨', '🪄'],
  },
  {
    id: 'party_confetti',
    label: 'Festa Colorida',
    emoji: '🎉',
    borderHex: '#ffe4e6',
    accentHex: '#f43f5e',
    bannerBg: '#fff1f2',
    textColor: '#9f1239',
    subtitle: 'Dia de Muita Diversão!',
    stickers: ['🎉', '🎈', '🎊', '🥳'],
  },
  {
    id: 'explorer_space',
    label: 'Explorador AR',
    emoji: '🚀',
    borderHex: '#e0f2fe',
    accentHex: '#0284c7',
    bannerBg: '#0f172a',
    textColor: '#bae6fd',
    subtitle: 'Missão Espacial no Mundo Real',
    stickers: ['🚀', '🪐', '🛸', '⭐'],
  },
];

export function getPostcardFrameById(id: PostcardFrameId): PostcardFrameDef {
  return (
    POSTCARD_FRAMES.find((frame) => frame.id === id) ?? POSTCARD_FRAMES[0]
  );
}

export function formatPostcardCaption(
  petName: string,
  frameId: PostcardFrameId,
  date = new Date()
): string {
  const safeName = (petName || 'Miau').trim() || 'Miau';
  const frame = getPostcardFrameById(frameId);
  const formattedDate = date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `🐾 ${safeName} • ${frame.subtitle} • ${formattedDate}`;
}

export function drawPostcardFrameOnCanvas(
  ctx: CanvasRenderingContext2D,
  outW: number,
  outH: number,
  frameId: PostcardFrameId,
  petName: string,
  date = new Date()
): void {
  const frame = getPostcardFrameById(frameId);

  if (frame.id === 'none') {
    ctx.save();
    ctx.fillStyle = frame.bannerBg;
    ctx.beginPath();
    ctx.roundRect(24, outH - 72, 265, 46, 23);
    ctx.fill();
    ctx.fillStyle = frame.textColor;
    ctx.font = 'bold 22px Nunito, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐾 Miau • Modo AR', 44, outH - 49);
    ctx.restore();
    return;
  }

  const borderSide = Math.round(outW * 0.042);
  const borderTop = Math.round(outW * 0.042);
  const footerHeight = Math.round(outW * 0.145);

  ctx.save();

  // Outer postcard frame matte drawn around the camera+pet stage (left, top, right, bottom)
  ctx.fillStyle = frame.borderHex;
  ctx.beginPath();
  ctx.rect(0, 0, outW, borderTop);
  ctx.rect(0, outH - footerHeight, outW, footerHeight);
  ctx.rect(0, borderTop, borderSide, outH - borderTop - footerHeight);
  ctx.rect(
    outW - borderSide,
    borderTop,
    borderSide,
    outH - borderTop - footerHeight
  );
  ctx.fill();

  // Inner accent border
  ctx.strokeStyle = frame.accentHex;
  ctx.lineWidth = Math.max(5, Math.round(outW * 0.008));
  ctx.beginPath();
  ctx.roundRect(
    borderSide - 2,
    borderTop - 2,
    outW - borderSide * 2 + 4,
    outH - borderTop - footerHeight + 4,
    24
  );
  ctx.stroke();

  // Stylized postcard bottom banner pill
  const bannerMarginX = borderSide + Math.round(outW * 0.02);
  const bannerY = outH - footerHeight + Math.round(footerHeight * 0.14);
  const bannerH = Math.round(footerHeight * 0.72);
  const bannerW = outW - bannerMarginX * 2;

  ctx.fillStyle = frame.bannerBg;
  ctx.strokeStyle = frame.accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bannerMarginX, bannerY, bannerW, bannerH, 22);
  ctx.fill();
  ctx.stroke();

  // Postcard stamp icon on the right side of the footer
  const stampSize = Math.round(bannerH * 0.72);
  const stampX = bannerMarginX + bannerW - stampSize - Math.round(outW * 0.02);
  const stampY = bannerY + Math.round((bannerH - stampSize) / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.strokeStyle = frame.accentHex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(stampX, stampY, stampSize, stampSize, 12);
  ctx.fill();
  ctx.stroke();

  ctx.font = `${Math.round(stampSize * 0.56)}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(frame.emoji, stampX + stampSize / 2, stampY + stampSize / 2 + 2);

  // Personalized title + date caption
  const safeName = (petName || 'Miau').trim() || 'Miau';
  const formattedDate = date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  ctx.fillStyle = frame.textColor;
  ctx.textAlign = 'left';
  ctx.font = `bold ${Math.round(outW * 0.033)}px Nunito, sans-serif`;
  ctx.fillText(
    `📮 Cartão Postal • ${safeName}`,
    bannerMarginX + 20,
    bannerY + bannerH * 0.36,
    bannerW - stampSize - 52
  );

  ctx.font = `bold ${Math.round(outW * 0.023)}px Nunito, sans-serif`;
  ctx.globalAlpha = 0.88;
  ctx.fillText(
    `${frame.subtitle} • ${formattedDate}`,
    bannerMarginX + 20,
    bannerY + bannerH * 0.72,
    bannerW - stampSize - 52
  );
  ctx.globalAlpha = 1;

  // Four decorative corner stickers
  const stickerFontSize = Math.round(outW * 0.056);
  ctx.font = `${stickerFontSize}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cornerPositions: Array<[number, number]> = [
    [borderSide + stickerFontSize * 0.52, borderTop + stickerFontSize * 0.58],
    [
      outW - borderSide - stickerFontSize * 0.52,
      borderTop + stickerFontSize * 0.58,
    ],
    [
      borderSide + stickerFontSize * 0.52,
      outH - footerHeight - stickerFontSize * 0.58,
    ],
    [
      outW - borderSide - stickerFontSize * 0.52,
      outH - footerHeight - stickerFontSize * 0.58,
    ],
  ];
  frame.stickers.forEach((sticker, idx) => {
    if (!sticker) return;
    const [sx, sy] = cornerPositions[idx];
    ctx.fillText(sticker, sx, sy);
  });

  ctx.restore();
}
