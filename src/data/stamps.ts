import { StampDefinition, StampPackId } from '../types/map';

export const STAMP_PACKS: { id: StampPackId; label: string; description: string }[] = [
  { id: 'settlements', label: 'Settlements', description: 'Citadels, walled towns, harbors & hamlets' },
  { id: 'landmarks', label: 'Landmarks', description: 'Spires, weathered ruins, bridges & gates' },
  { id: 'terrain', label: 'Terrain & Flora', description: 'Etched peaks, volcanoes, gnarled trees & cliffs' },
  { id: 'nautical', label: 'Nautical', description: 'Engraved compasses, vessels, serpents & scales' },
  { id: 'lore', label: 'Danger & Lore', description: 'Dragon crests, caverns, monoliths & battles' },
];

export const STAMP_LIBRARY: StampDefinition[] = [
  // Settlements (8)
  { id: 'citadel', name: 'Imperial Citadel', pack: 'settlements', tags: ['capital', 'castle', 'fortress'], defaultScale: 1.2 },
  { id: 'walled-city', name: 'Walled City', pack: 'settlements', tags: ['city', 'town', 'walls'], defaultScale: 1.1 },
  { id: 'fortress-keep', name: 'Border Keep', pack: 'settlements', tags: ['castle', 'fort', 'tower'], defaultScale: 1.0 },
  { id: 'watchtower', name: 'Watchtower', pack: 'settlements', tags: ['tower', 'outpost', 'beacon'], defaultScale: 0.9 },
  { id: 'harbor-port', name: 'Harbor Port', pack: 'settlements', tags: ['port', 'dock', 'coast', 'anchor'], defaultScale: 1.0 },
  { id: 'village', name: 'Market Village', pack: 'settlements', tags: ['village', 'houses', 'town'], defaultScale: 0.92 },
  { id: 'hamlet', name: 'Farm Hamlet', pack: 'settlements', tags: ['farm', 'cottages', 'small'], defaultScale: 0.85 },
  { id: 'oasis-town', name: 'Desert Caravanserai', pack: 'settlements', tags: ['desert', 'dome', 'oasis'], defaultScale: 1.0 },

  // Landmarks (8)
  { id: 'wizard-spire', name: 'Arcane Spire', pack: 'landmarks', tags: ['magic', 'tower', 'wizard'], defaultScale: 1.05 },
  { id: 'ancient-ruins', name: 'Sunken Ruins', pack: 'landmarks', tags: ['ruins', 'columns', 'temple'], defaultScale: 1.0 },
  { id: 'standing-stones', name: 'Standing Stones', pack: 'landmarks', tags: ['monolith', 'circle', 'druid'], defaultScale: 0.95 },
  { id: 'stone-bridge', name: 'Arched Bridge', pack: 'landmarks', tags: ['bridge', 'river', 'crossing'], defaultScale: 1.0 },
  { id: 'lighthouse', name: 'Great Lighthouse', pack: 'landmarks', tags: ['coast', 'beacon', 'sea'], defaultScale: 1.05 },
  { id: 'abbey', name: 'Cathedral Abbey', pack: 'landmarks', tags: ['church', 'monastery', 'spire'], defaultScale: 1.05 },
  { id: 'dwarven-gate', name: 'Mountain Gate', pack: 'landmarks', tags: ['dwarf', 'mine', 'tunnel'], defaultScale: 1.0 },
  { id: 'obelisk', name: 'Sun Obelisk', pack: 'landmarks', tags: ['monument', 'desert', 'pillar'], defaultScale: 0.95 },

  // Terrain & Flora (8)
  { id: 'grand-peak', name: 'Grand Summit', pack: 'terrain', tags: ['mountain', 'peak', 'snow'], defaultScale: 1.25 },
  { id: 'twin-peaks', name: 'Twin Crags', pack: 'terrain', tags: ['mountain', 'pass', 'ridge'], defaultScale: 1.2 },
  { id: 'volcano', name: 'Active Volcano', pack: 'terrain', tags: ['lava', 'fire', 'caldera'], defaultScale: 1.2 },
  { id: 'world-tree', name: 'Elder World Tree', pack: 'terrain', tags: ['tree', 'forest', 'sacred'], defaultScale: 1.15 },
  { id: 'pine-grove', name: 'Pine Stand', pack: 'terrain', tags: ['trees', 'taiga', 'woods'], defaultScale: 0.95 },
  { id: 'oak-grove', name: 'Oak Copse', pack: 'terrain', tags: ['trees', 'forest', 'meadow'], defaultScale: 0.95 },
  { id: 'palm-oasis', name: 'Palm Oasis', pack: 'terrain', tags: ['palm', 'desert', 'water'], defaultScale: 0.95 },
  { id: 'waterfall', name: 'Highland Falls', pack: 'terrain', tags: ['cliff', 'water', 'cascade'], defaultScale: 1.05 },

  // Nautical & Cartography (8)
  { id: 'compass-ornate', name: 'Ornate Compass Rose', pack: 'nautical', tags: ['compass', 'north', 'navigation'], defaultScale: 1.9 },
  { id: 'compass-minimal', name: 'Mariner’s Pointer', pack: 'nautical', tags: ['compass', 'arrow', 'clean'], defaultScale: 1.3 },
  { id: 'galleon', name: 'Tall Galleon', pack: 'nautical', tags: ['ship', 'sail', 'fleet'], defaultScale: 1.1 },
  { id: 'longship', name: 'Raider Longship', pack: 'nautical', tags: ['viking', 'boat', 'sea'], defaultScale: 1.0 },
  { id: 'sea-serpent', name: 'Sea Serpent', pack: 'nautical', tags: ['monster', 'ocean', 'leviathan'], defaultScale: 1.3 },
  { id: 'kraken', name: 'Kraken Tentacles', pack: 'nautical', tags: ['monster', 'ocean', 'danger'], defaultScale: 1.2 },
  { id: 'sea-reefs', name: 'Jagged Shoals', pack: 'nautical', tags: ['rocks', 'hazard', 'coast'], defaultScale: 0.95 },
  { id: 'scale-bar', name: 'League Scale Bar', pack: 'nautical', tags: ['scale', 'miles', 'legend'], defaultScale: 1.4 },

  // Danger & Lore (6)
  { id: 'dragon-lair', name: 'Dragon’s Roost', pack: 'lore', tags: ['dragon', 'danger', 'beast'], defaultScale: 1.2 },
  { id: 'skull-cavern', name: 'Dread Cavern', pack: 'lore', tags: ['skull', 'dungeon', 'cave'], defaultScale: 1.0 },
  { id: 'arcane-portal', name: 'Rift Monolith', pack: 'lore', tags: ['portal', 'magic', 'vortex'], defaultScale: 1.05 },
  { id: 'battle-site', name: 'Battlefield', pack: 'lore', tags: ['swords', 'war', 'history'], defaultScale: 0.95 },
  { id: 'treasure-mark', name: 'Charted X Mark', pack: 'lore', tags: ['treasure', 'secret', 'quest'], defaultScale: 0.9 },
  { id: 'camp-tents', name: 'War Encampment', pack: 'lore', tags: ['camp', 'army', 'tents'], defaultScale: 1.0 },
];

export function getStampById(id: string): StampDefinition {
  return STAMP_LIBRARY.find((s) => s.id === id) ?? STAMP_LIBRARY[0];
}

/**
 * Draw any stamp in normalized [-36..36] local space using fine copperplate / quill-etched
 * cartographic linework, parallel shadow hachures, and grounding contour strokes.
 */
export function drawStampGlyph(
  ctx: CanvasRenderingContext2D,
  stampId: string,
  inkColor: string,
  fillTint: string,
  accentColor: string
): void {
  ctx.save();
  const baseAlpha = ctx.globalAlpha;
  ctx.strokeStyle = inkColor;
  ctx.fillStyle = fillTint;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Helper: rustic ground-contour base line with subtle hatching ticks
  const drawGroundHatch = (cx: number, y: number, halfW: number) => {
    ctx.save();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 0.85;
    ctx.globalAlpha = baseAlpha * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, y);
    ctx.quadraticCurveTo(cx, y + 1.8, cx + halfW, y);
    ctx.moveTo(cx - halfW * 0.68, y + 2.8);
    ctx.lineTo(cx + halfW * 0.52, y + 2.8);
    ctx.stroke();
    ctx.restore();
  };

  // Helper: parallel diagonal etching lines inside a shaded side face
  const drawHatchLines = (
    x: number,
    yTop: number,
    w: number,
    h: number,
    step = 3.2
  ) => {
    ctx.save();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 0.65;
    ctx.globalAlpha = baseAlpha * 0.55;
    ctx.beginPath();
    for (let yy = yTop + 2; yy < yTop + h - 1; yy += step) {
      ctx.moveTo(x, yy);
      ctx.lineTo(x + w, yy + 1.2);
    }
    ctx.stroke();
    ctx.restore();
  };

  // Helper: muted sepia/ink shadow wash
  const fillShadowWash = (alpha = 0.22) => {
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = baseAlpha * alpha;
    ctx.fill();
    ctx.restore();
  };

  // Helper: muted accent glaze (never flat bright cartoon fill)
  const fillMutedTint = (alpha = 0.34) => {
    ctx.save();
    ctx.fillStyle = fillTint;
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = baseAlpha * alpha;
    ctx.fill();
    ctx.restore();
  };

  // Helper: fine wind-torn swallowtail pennant
  const drawPennant = (x: number, y: number, dir = 1) => {
    ctx.save();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 8.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, y - 8.2);
    ctx.quadraticCurveTo(x + 4 * dir, y - 9, x + 7.5 * dir, y - 7.5);
    ctx.lineTo(x + 5.2 * dir, y - 6.3);
    ctx.lineTo(x + 7.2 * dir, y - 5.2);
    ctx.quadraticCurveTo(x + 3.5 * dir, y - 5.8, x, y - 5.2);
    ctx.closePath();
    fillMutedTint(0.55);
    ctx.stroke();
    ctx.restore();
  };

  switch (stampId) {
    case 'citadel': {
      drawGroundHatch(0, 17, 27);
      // Outer curtain wall with slight rustic taper
      ctx.beginPath();
      ctx.moveTo(-22, 16.5);
      ctx.lineTo(-21, 5);
      ctx.lineTo(21, 5);
      ctx.lineTo(22, 16.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(8, 5, 13, 11.5, 2.8);

      // Left & right octagonal flanking towers
      const drawTower = (tx: number, topY: number, w: number, h: number, roofH: number) => {
        ctx.beginPath();
        ctx.rect(tx - w / 2, topY, w, h);
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        // Shaded right half of tower
        drawHatchLines(tx + 0.5, topY, w / 2 - 0.8, h, 2.8);
        // Steep weathered slate spire
        ctx.beginPath();
        ctx.moveTo(tx - w / 2 - 1.4, topY);
        ctx.quadraticCurveTo(tx - w * 0.15, topY - roofH * 0.55, tx, topY - roofH);
        ctx.quadraticCurveTo(tx + w * 0.15, topY - roofH * 0.55, tx + w / 2 + 1.4, topY);
        ctx.closePath();
        fillMutedTint(0.32);
        ctx.stroke();
        // Shaded right roof face
        ctx.beginPath();
        ctx.moveTo(tx, topY - roofH);
        ctx.lineTo(tx + w / 2 + 1.2, topY);
        ctx.lineTo(tx + 0.5, topY);
        ctx.closePath();
        fillShadowWash(0.24);
      };

      drawTower(-19, -3, 8, 19.5, 11);
      drawTower(19, -3, 8, 19.5, 11);
      drawTower(0, -13, 13, 29.5, 14);
      drawPennant(0, -27, 1);

      // Masonry course ticks & portcullis arch
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-14, 9.5);
      ctx.lineTo(-9, 9.5);
      ctx.moveTo(9, 11.5);
      ctx.lineTo(14, 11.5);
      ctx.stroke();

      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-3.4, 16.5);
      ctx.lineTo(-3.4, 10.5);
      ctx.arc(0, 10.5, 3.4, Math.PI, 0);
      ctx.lineTo(3.4, 16.5);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'walled-city': {
      drawGroundHatch(0, 16, 25);
      // Clustered medieval timber-frame gables rising behind rampart
      const gables = [
        { x: -12, y: 2, w: 9, h: 10 },
        { x: -2, y: 2, w: 10, h: 13 },
        { x: 9, y: 2, w: 9, h: 9 },
        { x: 15, y: 2, w: 6, h: 12 },
      ];
      for (const g of gables) {
        ctx.beginPath();
        ctx.moveTo(g.x - g.w / 2, g.y);
        ctx.lineTo(g.x, g.y - g.h);
        ctx.lineTo(g.x + g.w / 2, g.y);
        ctx.closePath();
        fillMutedTint(0.26);
        ctx.stroke();
        // Right slope shade
        ctx.beginPath();
        ctx.moveTo(g.x, g.y - g.h);
        ctx.lineTo(g.x + g.w / 2, g.y);
        ctx.lineTo(g.x + 0.5, g.y);
        ctx.closePath();
        fillShadowWash(0.24);
      }

      // Low stone curtain wall with weathered merlons
      ctx.beginPath();
      ctx.moveTo(-22, 15.5);
      ctx.lineTo(-21.5, 2.5);
      for (let x = -21.5; x < 19; x += 6) {
        ctx.lineTo(x + 3, 2.5);
        ctx.lineTo(x + 3, 4.8);
        ctx.lineTo(x + 6, 4.8);
        ctx.lineTo(x + 6, 2.5);
      }
      ctx.lineTo(22, 15.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(6, 5, 14, 10, 2.6);

      // Gatehouse arch
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-3.5, 15.5);
      ctx.lineTo(-3.5, 10.5);
      ctx.arc(0, 10.5, 3.5, Math.PI, 0);
      ctx.lineTo(3.5, 15.5);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'fortress-keep': {
      drawGroundHatch(0, 16, 22);
      // Main battered stone donjon
      ctx.beginPath();
      ctx.moveTo(-14, 15.5);
      ctx.lineTo(-12.5, -10);
      ctx.lineTo(12.5, -10);
      ctx.lineTo(14, 15.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(2, -9.5, 10.5, 24.5, 2.8);

      // Parapet crenellations
      for (let x = -12.5; x <= 9; x += 6.2) {
        ctx.beginPath();
        ctx.rect(x, -13.5, 3.8, 3.5);
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
      }
      // Side barbican turret
      ctx.beginPath();
      ctx.rect(9.5, -2, 8, 17.5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(13, -1.5, 4, 16.5, 2.8);
      drawPennant(-10, -13.5, 1);

      // Arrow slits & heavy gate
      ctx.fillStyle = inkColor;
      ctx.fillRect(-6.5, -4, 1.4, 4.8);
      ctx.fillRect(2.5, -4, 1.4, 4.8);
      ctx.beginPath();
      ctx.arc(-1.5, 15.5, 3.8, Math.PI, 0);
      ctx.fill();
      break;
    }

    case 'watchtower': {
      drawGroundHatch(0, 18, 16);
      // Tapered dry-stone beacon tower
      ctx.beginPath();
      ctx.moveTo(-8.5, 17.5);
      ctx.lineTo(-5.5, -11);
      ctx.lineTo(5.5, -11);
      ctx.lineTo(8.5, 17.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(0.5, -10.5, 5.5, 27.5, 2.8);

      // Corbelled timber-and-stone hoarding
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.lineTo(-8.5, -16.5);
      ctx.lineTo(8.5, -16.5);
      ctx.lineTo(8, -11);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();

      // Signal brazier flame & curling smoke wisp
      ctx.beginPath();
      ctx.moveTo(-2.5, -16.5);
      ctx.quadraticCurveTo(0, -24, 2.5, -16.5);
      ctx.closePath();
      fillMutedTint(0.65);
      ctx.stroke();
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0.5, -22);
      ctx.bezierCurveTo(-3, -26, 4, -27, 2.5, -31);
      ctx.stroke();
      ctx.fillStyle = inkColor;
      ctx.fillRect(-1, -4, 2, 5);
      break;
    }

    case 'harbor-port': {
      // Weathered stone quay + gable storehouse
      ctx.beginPath();
      ctx.rect(-19, -4, 15, 12);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(-10, -3.5, 5.5, 11, 2.8);
      ctx.beginPath();
      ctx.moveTo(-21, -4);
      ctx.lineTo(-11.5, -13);
      ctx.lineTo(-2, -4);
      ctx.closePath();
      fillMutedTint(0.32);
      ctx.stroke();

      // Timber jetty pilings
      ctx.beginPath();
      ctx.moveTo(-4, 8);
      ctx.lineTo(6, 8);
      ctx.moveTo(-1, 8);
      ctx.lineTo(-1, 12);
      ctx.moveTo(4, 8);
      ctx.lineTo(4, 12);
      ctx.stroke();

      // Engraved admiralty anchor
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(14, -10, 2.6, 0, Math.PI * 2);
      ctx.moveTo(14, -7.4);
      ctx.lineTo(14, 11);
      ctx.moveTo(9, -3);
      ctx.lineTo(19, -3);
      ctx.moveTo(7, 5.5);
      ctx.quadraticCurveTo(14, 14.5, 21, 5.5);
      ctx.stroke();
      // Flukes
      ctx.beginPath();
      ctx.moveTo(6.5, 6);
      ctx.lineTo(8.5, 4);
      ctx.moveTo(21.5, 6);
      ctx.lineTo(19.5, 4);
      ctx.stroke();

      // Fine water ripples
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-22, 13.5);
      ctx.quadraticCurveTo(-12, 11.5, -2, 13.5);
      ctx.moveTo(-14, 16.5);
      ctx.quadraticCurveTo(-4, 15, 6, 16.5);
      ctx.stroke();
      break;
    }

    case 'village': {
      drawGroundHatch(0, 15, 22);
      const cottages = [
        { x: -11, y: 11, w: 10, h: 7.5 },
        { x: 10, y: 12, w: 10, h: 7.5 },
        { x: -1, y: 5, w: 11, h: 8.5 },
      ];
      for (const c of cottages) {
        ctx.beginPath();
        ctx.rect(c.x - c.w / 2, c.y - c.h, c.w, c.h);
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        drawHatchLines(c.x + 0.5, c.y - c.h + 0.5, c.w / 2 - 1, c.h - 1, 2.5);
        // Steep thatched roof
        ctx.beginPath();
        ctx.moveTo(c.x - c.w / 2 - 2, c.y - c.h + 0.5);
        ctx.lineTo(c.x, c.y - c.h - 6.5);
        ctx.lineTo(c.x + c.w / 2 + 2, c.y - c.h + 0.5);
        ctx.closePath();
        fillMutedTint(0.3);
        ctx.stroke();
      }
      break;
    }

    case 'hamlet': {
      drawGroundHatch(0, 13, 18);
      ctx.beginPath();
      ctx.rect(-8, 2, 13, 9);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(-1, 2.5, 5.5, 8, 2.5);
      ctx.beginPath();
      ctx.moveTo(-10, 2.5);
      ctx.lineTo(-1.5, -6.5);
      ctx.lineTo(7, 2.5);
      ctx.closePath();
      fillMutedTint(0.3);
      ctx.stroke();
      // Stone chimney & wisp
      ctx.beginPath();
      ctx.moveTo(2.5, -2.5);
      ctx.lineTo(2.5, -7.5);
      ctx.stroke();
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(3, -9);
      ctx.bezierCurveTo(6.5, -12, 2.5, -14, 6, -17);
      // Ploughed furrow dashes
      ctx.moveTo(-15, 16);
      ctx.lineTo(13, 16);
      ctx.moveTo(-10, 19);
      ctx.lineTo(16, 19);
      ctx.stroke();
      break;
    }

    case 'oasis-town': {
      drawGroundHatch(0, 16, 23);
      ctx.beginPath();
      ctx.rect(-18, 3, 36, 12.5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(4, 3.5, 13.5, 11.5, 2.8);
      // Pointed ribbed cupola dome
      ctx.beginPath();
      ctx.moveTo(-9.5, 3);
      ctx.bezierCurveTo(-10, -8, -4, -14, 0, -18.5);
      ctx.bezierCurveTo(4, -14, 10, -8, 9.5, 3);
      ctx.closePath();
      fillMutedTint(0.32);
      ctx.stroke();
      // Ribbed dome lines
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(0, -18.5);
      ctx.lineTo(0, 3);
      ctx.moveTo(0, -18.5);
      ctx.quadraticCurveTo(5, -7, 4.5, 3);
      ctx.stroke();
      // Slender minaret
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.rect(13.5, -14, 4.5, 29.5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(13.5, -14);
      ctx.lineTo(15.75, -21);
      ctx.lineTo(18, -14);
      ctx.closePath();
      fillMutedTint(0.35);
      ctx.stroke();
      // Pointed arch doorway
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-3.5, 15.5);
      ctx.lineTo(-3.5, 10);
      ctx.quadraticCurveTo(0, 6.5, 3.5, 10);
      ctx.lineTo(3.5, 15.5);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'wizard-spire': {
      drawGroundHatch(0, 20, 16);
      // Tall slender gothic spire
      ctx.beginPath();
      ctx.moveTo(-7, 19.5);
      ctx.lineTo(-4, -11);
      ctx.lineTo(4, -11);
      ctx.lineTo(7, 19.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(0.5, -10.5, 4.5, 29.5, 3);
      // Conical witch-hat needle roof
      ctx.beginPath();
      ctx.moveTo(-7, -11);
      ctx.quadraticCurveTo(-2, -20, 0, -30);
      ctx.quadraticCurveTo(2, -20, 7, -11);
      ctx.closePath();
      fillMutedTint(0.35);
      ctx.stroke();
      // Delicate astrolabe rings around spire
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, -11, 14, 4, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, -18);
      ctx.lineTo(-11, -14);
      ctx.moveTo(-13, -16);
      ctx.lineTo(-9, -16);
      ctx.stroke();
      break;
    }

    case 'ancient-ruins': {
      drawGroundHatch(0, 17, 24);
      // Cracked plinth
      ctx.beginPath();
      ctx.rect(-20, 12, 40, 4.5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Fluted broken columns
      const cols = [
        { x: -15, h: 20, broken: false },
        { x: -3, h: 12, broken: true },
        { x: 10, h: 21, broken: false },
      ];
      for (const c of cols) {
        ctx.beginPath();
        ctx.moveTo(c.x, 12);
        ctx.lineTo(c.x, 12 - c.h);
        if (c.broken) {
          ctx.lineTo(c.x + 2.5, 12 - c.h + 2.5);
          ctx.lineTo(c.x + 5, 12 - c.h - 1);
        } else {
          ctx.lineTo(c.x + 5, 12 - c.h);
        }
        ctx.lineTo(c.x + 5, 12);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        // Vertical fluting ink line
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(c.x + 2.5, 12 - c.h + 1);
        ctx.lineTo(c.x + 2.5, 12);
        ctx.stroke();
        ctx.lineWidth = 1.2;
      }
      // Tilted broken entablature
      ctx.beginPath();
      ctx.moveTo(-18, -10.5);
      ctx.lineTo(-4, -12);
      ctx.lineTo(-3, -8);
      ctx.lineTo(-17, -7);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'standing-stones': {
      drawGroundHatch(0, 16, 24);
      const monoliths = [
        [-17, 13, -15, -7, -11, -11, -9, 13],
        [-5, 14.5, -3.5, -14, 1.5, -17, 4.5, 14.5],
        [9, 13, 10.5, -7, 15, -9, 17, 13],
      ];
      for (const m of monoliths) {
        ctx.beginPath();
        ctx.moveTo(m[0], m[1]);
        ctx.lineTo(m[2], m[3]);
        ctx.lineTo(m[4], m[5]);
        ctx.lineTo(m[6], m[7]);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        // Right weathered shadow edge
        ctx.beginPath();
        ctx.moveTo(m[4], m[5]);
        ctx.lineTo(m[6], m[7]);
        ctx.lineTo((m[0] + m[6]) / 2, m[7]);
        ctx.closePath();
        fillShadowWash(0.24);
      }
      break;
    }

    case 'stone-bridge': {
      // Double-arch mason bridge with fine voussoir stones
      ctx.beginPath();
      ctx.moveTo(-25, 11);
      ctx.lineTo(-24, -4);
      ctx.quadraticCurveTo(0, -10.5, 24, -4);
      ctx.lineTo(25, 11);
      ctx.lineTo(15, 11);
      ctx.arc(8, 11, 7, 0, Math.PI, true);
      ctx.lineTo(1, 11);
      ctx.lineTo(-1, 11);
      ctx.arc(-8, 11, 7, 0, Math.PI, true);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Coping line & stone ticks
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-24, -1.5);
      ctx.quadraticCurveTo(0, -8, 24, -1.5);
      ctx.moveTo(-18, 14);
      ctx.quadraticCurveTo(0, 12, 18, 14);
      ctx.stroke();
      break;
    }

    case 'lighthouse': {
      drawGroundHatch(0, 19, 19);
      // Craggy sea-rock plinth
      ctx.beginPath();
      ctx.moveTo(-17, 18.5);
      ctx.lineTo(-11, 11);
      ctx.lineTo(-4, 12.5);
      ctx.lineTo(4, 10.5);
      ctx.lineTo(12, 12);
      ctx.lineTo(17, 18.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Tapered stone tower
      ctx.beginPath();
      ctx.moveTo(-6.5, 11.5);
      ctx.lineTo(-4, -14);
      ctx.lineTo(4, -14);
      ctx.lineTo(6.5, 11.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(0.5, -13.5, 4.5, 24.5, 2.8);
      // Lantern gallery & cupola
      ctx.beginPath();
      ctx.rect(-4.8, -19.5, 9.6, 5.5);
      fillMutedTint(0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5.5, -19.5);
      ctx.quadraticCurveTo(0, -26, 5.5, -19.5);
      ctx.closePath();
      ctx.fillStyle = inkColor;
      ctx.fill();
      // Fine dotted beacon rays
      ctx.lineWidth = 0.85;
      ctx.setLineDash([2.5, 2.5]);
      ctx.beginPath();
      ctx.moveTo(-8, -17.5);
      ctx.lineTo(-22, -22);
      ctx.moveTo(-8, -16);
      ctx.lineTo(-20, -13);
      ctx.moveTo(8, -17.5);
      ctx.lineTo(22, -22);
      ctx.moveTo(8, -16);
      ctx.lineTo(20, -13);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'abbey': {
      drawGroundHatch(0, 17, 22);
      // Abbey nave
      ctx.beginPath();
      ctx.rect(-17, 1, 34, 15.5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(6, 1.5, 10.5, 14.5, 2.8);
      // Crossing bell tower
      ctx.beginPath();
      ctx.rect(-6.5, -13, 13, 29.5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(1, -12.5, 5, 28.5, 2.8);
      // Gothic spire & cross finial
      ctx.beginPath();
      ctx.moveTo(-7, -13);
      ctx.lineTo(0, -26);
      ctx.lineTo(7, -13);
      ctx.closePath();
      fillMutedTint(0.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(0, -31);
      ctx.moveTo(-2.5, -29);
      ctx.lineTo(2.5, -29);
      ctx.stroke();
      // Rose window & lancet arches
      ctx.beginPath();
      ctx.arc(0, -4, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = inkColor;
      ctx.fillRect(-12, 6, 2, 5);
      ctx.fillRect(10, 6, 2, 5);
      break;
    }

    case 'dwarven-gate': {
      drawGroundHatch(0, 17, 26);
      // Craggy mountain face
      ctx.beginPath();
      ctx.moveTo(-25, 16.5);
      ctx.lineTo(-14, -13);
      ctx.lineTo(-1, -22);
      ctx.lineTo(14, -12);
      ctx.lineTo(25, 16.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Right rock facet shading
      ctx.beginPath();
      ctx.moveTo(-1, -22);
      ctx.lineTo(4, -4);
      ctx.lineTo(25, 16.5);
      ctx.lineTo(14, -12);
      ctx.closePath();
      fillShadowWash(0.26);
      // Recessed stone portal lintel
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-8, 16.5);
      ctx.lineTo(-8, 1);
      ctx.lineTo(-3.5, -4);
      ctx.lineTo(3.5, -4);
      ctx.lineTo(8, 1);
      ctx.lineTo(8, 16.5);
      ctx.closePath();
      ctx.fill();
      // Runic pillars
      ctx.strokeStyle = fillTint;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 16.5);
      ctx.stroke();
      break;
    }

    case 'obelisk': {
      drawGroundHatch(0, 18, 16);
      ctx.beginPath();
      ctx.rect(-10, 12.5, 20, 5);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5, 12.5);
      ctx.lineTo(-3, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(3, -18);
      ctx.lineTo(5, 12.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Right shaded bevel
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(3, -18);
      ctx.lineTo(5, 12.5);
      ctx.lineTo(0, 12.5);
      ctx.closePath();
      fillShadowWash(0.28);
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(0, 12.5);
      ctx.stroke();
      break;
    }

    case 'grand-peak': {
      drawGroundHatch(0, 17, 27);
      // Hand-engraved Tolkien-style peak with jagged ridge spine & fine hachures
      ctx.beginPath();
      ctx.moveTo(-26, 16.5);
      ctx.lineTo(-12, -4);
      ctx.lineTo(-3, -23);
      ctx.lineTo(10, -2);
      ctx.lineTo(26, 16.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Shaded leeward side
      ctx.beginPath();
      ctx.moveTo(-3, -23);
      ctx.lineTo(2, -4);
      ctx.lineTo(-1, 8);
      ctx.lineTo(3, 16.5);
      ctx.lineTo(26, 16.5);
      ctx.lineTo(10, -2);
      ctx.closePath();
      fillShadowWash(0.28);
      // Spine ridge line
      ctx.beginPath();
      ctx.moveTo(-3, -23);
      ctx.lineTo(2, -4);
      ctx.lineTo(-1, 8);
      ctx.lineTo(3, 16.5);
      ctx.stroke();
      // Fine parallel slope hachures on shaded flank
      ctx.lineWidth = 0.75;
      for (let i = 1; i <= 5; i++) {
        const y = -18 + i * 6.2;
        ctx.beginPath();
        ctx.moveTo(1, y);
        ctx.lineTo(6 + i * 2.4, y + 3.5);
        ctx.stroke();
      }
      break;
    }

    case 'twin-peaks': {
      drawGroundHatch(0, 16.5, 27);
      const drawEtchedPeak = (cx: number, cy: number, w: number, h: number) => {
        ctx.beginPath();
        ctx.moveTo(cx - w, cy);
        ctx.lineTo(cx, cy - h);
        ctx.lineTo(cx + w, cy);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - h);
        ctx.lineTo(cx + w * 0.16, cy - h * 0.35);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + w, cy);
        ctx.closePath();
        fillShadowWash(0.26);
        ctx.beginPath();
        ctx.moveTo(cx, cy - h);
        ctx.lineTo(cx + w * 0.16, cy - h * 0.35);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      };
      drawEtchedPeak(-10, 16, 16, 25);
      drawEtchedPeak(9, 16, 18, 31);
      break;
    }

    case 'volcano': {
      drawGroundHatch(0, 17, 26);
      ctx.beginPath();
      ctx.moveTo(-25, 16.5);
      ctx.quadraticCurveTo(-12, 2, -6.5, -13);
      ctx.lineTo(6.5, -13);
      ctx.quadraticCurveTo(12, 2, 25, 16.5);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Shaded right flank
      ctx.beginPath();
      ctx.moveTo(1, -13);
      ctx.lineTo(6.5, -13);
      ctx.quadraticCurveTo(12, 2, 25, 16.5);
      ctx.lineTo(4, 16.5);
      ctx.closePath();
      fillShadowWash(0.28);
      // Etched crater rim & rising ash curls
      ctx.beginPath();
      ctx.ellipse(0, -13, 6.5, 2, 0, 0, Math.PI * 2);
      fillMutedTint(0.55);
      ctx.stroke();
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.bezierCurveTo(-11, -22, 6, -24, 1, -31);
      ctx.moveTo(3, -16);
      ctx.bezierCurveTo(11, -21, 18, -22, 14, -29);
      ctx.stroke();
      break;
    }

    case 'world-tree': {
      drawGroundHatch(0, 20, 18);
      // Gnarled ancient trunk & buttress roots
      ctx.beginPath();
      ctx.moveTo(-11, 19.5);
      ctx.quadraticCurveTo(-4, 14, -4, 1);
      ctx.lineTo(4, 1);
      ctx.quadraticCurveTo(4, 14, 11, 19.5);
      ctx.stroke();
      // Bark grain lines
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-1, 3);
      ctx.lineTo(-2, 16);
      ctx.moveTo(1.5, 5);
      ctx.lineTo(3, 17);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      // Scalloped woodcut foliage crown
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.bezierCurveTo(-24, -6, -18, -16, -8, -15);
      ctx.bezierCurveTo(-6, -26, 8, -26, 10, -15);
      ctx.bezierCurveTo(20, -15, 24, -4, 15, 3);
      ctx.quadraticCurveTo(0, 6, -16, 2);
      ctx.closePath();
      fillMutedTint(0.25);
      ctx.stroke();
      // Right-hand foliage shading arcs
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(8, -6, 7, -0.5, 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1, -13, 6, -0.3, 1.3);
      ctx.stroke();
      break;
    }

    case 'pine-grove': {
      drawGroundHatch(0, 16, 21);
      const pines = [
        { x: -11, y: 14, h: 21 },
        { x: 11, y: 14, h: 20 },
        { x: 0, y: 15.5, h: 26 },
      ];
      for (const p of pines) {
        // Stem
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y - p.h);
        ctx.stroke();
        // Etched conifer boughs
        const tiers = 5;
        for (let t = 0; t < tiers; t++) {
          const ty = p.y - p.h + 4 + t * (p.h * 0.16);
          const bw = 2.6 + t * 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x - bw, ty + 2.4);
          ctx.quadraticCurveTo(p.x, ty, p.x + bw, ty + 2.4);
          ctx.stroke();
        }
      }
      break;
    }

    case 'oak-grove': {
      drawGroundHatch(0, 16, 22);
      const trees = [
        { x: -11, y: 3, r: 8 },
        { x: 11, y: 4, r: 7.5 },
        { x: 0, y: -3, r: 9.5 },
      ];
      for (const t of trees) {
        ctx.beginPath();
        ctx.moveTo(t.x, t.y + t.r * 0.8);
        ctx.lineTo(t.x, t.y + t.r + 6.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        fillMutedTint(0.24);
        ctx.stroke();
        // Fine canopy hatch crescent
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(t.x + 1.5, t.y + 1, t.r * 0.72, -0.4, 1.5);
        ctx.stroke();
        ctx.lineWidth = 1.2;
      }
      break;
    }

    case 'palm-oasis': {
      ctx.beginPath();
      ctx.ellipse(2, 13, 17, 4.5, 0, 0, Math.PI * 2);
      fillMutedTint(0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.quadraticCurveTo(-11, -2, -4, -14);
      ctx.stroke();
      const angles = [-2.5, -1.9, -1.1, -0.4, 0.35];
      for (const a of angles) {
        ctx.beginPath();
        ctx.moveTo(-4, -14);
        ctx.quadraticCurveTo(
          -4 + Math.cos(a) * 9,
          -14 + Math.sin(a) * 9 - 2,
          -4 + Math.cos(a) * 15,
          -14 + Math.sin(a) * 13 + 4
        );
        ctx.stroke();
      }
      break;
    }

    case 'waterfall': {
      ctx.beginPath();
      ctx.moveTo(-22, -13);
      ctx.lineTo(-7, -13);
      ctx.lineTo(-9, 13);
      ctx.moveTo(22, -13);
      ctx.lineTo(7, -13);
      ctx.lineTo(9, 13);
      ctx.stroke();
      // Fine falling water lines
      ctx.lineWidth = 0.85;
      for (let x = -4; x <= 4; x += 2.6) {
        ctx.beginPath();
        ctx.moveTo(x, -13);
        ctx.lineTo(x, 12);
        ctx.stroke();
      }
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 14, 15, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'compass-ornate': {
      // Engraved 16-point mariner's wind rose
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, 24.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, 21.5, 0, Math.PI * 2);
      ctx.stroke();

      // 32 degree perimeter ticks
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 21.5, Math.sin(a) * 21.5);
        ctx.lineTo(Math.cos(a) * 24.5, Math.sin(a) * 24.5);
        ctx.stroke();
      }

      // Secondary intercardinal darts
      ctx.lineWidth = 0.95;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -19);
        ctx.lineTo(3, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = inkColor;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -19);
        ctx.lineTo(-3, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Primary 4-point cardinal star with classic split black/white facets
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        const len = i === 0 ? 32 : 26.5;
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(4.8, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? accentColor : inkColor;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-4.8, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Center fleur medallion
      ctx.fillStyle = fillTint;
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'compass-minimal': {
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, -29);
      ctx.lineTo(0, 24);
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -29);
      ctx.lineTo(4.5, -13);
      ctx.lineTo(0, -16.5);
      ctx.lineTo(-4.5, -13);
      ctx.closePath();
      ctx.fillStyle = inkColor;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'galleon': {
      // Engraved carrack hull with forecastle & stern lantern
      ctx.beginPath();
      ctx.moveTo(-21, 5);
      ctx.lineTo(-14, 14);
      ctx.lineTo(14, 14);
      ctx.lineTo(22, 2);
      ctx.lineTo(14, 6);
      ctx.lineTo(-13, 6);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(-12, 7.5, 24, 5.5, 2.4);

      // Masts & standing rigging
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-4, -22);
      ctx.moveTo(8, 6);
      ctx.lineTo(8, -17);
      ctx.stroke();
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(-18, 5);
      ctx.moveTo(8, -16);
      ctx.lineTo(19, 3);
      ctx.stroke();

      // Billowing canvas square-sails with seam lines
      ctx.lineWidth = 1.15;
      ctx.fillStyle = fillTint;
      ctx.beginPath();
      ctx.moveTo(-14, -17);
      ctx.quadraticCurveTo(3, -10, -14, 1);
      ctx.quadraticCurveTo(-5, -8, -14, -17);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1, -13);
      ctx.quadraticCurveTo(15, -7, 2, 2);
      ctx.quadraticCurveTo(8, -6, 1, -13);
      ctx.fill();
      ctx.stroke();
      drawPennant(-4, -21, 1);
      // Wake ripples
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-22, 16);
      ctx.quadraticCurveTo(0, 14, 22, 16);
      ctx.stroke();
      break;
    }

    case 'longship': {
      ctx.beginPath();
      ctx.moveTo(-23, 1);
      ctx.quadraticCurveTo(-18, 12, 0, 12);
      ctx.quadraticCurveTo(18, 12, 23, 1);
      ctx.quadraticCurveTo(15, 7.5, 0, 7.5);
      ctx.quadraticCurveTo(-15, 7.5, -23, 1);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      // Mast & striped square sail
      ctx.beginPath();
      ctx.moveTo(0, 7.5);
      ctx.lineTo(0, -19);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, -15);
      ctx.quadraticCurveTo(0, -17, 11, -15);
      ctx.quadraticCurveTo(14, -4, 9, 3);
      ctx.quadraticCurveTo(0, 1.5, -9, 3);
      ctx.quadraticCurveTo(-14, -4, -11, -15);
      ctx.closePath();
      fillMutedTint(0.28);
      ctx.stroke();
      // Sail stripe etchings
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-4, -15);
      ctx.quadraticCurveTo(-2, -6, -4, 2);
      ctx.moveTo(4, -15);
      ctx.quadraticCurveTo(6, -6, 4, 2);
      ctx.stroke();
      break;
    }

    case 'sea-serpent': {
      // Engraved Carta Marina sea beast coiling through waves
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-24, 8);
      ctx.bezierCurveTo(-22, -14, -12, -16, -9, -3);
      ctx.bezierCurveTo(-6, 8, 2, -13, 8, -2);
      ctx.bezierCurveTo(13, 7, 19, -9, 25, 2);
      ctx.stroke();
      // Dorsal spines
      ctx.lineWidth = 0.85;
      const spines = [
        [-17, -10],
        [-14, -11],
        [2, -8],
        [5, -8],
        [18, -4],
      ];
      for (const [sx, sy] of spines) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 1, sy - 4);
        ctx.stroke();
      }
      // Snout head
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-23, -3);
      ctx.lineTo(-30, -8);
      ctx.lineTo(-21, -10);
      ctx.closePath();
      fillMutedTint(0.4);
      ctx.stroke();
      // Etched wave lines
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-28, 12);
      ctx.quadraticCurveTo(-14, 9, 0, 12);
      ctx.quadraticCurveTo(14, 15, 28, 11);
      ctx.stroke();
      break;
    }

    case 'kraken': {
      const arms = [
        [-17, 11, -26, -6, -13, -14],
        [-6, 11, -14, -18, -2, -24],
        [6, 11, 14, -18, 2, -22],
        [17, 11, 26, -5, 15, -13],
      ];
      ctx.lineWidth = 1.75;
      for (const [x1, y1, cx, cy, x2, y2] of arms) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
      }
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 13.5, 22, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 16.5, 14, 2.5, 0, 0, Math.PI);
      ctx.stroke();
      break;
    }

    case 'sea-reefs': {
      const rocks = [
        [-16, 9, -11, -5, -4, 9],
        [-4, 11, 3, -9, 12, 11],
        [9, 9, 16, -2, 22, 9],
      ];
      for (const [x1, y1, x2, y2, x3, y3] of rocks) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo((x1 + x3) / 2, y3);
        ctx.closePath();
        fillShadowWash(0.28);
      }
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-22, 13);
      ctx.lineTo(24, 13);
      ctx.stroke();
      break;
    }

    case 'scale-bar': {
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.rect(-44, -3.2, 88, 6.4);
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inkColor;
      ctx.fillRect(-44, -3.2, 22, 3.2);
      ctx.fillRect(-22, 0, 22, 3.2);
      ctx.fillRect(0, -3.2, 22, 3.2);
      ctx.fillRect(22, 0, 22, 3.2);
      ctx.font = '600 7.5px "Cormorant Garamond", serif';
      ctx.textAlign = 'center';
      ctx.fillText('0', -44, -8);
      ctx.fillText('50', 0, -8);
      ctx.fillText('100', 44, -8);
      ctx.font = '600 7px "Cormorant Garamond", serif';
      ctx.fillText('LEAGUES', 0, 12.5);
      break;
    }

    case 'dragon-lair': {
      // Engraved heraldic wyvern emblem
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, 13);
      ctx.quadraticCurveTo(-7, 2, -25, -11);
      ctx.quadraticCurveTo(-15, -16, -4, -6);
      ctx.lineTo(0, -19);
      ctx.lineTo(4, -6);
      ctx.quadraticCurveTo(15, -16, 25, -11);
      ctx.quadraticCurveTo(7, 2, 0, 13);
      ctx.closePath();
      fillMutedTint(0.45);
      ctx.stroke();
      // Wing ribs
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(-17, -9);
      ctx.moveTo(4, -4);
      ctx.lineTo(17, -9);
      ctx.stroke();
      break;
    }

    case 'skull-cavern': {
      ctx.beginPath();
      ctx.arc(0, -4, 12, Math.PI * 0.86, Math.PI * 2.14);
      ctx.lineTo(6, 12);
      ctx.lineTo(-6, 12);
      ctx.closePath();
      ctx.fillStyle = fillTint;
      ctx.fill();
      ctx.stroke();
      drawHatchLines(3, -12, 7, 16, 2.8);
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(-4.5, -3, 2.7, 0, Math.PI * 2);
      ctx.arc(4.5, -3, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-2.5, 8);
      ctx.lineTo(-2.5, 12);
      ctx.moveTo(0, 8);
      ctx.lineTo(0, 12);
      ctx.moveTo(2.5, 8);
      ctx.lineTo(2.5, 12);
      ctx.stroke();
      break;
    }

    case 'arcane-portal': {
      drawGroundHatch(0, 19, 16);
      ctx.beginPath();
      ctx.ellipse(0, -1, 13, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, -1, 8.5, 13.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 12);
      ctx.moveTo(-8, -1);
      ctx.lineTo(8, -1);
      ctx.stroke();
      break;
    }

    case 'battle-site': {
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-16, -16);
      ctx.lineTo(15, 15);
      ctx.moveTo(16, -16);
      ctx.lineTo(-15, 15);
      // Crossguards & pommels
      ctx.moveTo(-16, 6);
      ctx.lineTo(-6, 16);
      ctx.moveTo(16, 6);
      ctx.lineTo(6, 16);
      ctx.stroke();
      break;
    }

    case 'treasure-mark': {
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(12, 12);
      ctx.moveTo(12, -12);
      ctx.lineTo(-12, 12);
      ctx.stroke();
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 0.95;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'camp-tents': {
      drawGroundHatch(0, 14, 21);
      const tents = [
        { x: -10, y: 12, w: 13, h: 14 },
        { x: 10, y: 12, w: 13, h: 14 },
        { x: 0, y: 5, w: 15, h: 16 },
      ];
      for (const t of tents) {
        ctx.beginPath();
        ctx.moveTo(t.x - t.w / 2, t.y);
        ctx.lineTo(t.x, t.y - t.h);
        ctx.lineTo(t.x + t.w / 2, t.y);
        ctx.closePath();
        ctx.fillStyle = fillTint;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(t.x, t.y - t.h);
        ctx.lineTo(t.x + t.w / 2, t.y);
        ctx.lineTo(t.x, t.y);
        ctx.closePath();
        fillShadowWash(0.24);
      }
      drawPennant(0, -11, 1);
      break;
    }

    default: {
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}
