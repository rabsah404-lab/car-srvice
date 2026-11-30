import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  FAQ_ITEMS,
  DEFAULT_LOCATIONS,
  DEFAULT_MECHANICS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  HERO_BAY_IMAGE,
  IMG_SVC_BRAKE_REPAIR,
  IMG_SVC_ENGINE_DIAGNOSTICS,
  IMG_SVC_EXTERIOR_DETAILING,
  resolveUniqueMechanicPhoto,
  resolveUniqueServiceImage,
} from '../../data/seedCatalog';

describe('DreamonX Oman seedCatalog & WebP performance', () => {
  it('assigns 19 completely distinct optimized WebP assets across hero, 14 services, and 4 mechanics', () => {
    const allImages = [
      HERO_BAY_IMAGE,
      ...DEFAULT_SERVICES.map((s) => s.imageUrl || ''),
      ...DEFAULT_MECHANICS.map((m) => m.photoUrl || ''),
    ];

    expect(DEFAULT_SERVICES).toHaveLength(14);
    expect(DEFAULT_MECHANICS).toHaveLength(4);
    expect(allImages).toHaveLength(19);
    expect(allImages.every((img) => img.startsWith('/src/assets/images/') && img.endsWith('.webp'))).toBe(true);

    const unique = new Set(allImages);
    expect(unique.size).toBe(19);

    for (const relPath of allImages) {
      const diskPath = path.resolve(process.cwd(), relPath.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(fs.statSync(diskPath).size).toBeLessThan(150 * 1024);
    }
  });

  it('upgrades legacy repeated placeholder or .jpg paths on existing Firestore docs while preserving custom uploads', () => {
    const legacyOil = { ...DEFAULT_SERVICES[1], imageUrl: IMG_SVC_ENGINE_DIAGNOSTICS };
    expect(resolveUniqueServiceImage(legacyOil)).not.toBe(IMG_SVC_ENGINE_DIAGNOSTICS);
    expect(resolveUniqueServiceImage(legacyOil)).toBe(DEFAULT_SERVICES[1].imageUrl);

    const legacyJpg = {
      ...DEFAULT_SERVICES[0],
      imageUrl: '/src/assets/images/svc_general_maintenance_1795276056875.jpg',
    };
    expect(resolveUniqueServiceImage(legacyJpg)).toBe(DEFAULT_SERVICES[0].imageUrl);

    const customOil = { ...DEFAULT_SERVICES[1], imageUrl: 'data:image/webp;base64,custom123' };
    expect(resolveUniqueServiceImage(customOil)).toBe('data:image/webp;base64,custom123');

    const legacyElena = { ...DEFAULT_MECHANICS[1], photoUrl: IMG_SVC_BRAKE_REPAIR };
    expect(resolveUniqueMechanicPhoto(legacyElena)).not.toBe(IMG_SVC_BRAKE_REPAIR);
    expect(resolveUniqueMechanicPhoto(legacyElena)).toBe(DEFAULT_MECHANICS[1].photoUrl);

    const legacySora = { ...DEFAULT_MECHANICS[3], photoUrl: IMG_SVC_EXTERIOR_DETAILING };
    expect(resolveUniqueMechanicPhoto(legacySora)).not.toBe(IMG_SVC_EXTERIOR_DETAILING);
    expect(resolveUniqueMechanicPhoto(legacySora)).toBe(DEFAULT_MECHANICS[3].photoUrl);
  });

  it('configures DreamonX Oman currency, Muscat timezone, Friday closure, and zero loyalty references', () => {
    expect(DEFAULT_SETTINGS.businessName).toContain('DreamonX');
    expect(DEFAULT_SETTINGS.country).toBe('Oman');
    expect(DEFAULT_SETTINGS.currency).toBe('OMR');
    expect(DEFAULT_SETTINGS.timezone).toBe('Asia/Muscat');

    expect(DEFAULT_LOCATIONS.every((l) => l.closedDays?.includes(5))).toBe(true);
    expect(
      FAQ_ITEMS.some((f) => /loyalty|referral/i.test(`${f.q} ${f.a}`))
    ).toBe(false);
  });
});
