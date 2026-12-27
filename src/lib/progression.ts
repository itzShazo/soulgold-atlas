/**
 * Canonical Soul Gold / Johto playthrough encounter order for the Nuzlocke
 * Encounter Log. Covers all 132 wild `encounters.json` maps PLUS key
 * non-wild starter/gift/trade slots so no encounter area is ever missed.
 */

export interface EncounterLogSlot {
  key: string;
  label: string;
  regionId: string;
  kind: 'starter' | 'wild' | 'gift' | 'trade';
  /** If wild, references `locationMap.encounters[key]`. */
  mapKey?: string;
  guideSlug?: 'giftmons' | 'legendaries' | 'achievement-rewards';
  guideSection?: string;
}

export const STARTER_ENCOUNTER_KEY = 'SPECIAL_STARTER_NEW_BARK';

export const NUZLOCKE_ENCOUNTER_LOG_ORDER: ReadonlyArray<EncounterLogSlot> = [
  // Opening
  { key: STARTER_ENCOUNTER_KEY, label: 'New Bark Town (Starter)', regionId: 'MAPSEC_NEW_BARK_TOWN', kind: 'starter' },
  { key: 'MAP_NEW_BARK_TOWN', label: 'New Bark Town (Surf/Fish)', regionId: 'MAPSEC_NEW_BARK_TOWN', kind: 'wild', mapKey: 'MAP_NEW_BARK_TOWN' },
  { key: 'MAP_ROUTE29', label: 'Route 29', regionId: 'MAPSEC_ROUTE_29', kind: 'wild', mapKey: 'MAP_ROUTE29' },
  { key: 'MAP_CHERRYGROVE_CITY', label: 'Cherrygrove City (Surf/Fish)', regionId: 'MAPSEC_CHERRYGROVE_CITY', kind: 'wild', mapKey: 'MAP_CHERRYGROVE_CITY' },
  { key: 'SPECIAL_CHERRYGROVE_GIFT', label: 'Cherrygrove City (Choice Gift)', regionId: 'MAPSEC_CHERRYGROVE_CITY', kind: 'gift', guideSlug: 'giftmons', guideSection: 'cherrygrove-city' },
  { key: 'MAP_ROUTE30', label: 'Route 30', regionId: 'MAPSEC_ROUTE_30', kind: 'wild', mapKey: 'MAP_ROUTE30' },
  { key: 'MAP_ROUTE31', label: 'Route 31', regionId: 'MAPSEC_ROUTE_31', kind: 'wild', mapKey: 'MAP_ROUTE31' },
  { key: 'MAP_DARK_CAVE_SOUTH_SIDE', label: 'Dark Cave South Side', regionId: 'MAPSEC_DARK_CAVE', kind: 'wild', mapKey: 'MAP_DARK_CAVE_SOUTH_SIDE' },
  { key: 'MAP_VIOLET_CITY', label: 'Violet City (Surf/Fish)', regionId: 'MAPSEC_VIOLET_CITY', kind: 'wild', mapKey: 'MAP_VIOLET_CITY' },
  { key: 'SPECIAL_VIOLET_TRADE', label: 'Violet City (Pawmi Trade)', regionId: 'MAPSEC_VIOLET_CITY', kind: 'trade', guideSlug: 'giftmons', guideSection: 'pawmi' },
  { key: 'MAP_SPROUT_TOWER_2F', label: 'Sprout Tower 2F', regionId: 'MAPSEC_VIOLET_CITY', kind: 'wild', mapKey: 'MAP_SPROUT_TOWER_2F' },
  { key: 'MAP_SPROUT_TOWER_3F', label: 'Sprout Tower 3F', regionId: 'MAPSEC_VIOLET_CITY', kind: 'wild', mapKey: 'MAP_SPROUT_TOWER_3F' },

  // Badge 1 → Badge 2
  { key: 'MAP_RUINS_OF_ALPH_OUTSIDE', label: 'Ruins of Alph Outside', regionId: 'MAPSEC_RUINS_OF_ALPH', kind: 'wild', mapKey: 'MAP_RUINS_OF_ALPH_OUTSIDE' },
  { key: 'MAP_RUINS_OF_ALPH_B1F', label: 'Ruins of Alph B1F', regionId: 'MAPSEC_RUINS_OF_ALPH', kind: 'wild', mapKey: 'MAP_RUINS_OF_ALPH_B1F' },
  { key: 'SPECIAL_RUINS_FOSSIL', label: 'Ruins of Alph (Fossil Gift)', regionId: 'MAPSEC_RUINS_OF_ALPH', kind: 'gift', guideSlug: 'giftmons', guideSection: 'ruins-of-alph' },
  { key: 'MAP_ROUTE32', label: 'Route 32', regionId: 'MAPSEC_ROUTE_32', kind: 'wild', mapKey: 'MAP_ROUTE32' },
  { key: 'MAP_UNION_CAVE_1F', label: 'Union Cave 1F', regionId: 'MAPSEC_UNION_CAVE', kind: 'wild', mapKey: 'MAP_UNION_CAVE_1F' },
  { key: 'MAP_UNION_CAVE_B1F', label: 'Union Cave B1F', regionId: 'MAPSEC_UNION_CAVE', kind: 'wild', mapKey: 'MAP_UNION_CAVE_B1F' },
  { key: 'MAP_UNION_CAVE_B2F', label: 'Union Cave B2F', regionId: 'MAPSEC_UNION_CAVE', kind: 'wild', mapKey: 'MAP_UNION_CAVE_B2F' },
  { key: 'MAP_ROUTE33', label: 'Route 33', regionId: 'MAPSEC_ROUTE_33', kind: 'wild', mapKey: 'MAP_ROUTE33' },
  { key: 'MAP_SLOWPOKE_WELL_B1F', label: 'Slowpoke Well B1F', regionId: 'MAPSEC_SLOWPOKE_WELL', kind: 'wild', mapKey: 'MAP_SLOWPOKE_WELL_B1F' },
  { key: 'MAP_SLOWPOKE_WELL_B2F', label: 'Slowpoke Well B2F', regionId: 'MAPSEC_SLOWPOKE_WELL', kind: 'wild', mapKey: 'MAP_SLOWPOKE_WELL_B2F' },
  { key: 'SPECIAL_AZALEA_TRADE', label: 'Azalea Town (G-Slowpoke Trade)', regionId: 'MAPSEC_AZALEA_TOWN', kind: 'trade', guideSlug: 'giftmons', guideSection: 'galarian-slowpoke' },

  // Badge 2 → Badge 3
  { key: 'MAP_ILEX_FOREST', label: 'Ilex Forest', regionId: 'MAPSEC_ILEX_FOREST', kind: 'wild', mapKey: 'MAP_ILEX_FOREST' },
  { key: 'MAP_ROUTE34', label: 'Route 34', regionId: 'MAPSEC_ROUTE_34', kind: 'wild', mapKey: 'MAP_ROUTE34' },
  { key: 'MAP_FOGGY_SHORE', label: 'Route 34 (Foggy Shore)', regionId: 'MAPSEC_ROUTE_34', kind: 'wild', mapKey: 'MAP_FOGGY_SHORE' },
  { key: 'SPECIAL_ODD_EGG', label: 'Odd Egg (Rival Gift)', regionId: 'MAPSEC_GOLDENROD_CITY', kind: 'gift', guideSlug: 'giftmons', guideSection: 'odd-egg-from-rival' },
  { key: 'SPECIAL_GOLDENROD_BILL', label: 'Goldenrod City (Bill Gift)', regionId: 'MAPSEC_GOLDENROD_CITY', kind: 'gift', guideSlug: 'giftmons', guideSection: 'goldenrod' },
  { key: 'SPECIAL_GOLDENROD_TRADE', label: 'Goldenrod Dept. Store (Honedge Trade)', regionId: 'MAPSEC_GOLDENROD_CITY', kind: 'trade', guideSlug: 'giftmons', guideSection: 'honedge' },
  { key: 'SPECIAL_GOLDENROD_GACHAPON', label: 'Goldenrod Casino (Starter Gachapon)', regionId: 'MAPSEC_GOLDENROD_CITY', kind: 'gift', guideSlug: 'giftmons', guideSection: 'goldenrod-casino' },

  // Badge 3 → Badge 4
  { key: 'MAP_ROUTE35', label: 'Route 35', regionId: 'MAPSEC_ROUTE_35', kind: 'wild', mapKey: 'MAP_ROUTE35' },
  { key: 'MAP_NATIONAL_PARK_NORMAL', label: 'National Park (Normal)', regionId: 'MAPSEC_NATIONAL_PARK', kind: 'wild', mapKey: 'MAP_NATIONAL_PARK_NORMAL' },
  { key: 'MAP_NATIONAL_PARK_BUG_CONTEST', label: 'National Park (Bug Contest)', regionId: 'MAPSEC_NATIONAL_PARK', kind: 'wild', mapKey: 'MAP_NATIONAL_PARK_BUG_CONTEST' },
  { key: 'MAP_ROUTE36', label: 'Route 36', regionId: 'MAPSEC_ROUTE_36', kind: 'wild', mapKey: 'MAP_ROUTE36' },
  { key: 'MAP_ROUTE37', label: 'Route 37', regionId: 'MAPSEC_ROUTE_37', kind: 'wild', mapKey: 'MAP_ROUTE37' },
  { key: 'MAP_ECRUTEAK_CITY', label: 'Ecruteak City (Surf/Fish)', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_ECRUTEAK_CITY' },
  { key: 'MAP_BURNED_TOWER_1F', label: 'Burned Tower 1F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_BURNED_TOWER_1F' },
  { key: 'MAP_BURNED_TOWER_B1F', label: 'Burned Tower B1F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_BURNED_TOWER_B1F' },

  // Badge 4 → Badges 5–6
  { key: 'MAP_ROUTE38', label: 'Route 38', regionId: 'MAPSEC_ROUTE_38', kind: 'wild', mapKey: 'MAP_ROUTE38' },
  { key: 'MAP_ROUTE39', label: 'Route 39', regionId: 'MAPSEC_ROUTE_39', kind: 'wild', mapKey: 'MAP_ROUTE39' },
  { key: 'SPECIAL_ROUTE39_TRADE', label: 'Route 39 Gatehouse (Rotom Trade)', regionId: 'MAPSEC_ROUTE_39', kind: 'trade', guideSlug: 'giftmons', guideSection: 'rotom' },
  { key: 'MAP_OLIVINE_CITY', label: 'Olivine City (Surf/Fish)', regionId: 'MAPSEC_OLIVINE_CITY', kind: 'wild', mapKey: 'MAP_OLIVINE_CITY' },
  { key: 'MAP_OLIVINE_CITY_PORT_OUTSIDE', label: 'Olivine City Port Outside', regionId: 'MAPSEC_OLIVINE_CITY', kind: 'wild', mapKey: 'MAP_OLIVINE_CITY_PORT_OUTSIDE' },
  { key: 'SPECIAL_OLIVINE_TRADE', label: 'Olivine City (H-Voltorb Trade)', regionId: 'MAPSEC_OLIVINE_CITY', kind: 'trade', guideSlug: 'giftmons', guideSection: 'hisui-voltorb' },
  { key: 'MAP_BATTLE_FACTORY_GROUNDS', label: 'Battle Factory Grounds', regionId: 'MAPSEC_BATTLE_FACTORY', kind: 'wild', mapKey: 'MAP_BATTLE_FACTORY_GROUNDS' },
  { key: 'MAP_ROUTE40', label: 'Route 40', regionId: 'MAPSEC_ROUTE_40', kind: 'wild', mapKey: 'MAP_ROUTE40' },
  { key: 'SPECIAL_ROUTE40_TROPHY', label: 'Route 40 (Trophy Milestones)', regionId: 'MAPSEC_ROUTE_40', kind: 'gift', guideSlug: 'achievement-rewards' },
  { key: 'MAP_ROUTE41', label: 'Route 41', regionId: 'MAPSEC_ROUTE_41', kind: 'wild', mapKey: 'MAP_ROUTE41' },
  { key: 'MAP_WHIRL_ISLANDS_1F', label: 'Whirl Islands 1F', regionId: 'MAPSEC_WHIRL_ISLANDS', kind: 'wild', mapKey: 'MAP_WHIRL_ISLANDS_1F' },
  { key: 'MAP_WHIRL_ISLANDS_B1F', label: 'Whirl Islands B1F', regionId: 'MAPSEC_WHIRL_ISLANDS', kind: 'wild', mapKey: 'MAP_WHIRL_ISLANDS_B1F' },
  { key: 'MAP_WHIRL_ISLANDS_B2F', label: 'Whirl Islands B2F', regionId: 'MAPSEC_WHIRL_ISLANDS', kind: 'wild', mapKey: 'MAP_WHIRL_ISLANDS_B2F' },
  { key: 'MAP_WHIRL_ISLANDS_DESCENT', label: 'Whirl Islands Descent', regionId: 'MAPSEC_WHIRL_ISLANDS', kind: 'wild', mapKey: 'MAP_WHIRL_ISLANDS_DESCENT' },
  { key: 'MAP_CIANWOOD_CITY', label: 'Cianwood City (Surf/Fish)', regionId: 'MAPSEC_CIANWOOD_CITY', kind: 'wild', mapKey: 'MAP_CIANWOOD_CITY' },
  { key: 'SPECIAL_CIANWOOD_GIMMIGHOUL', label: 'Cianwood City (Gimmighoul Gift)', regionId: 'MAPSEC_CIANWOOD_CITY', kind: 'gift', guideSlug: 'giftmons', guideSection: 'cianwood' },

  // Badge 7 (Mahogany / Lake of Rage / Mt. Mortar / Rocket Hideout)
  { key: 'MAP_ROUTE42', label: 'Route 42', regionId: 'MAPSEC_ROUTE_42', kind: 'wild', mapKey: 'MAP_ROUTE42' },
  { key: 'MAP_MT_MORTAR_1F_SOUTH', label: 'Mt. Mortar 1F South', regionId: 'MAPSEC_MT_MORTAR', kind: 'wild', mapKey: 'MAP_MT_MORTAR_1F_SOUTH' },
  { key: 'MAP_MT_MORTAR_1F_NORTH', label: 'Mt. Mortar 1F North', regionId: 'MAPSEC_MT_MORTAR', kind: 'wild', mapKey: 'MAP_MT_MORTAR_1F_NORTH' },
  { key: 'MAP_MT_MORTAR_B1F', label: 'Mt. Mortar B1F', regionId: 'MAPSEC_MT_MORTAR', kind: 'wild', mapKey: 'MAP_MT_MORTAR_B1F' },
  { key: 'MAP_MT_MORTAR_2F', label: 'Mt. Mortar 2F', regionId: 'MAPSEC_MT_MORTAR', kind: 'wild', mapKey: 'MAP_MT_MORTAR_2F' },
  { key: 'MAP_MT_MORTAR_DEPTHS_1', label: 'Mt. Mortar Depths 1', regionId: 'MAPSEC_MT_MORTAR', kind: 'wild', mapKey: 'MAP_MT_MORTAR_DEPTHS_1' },
  { key: 'SPECIAL_MT_MORTAR_TYROGUE', label: 'Mt. Mortar (Tyrogue Gift)', regionId: 'MAPSEC_MT_MORTAR', kind: 'gift', guideSlug: 'giftmons', guideSection: 'mt-mortar' },
  { key: 'MAP_ROUTE43', label: 'Route 43', regionId: 'MAPSEC_ROUTE_43', kind: 'wild', mapKey: 'MAP_ROUTE43' },
  { key: 'MAP_LAKE_OF_RAGE', label: 'Lake of Rage', regionId: 'MAPSEC_LAKE_OF_RAGE', kind: 'wild', mapKey: 'MAP_LAKE_OF_RAGE' },
  { key: 'MAP_ROCKET_HIDEOUT_B1F', label: 'Rocket Hideout B1F', regionId: 'MAPSEC_MAHOGANY_TOWN', kind: 'wild', mapKey: 'MAP_ROCKET_HIDEOUT_B1F' },

  // Badge 8 (Tin Tower / Route 44 / Ice Path / Blackthorn / Dragon's Den)
  { key: 'MAP_TIN_TOWER_3F', label: 'Tin Tower 3F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_3F' },
  { key: 'MAP_TIN_TOWER_4F', label: 'Tin Tower 4F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_4F' },
  { key: 'MAP_TIN_TOWER_5F', label: 'Tin Tower 5F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_5F' },
  { key: 'MAP_TIN_TOWER_6F', label: 'Tin Tower 6F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_6F' },
  { key: 'MAP_TIN_TOWER_7F', label: 'Tin Tower 7F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_7F' },
  { key: 'MAP_TIN_TOWER_8F', label: 'Tin Tower 8F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_8F' },
  { key: 'MAP_TIN_TOWER_9F', label: 'Tin Tower 9F', regionId: 'MAPSEC_ECRUTEAK_CITY', kind: 'wild', mapKey: 'MAP_TIN_TOWER_9F' },
  { key: 'MAP_ROUTE44', label: 'Route 44', regionId: 'MAPSEC_ROUTE_44', kind: 'wild', mapKey: 'MAP_ROUTE44' },
  { key: 'MAP_ICE_PATH_1F', label: 'Ice Path 1F', regionId: 'MAPSEC_ICE_PATH', kind: 'wild', mapKey: 'MAP_ICE_PATH_1F' },
  { key: 'MAP_ICE_PATH_B1F', label: 'Ice Path B1F', regionId: 'MAPSEC_ICE_PATH', kind: 'wild', mapKey: 'MAP_ICE_PATH_B1F' },
  { key: 'MAP_ICE_PATH_B2F', label: 'Ice Path B2F', regionId: 'MAPSEC_ICE_PATH', kind: 'wild', mapKey: 'MAP_ICE_PATH_B2F' },
  { key: 'MAP_ICE_PATH_B3F', label: 'Ice Path B3F', regionId: 'MAPSEC_ICE_PATH', kind: 'wild', mapKey: 'MAP_ICE_PATH_B3F' },
  { key: 'MAP_ICE_PATH_B4F', label: 'Ice Path B4F', regionId: 'MAPSEC_ICE_PATH', kind: 'wild', mapKey: 'MAP_ICE_PATH_B4F' },
  { key: 'MAP_ICE_PATH_DEPTHS', label: 'Ice Path Depths', regionId: 'MAPSEC_ICE_PATH', kind: 'wild', mapKey: 'MAP_ICE_PATH_DEPTHS' },
  { key: 'MAP_BLACKTHORN_CITY', label: 'Blackthorn City (Surf/Fish)', regionId: 'MAPSEC_BLACKTHORN_CITY', kind: 'wild', mapKey: 'MAP_BLACKTHORN_CITY' },
  { key: 'SPECIAL_BLACKTHORN_TRADE', label: 'Blackthorn City (Gabite Trade)', regionId: 'MAPSEC_BLACKTHORN_CITY', kind: 'trade', guideSlug: 'giftmons', guideSection: 'gabite' },
  { key: 'MAP_DRAGONS_DEN_CAVERN', label: "Dragon's Den Cavern", regionId: 'MAPSEC_BLACKTHORN_CITY', kind: 'wild', mapKey: 'MAP_DRAGONS_DEN_CAVERN' },
  { key: 'SPECIAL_BLACKTHORN_DRATINI', label: "Dragon's Den Shrine (Dratini Gift)", regionId: 'MAPSEC_BLACKTHORN_CITY', kind: 'gift', guideSlug: 'giftmons', guideSection: 'blackthorn-city' },
  { key: 'MAP_DARK_CAVE_NORTH_SIDE', label: 'Dark Cave North Side', regionId: 'MAPSEC_DARK_CAVE', kind: 'wild', mapKey: 'MAP_DARK_CAVE_NORTH_SIDE' },
  { key: 'MAP_ROUTE45', label: 'Route 45', regionId: 'MAPSEC_ROUTE_45', kind: 'wild', mapKey: 'MAP_ROUTE45' },
  { key: 'MAP_ROUTE46', label: 'Route 46', regionId: 'MAPSEC_ROUTE_46', kind: 'wild', mapKey: 'MAP_ROUTE46' },

  // Safari Zone & Cliff Edge / Route 47–48
  { key: 'MAP_CLIFF_EDGE_GATE', label: 'Cliff Edge Gate', regionId: 'MAPSEC_ROUTE_47', kind: 'wild', mapKey: 'MAP_CLIFF_EDGE_GATE' },
  { key: 'MAP_CLIFF_EDGE_CAVE', label: 'Cliff Edge Cave', regionId: 'MAPSEC_ROUTE_47', kind: 'wild', mapKey: 'MAP_CLIFF_EDGE_CAVE' },
  { key: 'MAP_ROUTE47', label: 'Route 47', regionId: 'MAPSEC_ROUTE_47', kind: 'wild', mapKey: 'MAP_ROUTE47' },
  { key: 'MAP_ROUTE48', label: 'Route 48', regionId: 'MAPSEC_ROUTE_48', kind: 'wild', mapKey: 'MAP_ROUTE48' },
  { key: 'MAP_SAFARI_ZONE_TOP_MID', label: 'Safari Zone Top Mid', regionId: 'MAPSEC_SAFARI_ZONE', kind: 'wild', mapKey: 'MAP_SAFARI_ZONE_TOP_MID' },
  { key: 'MAP_SAFARI_ZONE_LOW_MID', label: 'Safari Zone Low Mid', regionId: 'MAPSEC_SAFARI_ZONE', kind: 'wild', mapKey: 'MAP_SAFARI_ZONE_LOW_MID' },
  { key: 'MAP_SAFARI_ZONE_LOW_LEFT', label: 'Safari Zone Low Left', regionId: 'MAPSEC_SAFARI_ZONE', kind: 'wild', mapKey: 'MAP_SAFARI_ZONE_LOW_LEFT' },
  { key: 'MAP_SAFARI_ZONE_TOP_LEFT', label: 'Safari Zone Top Left', regionId: 'MAPSEC_SAFARI_ZONE', kind: 'wild', mapKey: 'MAP_SAFARI_ZONE_TOP_LEFT' },
  { key: 'MAP_SAFARI_ZONE_LOW_RIGHT', label: 'Safari Zone Low Right', regionId: 'MAPSEC_SAFARI_ZONE', kind: 'wild', mapKey: 'MAP_SAFARI_ZONE_LOW_RIGHT' },
  { key: 'MAP_SAFARI_ZONE_TOP_RIGHT', label: 'Safari Zone Top Right', regionId: 'MAPSEC_SAFARI_ZONE', kind: 'wild', mapKey: 'MAP_SAFARI_ZONE_TOP_RIGHT' },

  // League Road
  { key: 'MAP_TOHJO_FALLS_CAVERN', label: 'Tohjo Falls Cavern', regionId: 'MAPSEC_TOHJO_FALLS', kind: 'wild', mapKey: 'MAP_TOHJO_FALLS_CAVERN' },
  { key: 'MAP_TOHJO_PASS', label: 'Tohjo Pass', regionId: 'MAPSEC_TOHJO_PASS', kind: 'wild', mapKey: 'MAP_TOHJO_PASS' },
  { key: 'MAP_ROUTE27', label: 'Route 27', regionId: 'MAPSEC_ROUTE_27', kind: 'wild', mapKey: 'MAP_ROUTE27' },
  { key: 'MAP_ROUTE26', label: 'Route 26', regionId: 'MAPSEC_ROUTE_26', kind: 'wild', mapKey: 'MAP_ROUTE26' },
  { key: 'MAP_VICTORY_ROAD_KANTO_1F', label: 'Victory Road 1F', regionId: 'MAPSEC_VICTORY_ROAD', kind: 'wild', mapKey: 'MAP_VICTORY_ROAD_KANTO_1F' },
  { key: 'MAP_VICTORY_ROAD_KANTO_B1F', label: 'Victory Road B1F', regionId: 'MAPSEC_VICTORY_ROAD', kind: 'wild', mapKey: 'MAP_VICTORY_ROAD_KANTO_B1F' },
  { key: 'MAP_VICTORY_ROAD_KANTO_B2F', label: 'Victory Road B2F', regionId: 'MAPSEC_VICTORY_ROAD', kind: 'wild', mapKey: 'MAP_VICTORY_ROAD_KANTO_B2F' },

  // Postgame: South Johto Sea / Islands
  { key: 'MAP_SOUTHERN_PASSAGE', label: 'Southern Passage', regionId: 'MAPSEC_SOUTH_SEA', kind: 'wild', mapKey: 'MAP_SOUTHERN_PASSAGE' },
  { key: 'MAP_SOUTH_PASSAGE_SIDE', label: 'Southern Sidepath', regionId: 'OFFMAP_SOUTHERN_SIDEPATH', kind: 'wild', mapKey: 'MAP_SOUTH_PASSAGE_SIDE' },
  { key: 'MAP_SOUTH_PASSAGE_END', label: 'Abandoned Lab', regionId: 'OFFMAP_ABANDONED_LAB', kind: 'wild', mapKey: 'MAP_SOUTH_PASSAGE_END' },
  { key: 'MAP_ROUTE33SOUTH', label: 'South Johto Sea (East)', regionId: 'OFFMAP_SOUTH_JOHTO_SEA', kind: 'wild', mapKey: 'MAP_ROUTE33SOUTH' },
  { key: 'MAP_ROUTE33SOUTH_2', label: 'South Johto Sea (West)', regionId: 'OFFMAP_SOUTH_JOHTO_SEA', kind: 'wild', mapKey: 'MAP_ROUTE33SOUTH_2' },
  { key: 'MAP_ROUTE33SOUTH_UNDERWATER', label: 'South Johto Sea (Underwater)', regionId: 'OFFMAP_SOUTH_JOHTO_SEA', kind: 'wild', mapKey: 'MAP_ROUTE33SOUTH_UNDERWATER' },
  { key: 'MAP_FOGGY_SHORE2', label: 'South Shore', regionId: 'OFFMAP_SOUTH_SHORE', kind: 'wild', mapKey: 'MAP_FOGGY_SHORE2' },
  { key: 'MAP_FOGGY_FOREST', label: 'Lost Woods', regionId: 'OFFMAP_LOST_WOODS', kind: 'wild', mapKey: 'MAP_FOGGY_FOREST' },
  { key: 'MAP_METEOR_CAVE1', label: 'Meteor Island (Floor 1)', regionId: 'OFFMAP_METEOR_ISLAND', kind: 'wild', mapKey: 'MAP_METEOR_CAVE1' },
  { key: 'MAP_METEOR_CAVE2', label: 'Meteor Island (Floor 2)', regionId: 'OFFMAP_METEOR_ISLAND', kind: 'wild', mapKey: 'MAP_METEOR_CAVE2' },
  { key: 'MAP_FARAWAY_ISLAND_JUNGLE', label: 'Faraway Island Jungle', regionId: 'OFFMAP_FARAWAY_ISLAND', kind: 'wild', mapKey: 'MAP_FARAWAY_ISLAND_JUNGLE' },

  // Postgame: Railway Cave / Vajra / Rinto / Route 49–50 / Snowtop
  { key: 'MAP_RAILWAY_CAVE', label: 'Railway Cave', regionId: 'MAPSEC_RAILWAY_CAVE', kind: 'wild', mapKey: 'MAP_RAILWAY_CAVE' },
  { key: 'MAP_RAILWAY_CAVE_2F', label: 'Railway Cave 2F', regionId: 'MAPSEC_RAILWAY_CAVE', kind: 'wild', mapKey: 'MAP_RAILWAY_CAVE_2F' },
  { key: 'MAP_RAILWAY_CAVE_3F', label: 'Railway Cave 3F', regionId: 'MAPSEC_RAILWAY_CAVE', kind: 'wild', mapKey: 'MAP_RAILWAY_CAVE_3F' },
  { key: 'MAP_VAJRA_DESERT', label: 'Vajra Desert West', regionId: 'MAPSEC_VAJRA_DESERT_WEST', kind: 'wild', mapKey: 'MAP_VAJRA_DESERT' },
  { key: 'MAP_RINTO_VILLAGE', label: 'Rinto Village', regionId: 'MAPSEC_RINTO_VILLAGE', kind: 'wild', mapKey: 'MAP_RINTO_VILLAGE' },
  { key: 'SPECIAL_RINTO_TRADE', label: 'Rinto Village (Meltan Trade)', regionId: 'MAPSEC_RINTO_VILLAGE', kind: 'trade', guideSlug: 'giftmons', guideSection: 'meltan' },
  { key: 'MAP_VAJRA_DESERT_EAST', label: 'Vajra Desert East', regionId: 'MAPSEC_VAJRA_DESERT_EAST', kind: 'wild', mapKey: 'MAP_VAJRA_DESERT_EAST' },
  { key: 'MAP_VAJRA_DESERT_EAST_CAVE', label: 'Vajra Desert East Cave', regionId: 'MAPSEC_VAJRA_DESERT_EAST', kind: 'wild', mapKey: 'MAP_VAJRA_DESERT_EAST_CAVE' },
  { key: 'MAP_VAJRA_PYRAMID_FLOOR1', label: 'Vajra Pyramid Floor 1', regionId: 'MAPSEC_VAJRA_PYRAMID', kind: 'wild', mapKey: 'MAP_VAJRA_PYRAMID_FLOOR1' },
  { key: 'MAP_VAJRA_PYRAMID_FLOOR2', label: 'Vajra Pyramid Floor 2', regionId: 'MAPSEC_VAJRA_PYRAMID', kind: 'wild', mapKey: 'MAP_VAJRA_PYRAMID_FLOOR2' },
  { key: 'MAP_VAJRA_PYRAMID_FLOOR3', label: 'Vajra Pyramid Floor 3', regionId: 'MAPSEC_VAJRA_PYRAMID', kind: 'wild', mapKey: 'MAP_VAJRA_PYRAMID_FLOOR3' },
  { key: 'MAP_VAJRA_PYRAMID_FLOOR4', label: 'Vajra Pyramid Floor 4', regionId: 'MAPSEC_VAJRA_PYRAMID', kind: 'wild', mapKey: 'MAP_VAJRA_PYRAMID_FLOOR4' },
  { key: 'MAP_ROUTE49', label: 'Route 49', regionId: 'MAPSEC_ROUTE_49', kind: 'wild', mapKey: 'MAP_ROUTE49' },
  { key: 'MAP_ROUTE50', label: 'Route 50', regionId: 'MAPSEC_ROUTE50', kind: 'wild', mapKey: 'MAP_ROUTE50' },
  { key: 'MAP_ROUTE50UNDERWATER', label: 'Route 50 Underwater', regionId: 'MAPSEC_ROUTE50', kind: 'wild', mapKey: 'MAP_ROUTE50UNDERWATER' },
  { key: 'MAP_ROUTE50UNDERWATER_CAVE1', label: 'Route 50 Underwater Cave 1', regionId: 'MAPSEC_ROUTE50', kind: 'wild', mapKey: 'MAP_ROUTE50UNDERWATER_CAVE1' },
  { key: 'MAP_SNOWTOP_MOUNTAIN_OUTSIDE', label: 'Snowtop Mountain Outside', regionId: 'MAPSEC_SNOWTOP_MOUNTAIN', kind: 'wild', mapKey: 'MAP_SNOWTOP_MOUNTAIN_OUTSIDE' },
  { key: 'MAP_SNOWTOP_MOUNTAIN', label: 'Snowtop Mountain', regionId: 'MAPSEC_SNOWTOP_MOUNTAIN', kind: 'wild', mapKey: 'MAP_SNOWTOP_MOUNTAIN' },
  { key: 'MAP_SNOWTOP_MOUNTAIN_B1F', label: 'Snowtop Mountain B1F', regionId: 'MAPSEC_SNOWTOP_MOUNTAIN', kind: 'wild', mapKey: 'MAP_SNOWTOP_MOUNTAIN_B1F' },

  // Postgame: Kitakami / Route 28 / Mt. Silver / Nameless Cave
  { key: 'MAP_KITAKAMI_BORDER', label: 'Kitakami Border', regionId: 'MAPSEC_KITAKAMI_BORDER', kind: 'wild', mapKey: 'MAP_KITAKAMI_BORDER' },
  { key: 'SPECIAL_KITAKAMI_BELDUM', label: 'Kitakami Village (Beldum Gift)', regionId: 'MAPSEC_KITAKAMI_VILLAGE', kind: 'gift', guideSlug: 'giftmons', guideSection: 'kitakami' },
  { key: 'MAP_KITAKAMI_WELL_B1F', label: 'Kitakami Well B1F', regionId: 'MAPSEC_KITAKAMI_VILLAGE', kind: 'wild', mapKey: 'MAP_KITAKAMI_WELL_B1F' },
  { key: 'MAP_KITAKAMI_MOUNTAIN1F', label: 'Kitakami Mountain 1F', regionId: 'MAPSEC_KITAKAMI_MOUNTAIN', kind: 'wild', mapKey: 'MAP_KITAKAMI_MOUNTAIN1F' },
  { key: 'MAP_KITAKAMI_MOUNTAIN2F', label: 'Kitakami Mountain 2F', regionId: 'MAPSEC_KITAKAMI_MOUNTAIN', kind: 'wild', mapKey: 'MAP_KITAKAMI_MOUNTAIN2F' },
  { key: 'MAP_KITAKAMI_MOUNTAIN3F', label: 'Kitakami Mountain 3F', regionId: 'MAPSEC_KITAKAMI_MOUNTAIN', kind: 'wild', mapKey: 'MAP_KITAKAMI_MOUNTAIN3F' },
  { key: 'MAP_KITAKAMI_MOUNTAIN4F', label: 'Kitakami Mountain 4F', regionId: 'MAPSEC_KITAKAMI_MOUNTAIN', kind: 'wild', mapKey: 'MAP_KITAKAMI_MOUNTAIN4F' },
  { key: 'MAP_ROUTE28', label: 'Route 28', regionId: 'MAPSEC_ROUTE_28', kind: 'wild', mapKey: 'MAP_ROUTE28' },
  { key: 'MAP_MT_SILVER_OUTSIDE', label: 'Mt. Silver Outside', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_OUTSIDE' },
  { key: 'MAP_MT_SILVER_1F_ITEM_ROOM', label: 'Mt. Silver 1F Item Room', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_1F_ITEM_ROOM' },
  { key: 'MAP_MT_SILVER_1F_WATERFALL_ROOM', label: 'Mt. Silver 1F Waterfall Room', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_1F_WATERFALL_ROOM' },
  { key: 'MAP_MT_SILVER_MOUNTAIN_SIDE', label: 'Mt. Silver Mountain Side', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_MOUNTAIN_SIDE' },
  { key: 'MAP_MT_SILVER_2F', label: 'Mt. Silver 2F', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_2F' },
  { key: 'MAP_MT_SILVER_SNOW', label: 'Mt. Silver Snow', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_SNOW' },
  { key: 'MAP_MT_SILVER_3F', label: 'Mt. Silver 3F', regionId: 'MAPSEC_MT_SILVER', kind: 'wild', mapKey: 'MAP_MT_SILVER_3F' },
  { key: 'MAP_CERULEAN_CAVE_1F', label: 'Nameless Cave 1F', regionId: 'OFFMAP_NAMELESS_CAVE', kind: 'wild', mapKey: 'MAP_CERULEAN_CAVE_1F' },
  { key: 'MAP_CERULEAN_CAVE_B1F', label: 'Nameless Cave B1F', regionId: 'OFFMAP_NAMELESS_CAVE', kind: 'wild', mapKey: 'MAP_CERULEAN_CAVE_B1F' },
  { key: 'MAP_CERULEAN_CAVE_B2F', label: 'Nameless Cave B2F', regionId: 'OFFMAP_NAMELESS_CAVE', kind: 'wild', mapKey: 'MAP_CERULEAN_CAVE_B2F' },
];
