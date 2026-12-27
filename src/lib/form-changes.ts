/**
 * Verified form-shift and alternate-form acquisition info for Pokémon species
 * pages, combining curated Soul Gold form rules (sourced from `items.json` &
 * `guides.json`) with dynamic Mega Evolution parsing from the `megaevolutions`
 * guide.
 */

export interface FormObtainInfo {
  /** Base form slug to link back to (e.g. 'dialga', 'charizard'). */
  baseSlug?: string;
  /** Optional base form display name fallback. */
  baseLabel?: string;
  /** Badge label (e.g. 'Form Shift', 'Mega Evolution', 'Primal Reversion'). */
  badge: string;
  /** Optional required item constant (resolved via core.itemByConstant). */
  itemConstant?: string;
  /** Optional item display name (used to resolve Mega items from guides.json). */
  itemName?: string;
  /** Optional required move name (e.g. 'Dragon Ascent'). */
  moveName?: string;
  /** Concise explanation of how to obtain or shift into this form. */
  method: string;
  /** Optional guide document slug & section anchor. */
  guideSlug?: 'legendaries' | 'megaevolutions' | 'giftmons' | 'achievement-rewards';
  guideSection?: string;
}

export const FORM_OBTAIN_INFO: Record<string, FormObtainInfo> = {
  /* ---------------- Creation Trio ---------------- */
  'dialga-origin': {
    baseSlug: 'dialga',
    baseLabel: 'Dialga',
    badge: 'Form Shift',
    itemConstant: 'ITEM_ADAMANT_ORB',
    method: 'Give Dialga the Adamant Orb to hold to shift into Origin Forme.',
    guideSlug: 'legendaries',
    guideSection: 'dialga-palkia-and-giratina',
  },
  'palkia-origin': {
    baseSlug: 'palkia',
    baseLabel: 'Palkia',
    badge: 'Form Shift',
    itemConstant: 'ITEM_LUSTROUS_ORB',
    method: 'Give Palkia the Lustrous Orb to hold to shift into Origin Forme.',
    guideSlug: 'legendaries',
    guideSection: 'dialga-palkia-and-giratina',
  },
  'giratina-origin': {
    baseSlug: 'giratina-altered',
    baseLabel: 'Giratina',
    badge: 'Form Shift',
    itemConstant: 'ITEM_GRISEOUS_ORB',
    method: 'Give Giratina the Griseous Orb to hold to shift into Origin Forme.',
    guideSlug: 'legendaries',
    guideSection: 'dialga-palkia-and-giratina',
  },
  'dialga-primal': {
    baseSlug: 'dialga',
    baseLabel: 'Dialga',
    badge: 'Special Form',
    method: 'Have Grovyle, Dusknoir, and Celebi in your party and interact with the Time Gear on Spear Pillar Summit.',
    guideSlug: 'legendaries',
    guideSection: 'primal-dialga',
  },

  /* ---------------- Box Legendaries & Primal Reversions ---------------- */
  'lugia-shadow': {
    baseSlug: 'lugia',
    baseLabel: 'Lugia',
    badge: 'Special Form',
    method: 'Obtain the Dark Crystal in the Abandoned Rocket Warehouse (Surf south from Route 33, then turn right) and bring it to the Lugia encounter. Defeat Title Defense once if Lugia was already caught.',
    guideSlug: 'legendaries',
    guideSection: 'shadow-lugia',
  },
  'kyogre-primal': {
    baseSlug: 'kyogre',
    baseLabel: 'Kyogre',
    badge: 'Primal Reversion',
    itemName: 'Blue Orb',
    method: 'Reverts automatically in battle when Kyogre holds the Blue Orb.',
    guideSlug: 'legendaries',
    guideSection: 'kyogre',
  },
  'groudon-primal': {
    baseSlug: 'groudon',
    baseLabel: 'Groudon',
    badge: 'Primal Reversion',
    itemName: 'Red Orb',
    method: 'Reverts automatically in battle when Groudon holds the Red Orb.',
    guideSlug: 'legendaries',
    guideSection: 'groudon',
  },
  'rayquaza-mega': {
    baseSlug: 'rayquaza',
    baseLabel: 'Rayquaza',
    badge: 'Mega Evolution',
    moveName: 'Dragon Ascent',
    method: 'Mega Evolves with no held item required as long as Rayquaza knows Dragon Ascent (and you have the Mega Ring).',
    guideSlug: 'megaevolutions',
    guideSection: 'rayquaza',
  },

  /* ---------------- Mythical & Legendary Form Shifts ---------------- */
  'shaymin-sky': {
    baseSlug: 'shaymin-land',
    baseLabel: 'Shaymin',
    badge: 'Form Shift',
    itemConstant: 'ITEM_GRACIDEA',
    method: 'Use the Gracidea on Shaymin during the day to shift into Sky Forme.',
    guideSlug: 'legendaries',
    guideSection: 'shaymin',
  },
  'tornadus-therian': {
    baseSlug: 'tornadus-incarnate',
    baseLabel: 'Tornadus',
    badge: 'Form Shift',
    itemName: 'Reveal Glass',
    method: 'Use the Reveal Glass on Tornadus. Granted automatically with your first Forces of Nature purchase at the Route 50 Battle Café.',
    guideSlug: 'legendaries',
    guideSection: 'tornadus-thundurus-landorus-and-enamorus',
  },
  'thundurus-therian': {
    baseSlug: 'thundurus-incarnate',
    baseLabel: 'Thundurus',
    badge: 'Form Shift',
    itemName: 'Reveal Glass',
    method: 'Use the Reveal Glass on Thundurus. Granted automatically with your first Forces of Nature purchase at the Route 50 Battle Café.',
    guideSlug: 'legendaries',
    guideSection: 'tornadus-thundurus-landorus-and-enamorus',
  },
  'landorus-therian': {
    baseSlug: 'landorus-incarnate',
    baseLabel: 'Landorus',
    badge: 'Form Shift',
    itemName: 'Reveal Glass',
    method: 'Use the Reveal Glass on Landorus. Granted automatically with your first Forces of Nature purchase at the Route 50 Battle Café.',
    guideSlug: 'legendaries',
    guideSection: 'tornadus-thundurus-landorus-and-enamorus',
  },
  'enamorus-therian': {
    baseSlug: 'enamorus-incarnate',
    baseLabel: 'Enamorus',
    badge: 'Form Shift',
    itemName: 'Reveal Glass',
    method: 'Use the Reveal Glass on Enamorus. Granted automatically with your first Forces of Nature purchase at the Route 50 Battle Café.',
    guideSlug: 'legendaries',
    guideSection: 'tornadus-thundurus-landorus-and-enamorus',
  },
  'hoopa-unbound': {
    baseSlug: 'hoopa-confined',
    baseLabel: 'Hoopa',
    badge: 'Form Shift',
    method: 'Shift Hoopa into Unbound Forme using the Prison Bottle. Obtain Hoopa by trading Tinkaton in Rinto Village and visiting Vajra Pyramid post-Champion.',
    guideSlug: 'legendaries',
    guideSection: 'hoopa',
  },

  /* ---------------- Ogerpon Masks ---------------- */
  'ogerpon-wellspring': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Form Shift',
    itemConstant: 'ITEM_WELLSPRING_MASK',
    method: 'Give Ogerpon the Wellspring Mask to hold to shift into Wellspring Mask form.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },
  'ogerpon-hearthflame': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Form Shift',
    itemConstant: 'ITEM_HEARTHFLAME_MASK',
    method: 'Give Ogerpon the Hearthflame Mask to hold to shift into Hearthflame Mask form.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },
  'ogerpon-cornerstone': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Form Shift',
    itemConstant: 'ITEM_CORNERSTONE_MASK',
    method: 'Give Ogerpon the Cornerstone Mask to hold to shift into Cornerstone Mask form.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },
  'ogerpon-teal-tera': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Tera Form',
    method: 'Terastallized Teal Mask form of Ogerpon.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },
  'ogerpon-wellspring-tera': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Tera Form',
    itemConstant: 'ITEM_WELLSPRING_MASK',
    method: 'Terastallized form while holding the Wellspring Mask.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },
  'ogerpon-hearthflame-tera': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Tera Form',
    itemConstant: 'ITEM_HEARTHFLAME_MASK',
    method: 'Terastallized form while holding the Hearthflame Mask.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },
  'ogerpon-cornerstone-tera': {
    baseSlug: 'ogerpon-teal',
    baseLabel: 'Ogerpon',
    badge: 'Tera Form',
    itemConstant: 'ITEM_CORNERSTONE_MASK',
    method: 'Terastallized form while holding the Cornerstone Mask.',
    guideSlug: 'legendaries',
    guideSection: 'ogerpon',
  },

  /* ---------------- Evolution / Gift / Special Forms ---------------- */
  'urshifu-single-strike': {
    baseSlug: 'kubfu',
    baseLabel: 'Kubfu',
    badge: 'Special Evolution',
    itemConstant: 'ITEM_SCROLL_OF_DARKNESS',
    method: 'Evolve Kubfu using the Darkness Scroll (purchased at the Goldenrod Battle Arcade).',
    guideSlug: 'legendaries',
  },
  'urshifu-rapid-strike': {
    baseSlug: 'kubfu',
    baseLabel: 'Kubfu',
    badge: 'Special Evolution',
    itemConstant: 'ITEM_SCROLL_OF_WATERS',
    method: 'Evolve Kubfu using the Water Scroll (purchased at the Goldenrod Battle Arcade).',
    guideSlug: 'legendaries',
  },
  'ursaluna-bloodmoon': {
    baseSlug: 'ursaluna',
    baseLabel: 'Ursaluna',
    badge: 'Special Form',
    itemConstant: 'ITEM_BLACK_MIRROR',
    method: 'Find the Black Mirror in Kitakami Mountain 4F, then follow the Murkrow in Lost Woods.',
    guideSlug: 'legendaries',
    guideSection: 'bloodmoon-ursaluna',
  },
  'greninja-ash': {
    baseSlug: 'greninja-bond',
    baseLabel: 'Greninja (Battle Bond)',
    badge: 'Form Shift',
    method: 'Transforms in battle from Battle Bond Greninja after KOing an opponent. Battle Bond Greninja is rewarded at 30 trophies on Route 40.',
    guideSlug: 'achievement-rewards',
  },
  'greninja-bond': {
    baseSlug: 'greninja',
    baseLabel: 'Greninja',
    badge: 'Special Form',
    method: 'Rewarded directly for reaching 30 trophies at the Route 40 house.',
    guideSlug: 'achievement-rewards',
  },
  'floette-eternal': {
    baseSlug: 'floette-red',
    baseLabel: 'Floette',
    badge: 'Special Form',
    method: 'Rewarded directly for reaching 60 trophies at the Route 40 house.',
    guideSlug: 'achievement-rewards',
  },
  'magearna-original': {
    baseSlug: 'magearna',
    baseLabel: 'Magearna',
    badge: 'Special Form',
    method: 'Rewarded directly for reaching 100 trophies at the Route 40 house.',
    guideSlug: 'achievement-rewards',
  },
  'eevee-starter': {
    baseSlug: 'eevee',
    baseLabel: 'Eevee',
    badge: 'Gift Form',
    method: "Partner Eevee choice from Bill in Goldenrod City after speaking to him in the Ecruteak Pokémon Center.",
    guideSlug: 'giftmons',
    guideSection: 'goldenrod',
  },
  'pikachu-starter': {
    baseSlug: 'pikachu',
    baseLabel: 'Pikachu',
    badge: 'Gift Form',
    method: "Partner Pikachu choice from Bill in Goldenrod City after speaking to him in the Ecruteak Pokémon Center.",
    guideSlug: 'giftmons',
    guideSection: 'goldenrod',
  },

  /* ---------------- Rotom Appliances ---------------- */
  'rotom-heat': {
    baseSlug: 'rotom',
    baseLabel: 'Rotom',
    badge: 'Form Shift',
    method: 'Appliance form of Rotom (Oven). Obtain base Rotom via the Route 39–49 Gatehouse trade for Zorua.',
    guideSlug: 'giftmons',
    guideSection: 'rotom',
  },
  'rotom-wash': {
    baseSlug: 'rotom',
    baseLabel: 'Rotom',
    badge: 'Form Shift',
    method: 'Appliance form of Rotom (Washing Machine). Obtain base Rotom via the Route 39–49 Gatehouse trade for Zorua.',
    guideSlug: 'giftmons',
    guideSection: 'rotom',
  },
  'rotom-frost': {
    baseSlug: 'rotom',
    baseLabel: 'Rotom',
    badge: 'Form Shift',
    method: 'Appliance form of Rotom (Refrigerator). Obtain base Rotom via the Route 39–49 Gatehouse trade for Zorua.',
    guideSlug: 'giftmons',
    guideSection: 'rotom',
  },
  'rotom-fan': {
    baseSlug: 'rotom',
    baseLabel: 'Rotom',
    badge: 'Form Shift',
    method: 'Appliance form of Rotom (Fan). Obtain base Rotom via the Route 39–49 Gatehouse trade for Zorua.',
    guideSlug: 'giftmons',
    guideSection: 'rotom',
  },
  'rotom-mow': {
    baseSlug: 'rotom',
    baseLabel: 'Rotom',
    badge: 'Form Shift',
    method: 'Appliance form of Rotom (Lawn Mower). Obtain base Rotom via the Route 39–49 Gatehouse trade for Zorua.',
    guideSlug: 'giftmons',
    guideSection: 'rotom',
  },

  /* ---------------- Common In-Battle Shifts ---------------- */
  'darmanitan-zen': {
    baseSlug: 'darmanitan-standard',
    baseLabel: 'Darmanitan',
    badge: 'Battle Form',
    method: 'Shifts in battle below 50% HP when Darmanitan has the Zen Mode ability.',
  },
  'darmanitan-galar-zen': {
    baseSlug: 'darmanitan-galar-standard',
    baseLabel: 'Galarian Darmanitan',
    badge: 'Battle Form',
    method: 'Shifts in battle below 50% HP when Galarian Darmanitan has the Zen Mode ability.',
  },
  'aegislash-blade': {
    baseSlug: 'aegislash-shield',
    baseLabel: 'Aegislash',
    badge: 'Battle Form',
    method: 'Shifts from Shield Forme via Stance Change when using an attacking move.',
  },
  'meloetta-pirouette': {
    baseSlug: 'meloetta-aria',
    baseLabel: 'Meloetta',
    badge: 'Battle Form',
    moveName: 'Relic Song',
    method: 'Shifts in battle when Meloetta uses Relic Song.',
  },
  'palafin-hero': {
    baseSlug: 'palafin-zero',
    baseLabel: 'Palafin',
    badge: 'Battle Form',
    method: 'Shifts from Zero Form via Zero to Hero after switching out and back in.',
  },
  'zygarde-complete': {
    baseSlug: 'zygarde-50-power-construct',
    baseLabel: 'Zygarde',
    badge: 'Battle Form',
    method: 'Shifts in battle below 50% HP when Zygarde has Power Construct.',
  },
  'necrozma-ultra': {
    baseSlug: 'necrozma',
    baseLabel: 'Necrozma',
    badge: 'Battle Form',
    method: 'Ultra Bursts from Dusk Mane or Dawn Wings Necrozma holding Ultranecrozium Z.',
  },
  'keldeo-resolute': {
    baseSlug: 'keldeo-ordinary',
    baseLabel: 'Keldeo',
    badge: 'Form Shift',
    moveName: 'Secret Sword',
    method: 'Shifts into Resolute Form when Keldeo knows Secret Sword.',
  },
  'terapagos-terastal': {
    baseSlug: 'terapagos-normal',
    baseLabel: 'Terapagos',
    badge: 'Battle Form',
    method: 'Shifts automatically upon entering battle via Tera Shift.',
  },
  'terapagos-stellar': {
    baseSlug: 'terapagos-normal',
    baseLabel: 'Terapagos',
    badge: 'Battle Form',
    method: 'Shifts in battle when Terapagos Terastallizes.',
  },
};

/**
 * Parse Mega Evolution mappings directly from `guides.json` (`megaevolutions`).
 * Returns a map keyed by Mega form slug -> FormObtainInfo.
 */
export function parseMegaGuideForms(markdown: string): Map<string, FormObtainInfo> {
  const map = new Map<string, FormObtainInfo>();
  let currentItemName: string | null = null;
  let currentItemSlug: string | null = null;

  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^##\s+\[([^\]]+)\]\([^)]*items\/([^/]+)\/?\)/);
    if (headingMatch?.[1]) {
      currentItemName = headingMatch[1].trim();
      currentItemSlug = headingMatch[2]?.trim() ?? null;
      continue;
    }
    if (line.startsWith('## ')) {
      currentItemName = null;
      currentItemSlug = null;
      continue;
    }
    if (!currentItemName) continue;
    const bulletMatch = line.match(
      /^-\s+\[([^\]]+)\]\([^)]*pokedex\/([^/]+)\/?\)\s*->\s*\[([^\]]+)\]\([^)]*pokedex\/([^/]+)\/?\)/
    );
    if (bulletMatch?.[1] && bulletMatch[2] && bulletMatch[4]) {
      const baseLabel = bulletMatch[1].trim();
      const baseSlug = bulletMatch[2].trim();
      const megaSlug = bulletMatch[4].trim();
      map.set(megaSlug, {
        baseSlug,
        baseLabel,
        badge: 'Mega Evolution',
        itemName: currentItemName,
        itemConstant: currentItemSlug
          ? `ITEM_${currentItemSlug.toUpperCase().replace(/-/g, '_')}`
          : undefined,
        method: `Have ${baseLabel} hold ${currentItemName} to Mega Evolve in battle (requires the Mega Ring).`,
        guideSlug: 'megaevolutions',
      });
    }
  }
  return map;
}
