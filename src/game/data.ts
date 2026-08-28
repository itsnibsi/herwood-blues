/**
 * Static game data for Herwood Blues.
 *
 * REBALANCE PASS (see CHANGES.md):
 * - Area unlock costs increased significantly, especially later areas.
 * - Upgrade cost growth rates increased and maxLvl raised.
 * - Autopilot upgrades made more expensive.
 *
 * FUN PASS (see CHANGES.md):
 * - Added ACHIEVEMENTS: one-time milestones that grant small permanent
 *   rewards (money, maine, tupakat, or a permMultiplier sliver). Gives
 *   players concrete short/mid-term goals beyond "click and wait".
 * - Added WEATHER: rotating conditions that shift dig/beg yields and cop
 *   risk, refreshed periodically by the engine. Adds rhythm — sometimes
 *   it's worth switching areas or actions, not just grinding one spot.
 * - Expanded ITEMS_POOL with rarity tiers (common/uncommon/rare/legendary)
 *   and several new items, so loot drops feel more like a ladder instead
 *   of "6 interchangeable +X% items".
 * - Added STREAK flavor lines used by the new combo system in mechanics.ts.
 */

import type { Area, UpgradeDef, RecruitDef, ItemDef, AchievementDef, WeatherDef } from './types';

// --------------------------- Sign Lines ---------------------------

export const SIGN_LINES: string[] = [
  "APUA, KOLIKKOA KIITOS",
  "EN KERJÄÄ, KERÄÄN PULLOJA",
  "BUSSIRAHAA (BUSSI EI EDES KULJE TÄNNE)",
  "HYMY EI MAKSA MITÄÄN, RAHA KÄY PAREMMIN",
  "TARKISTAN TÖLKIT ETTEI SINUN TARVITSE",
  "ENNEN DUUNARI, NYT PÄÄTOIMINEN KERÄILIJÄ",
  "JANO, EI KÄTEISTÄ",
  "ANNA VÄHÄN, MAKSAN TAKAISIN JOSKUS",
  "TUPAKKA KÄY, EI KYSYMYKSIÄ",
  "HERVANTA PITÄÄ HUOLTA OMISTAAN",
  "PUSSI TÄYNNÄ, ELÄMÄ EI",
  "KESKUSTA ON KALLIS, MUTTA MINÄ EN",
  "FINLAYSONILLA KAHVI MAKSAA ENEMMÄN KUIN MINÄ",
  "KOSKIPUISTO ON MEIDÄN, VAIKKEI KUKAAN OLE MYÖNTÄNYT SITÄ",
  "TÄNÄÄN KÄSI ON HYVÄ, HUOMENNA NÄHDÄÄN",
  "PIENI KOLIKKO ON MYÖS KOLIKKO",
  "OLEN TÄÄLLÄ JOKA PÄIVÄ, KYSY VAAN KENELTÄ TAHANSA"
];

// --------------------------- Areas ---------------------------

export const AREAS: Record<string, Area> = {
  duo: {
    key: "duo", name: "Hervannan Duo",
    desc: "Raitiovaunun päätepysäkki, K-Marketin ovi ja kolme kadonnutta koripallon nappulaa. Vilkas mutta hermostunut.",
    keraysMod: 1.0, begMod: 1.0, copPerMin: 0.35, unlockCost: 0,
    returnPoint: true, jamChance: 0.10,
    guardLines: [
      "Vartija tulee Duon ovesta: \"Siirry kauemmas ovilta. Voit jatkaa, mutta tuotot ovat hetken huonommat.\"",
      "K-Marketin vartija komentaa sinut pyöräkatoksen taakse. Pullot löytyvät silti, vain hitaammin.",
      "\"Asiakkaat valittavat hajusta\", sanoo vartija. Vartijan hermostuminen laskee tuottoja 20 sekuntia."
    ], guardChancePerMin: 0.28
  },
  juoppopenkit: {
    key: "juoppopenkit", name: "Juoppopenkit",
    desc: "Duon takaiset penkit. Paljon tyhjiä tölkkejä, vähän yksityisyyttä ja aina joku kertomassa samaa tarinaa.",
    keraysMod: 1.08, begMod: 0.85, copPerMin: 0.18, unlockCost: 4.00,
    returnPoint: false
  },
  kaarmekallio: {
    key: "kaarmekallio", name: "Käärmekallio",
    desc: "Kallioinen oikopolku metsän reunassa. Löytöjä on vähemmän, mutta vartijoita ei juuri näy.",
    keraysMod: 1.18, begMod: 0.65, copPerMin: 0.07, unlockCost: 12.00,
    returnPoint: false
  },
  laituri: {
    key: "laituri", name: "Ahvenisjärven Laituri",
    desc: "Puinen laituri järven yllä. Hyvä paikka miettiä elämänvalintoja ja kalastaa tölkkejä vedestä kepillä.",
    keraysMod: 1.22, begMod: 0.75, copPerMin: 0.08, unlockCost: 25.00,
    returnPoint: false
  },
  ibiza: {
    key: "ibiza", name: 'Ahvenisjärven Ranta ("Ibiza")',
    desc: "Hiekkakaista jota koko Hervanta kutsuu Ibizaksi heti kun aurinko näyttäytyy. Paljon väkeä, paljon tölkkejä.",
    keraysMod: 1.05, begMod: 1.35, copPerMin: 0.34, unlockCost: 45.00,
    returnPoint: false
  },
  prisma: {
    key: "prisma", name: "Kalevan Prisma",
    desc: "Iso marketti, isot palautusautomaatit ja tasainen virta kärryjä. Hyvä rahapaikka, jos pokka pitää.",
    keraysMod: 1.15, begMod: 1.0, copPerMin: 0.32, unlockCost: 80.00,
    returnPoint: true, jamChance: 0.06,
    guardLines: [
      "Prisman vartija pyytää sinua irti palautusautomaatin suulta. Tuotot laskevat hetkeksi.",
      "\"Anna asiakkaiden palauttaa ensin\", vartija sanoo. Jatkaa voi, mutta nihkeämmin."
    ], guardChancePerMin: 0.24
  },
  asema: {
    key: "asema", name: "Rautatieasema",
    desc: "Junat tuovat väkeä, väki tuo tölkkejä, ja jokaisella on kiire. Kerjääminen toimii täällä paremmin.",
    keraysMod: 0.95, begMod: 1.55, copPerMin: 0.48, unlockCost: 140.00,
    returnPoint: false
  },
  koskipuisto: {
    key: "koskipuisto", name: "Koskipuisto",
    desc: "Tammerkosken partaalla, vanhojen tehtaiden varjossa. Rauhallinen puisto, jossa apupojat löytävät hyvin pantteja.",
    keraysMod: 1.12, begMod: 1.05, copPerMin: 0.25, unlockCost: 220.00,
    returnPoint: false, contested: true
  },
  ratina: {
    key: "ratina", name: "Kauppakeskus Ratina",
    desc: "Kauppakeskus ja stadion joen varrella. Parhaat pullonpalautusautomaatit koko kaupungissa, mutta vartijoitakin riittää.",
    keraysMod: 1.2, begMod: 1.12, copPerMin: 0.4, unlockCost: 350.00,
    returnPoint: true, jamChance: 0.03,
    guardLines: [
      "Kauppakeskuksen vartija pyytää sinua siirtymään kauemmas pääovesta. Tuotot tippuvat hetkeksi.",
      "\"Tää ei oo asiakastila\", sanoo vartija ja osoittaa parkkihallin suuntaan.",
      "Vartija kävelee ohi radiopuhelin kädessä. Kannattaa olla hetki matalalla profiililla."
    ], guardChancePerMin: 0.30
  },
  keskustori: {
    key: "keskustori", name: "Keskustori",
    desc: "Tampereen sydän. Kauppahalli, patsaita, turisteja ja katusoittajia jotka tekevät sinulle kilpailua.",
    keraysMod: 0.9, begMod: 1.65, copPerMin: 0.5, unlockCost: 550.00,
    returnPoint: true, jamChance: 0.06
  },
  finlayson: {
    key: "finlayson", name: "Finlaysonin Alue",
    desc: "Vanha puuvillatehdas, nyt kahviloita ja start-uppeja. Hipsterit maksavat huonoa omaatuntoa vastaan yllättävän hyvin.",
    keraysMod: 1.0, begMod: 1.25, copPerMin: 0.15, unlockCost: 850.00,
    returnPoint: false
  }
};

export const AREA_ORDER: string[] = [
  "duo", "juoppopenkit", "kaarmekallio", "laituri", "ibiza",
  "prisma", "asema", "koskipuisto", "ratina", "keskustori", "finlayson"
];

// --------------------------- Upgrades ---------------------------

export const UPGRADES: UpgradeDef[] = [
  { id: "karry", name: "Iso kassi", desc: "Isompi kassi kulkee mukana kaikkialle. Voit kantaa enemmän pulloja ja tölkkejä ennen kuin on pakko käydä palauttamassa.", stat: "capacity", base: 1.2, growth: 1.85, per: 3, maxLvl: 12 },
  { id: "kyltti", name: "Parempi pahvikyltti", desc: "Isompi teksti, enemmän sääliä ohikulkijoilta.", stat: "begYield", base: 1.6, growth: 1.85, per: 0.15, maxLvl: 12 },
  { id: "pipo", name: "Lämmin pipo", desc: "Jaksat liikkua nopeammin kylmässä. Lyhentää palautumisaikoja.", stat: "cooldown", base: 2.6, growth: 1.9, per: 0.04, maxLvl: 8 },
  { id: "silma", name: "Harjaantunut silmä", desc: "Osaat bongata arvokkaan pullon tai tölkin kauempaa.", stat: "bigfind", base: 3.6, growth: 1.9, per: 0.01, maxLvl: 7 },
  { id: "crewslot", name: "Parempi jakoavain", desc: "Juoksupojat saavat kärryt ja palautuskassit pysymään kasassa. Heidän taustatuottonsa kasvaa.", stat: "crewslot", base: 8.0, growth: 2.1, per: 0.09, maxLvl: 6 },
  { id: "auto_dig", name: "Autopilotti: pullojen keruu", desc: "Kerää pulloja automaattisesti taustalla, ilman että tarvitsee napauttaa.", stat: "auto_dig", base: 60, growth: 1, per: 0, maxLvl: 1 },
  { id: "auto_beg", name: "Autopilotti: kerjuu", desc: "Kerjää rahaa automaattisesti taustalla.", stat: "auto_beg", base: 60, growth: 1, per: 0, maxLvl: 1 },
  { id: "auto_bum", name: "Autopilotti: tupakka", desc: "Pummaa tupakkaa automaattisesti kun tilaisuus tulee.", stat: "auto_bum", base: 40, growth: 1, per: 0, maxLvl: 1 },
  { id: "auto_return", name: "Autopilotti: palautus", desc: "Kun kassi on täynnä ja seisot automaatin luona, pullot viedään automaattisesti.", stat: "auto_return", base: 90, growth: 1, per: 0, maxLvl: 1 }
];

// --------------------------- Recruits (Juoksupojat) ---------------------------

export const RECRUITS: RecruitDef[] = [
  { id: "ville", name: "Nopee-Ville", blurb: "Kiertää lähialueen roskikset ja tuo panttirahaa tasaisesti.", bottles: 5, coins: 0, smokes: 0, costTupakat: 4, costCash: 3.00 },
  { id: "riitta", name: "Tuuli-Riitta", blurb: "Osaa jututtaa ohikulkijoita. Pieni mutta varma rahavirta.", bottles: 1, coins: 6, smokes: 0, costTupakat: 5, costCash: 1.50 },
  { id: "hannu", name: "Hiljainen Hannu", blurb: "Ei sano paljoa. Löytää silti sekä tölkit että tupakat.", bottles: 3, coins: 1, smokes: 1, costTupakat: 3, costCash: 1.00 },
  { id: "pekka", name: "Kalja-Pekka", blurb: "Tekee töitä mieluiten olutpalkalla ja tuo välillä täysiä tölkkejä.", bottles: 2, coins: 1, smokes: 0, beers: 1, costTupakat: 4, costCash: 1.00, costBeers: 1 },
  { id: "reiska", name: "Duo-Reiska", blurb: "Alueen legenda. Hoitaa isommat palautuskeikat ilman erillistä käskyä.", bottles: 8, coins: 2, smokes: 0, costTupakat: 10, costCash: 35, requireCrew: 2 },
  { id: "kaisu", name: "Koskipuiston Kaisu", blurb: "Tuntee jokaisen penkin ja osaa lähettää porukan oikeaan suuntaan.", bottles: 6, coins: 3, smokes: 1, costTupakat: 8, costCash: 25, requireAreaUnlocked: "koskipuisto" }
];

// --------------------------- Loot Items ---------------------------
// FUN PASS: added rarity tiers + several new items.

export const ITEMS_POOL: ItemDef[] = [
  { id: "hanskat", name: "Hyvät hanskat", desc: "Löysit parin käyttökelpoisia hanskoja penkin alta. Keräily sujuu paremmin.", kind: "dig", amount: 0.06, rarity: 'common' },
  { id: "takki", name: "Kunnon talvitakki", desc: "Ei enää tarvitse pysähtyä lämmittelemään niin usein.", kind: "cooldown", amount: 0.05, rarity: 'common' },
  { id: "aurinkolasit", name: "Aurinkolasit", desc: "Näytät rennommalta. Ihmiset antavat herkemmin.", kind: "beg", amount: 0.08, rarity: 'common' },
  { id: "radio", name: "Vanha radio", desc: "Porukka jaksaa paremmin kun on musiikkia.", kind: "crew", amount: 0.08, rarity: 'uncommon' },
  { id: "koira", name: "Reppu-niminen koira", desc: "Ilmestyi eräänä päivänä eikä lähtenyt. Ihmiset pysähtyvät silittämään sitä, ja sinä saat rahaa.", kind: "beg", amount: 0.06, rarity: 'uncommon' },
  { id: "kumisaappaat", name: "Kumisaappaat", desc: "Voit kahlata sinne minne muut eivät uskalla. Löydöt paranevat.", kind: "dig", amount: 0.09, rarity: 'uncommon' },
  { id: "termospullo", name: "Termospullo", desc: "Kuuma kahvi pitää jaksamisen yllä pidempään. Palautumisajat lyhenevät.", kind: "cooldown", amount: 0.07, rarity: 'uncommon' },
  { id: "onnenkolikko", name: "Onnenkolikko", desc: "Pidät sitä taskussa. Ei käytetä koskaan, mutta tuo tuuria isoihin löytöihin.", kind: "bigfind", amount: 0.02, rarity: 'rare' },
  { id: "kaukoputki", name: "Vanha kaukoputki", desc: "Näet arvokkaat löydöt kauempaa kuin kukaan muu alueella.", kind: "bigfind", amount: 0.03, rarity: 'rare' },
  { id: "walkietalkie", name: "Walkie-talkie pari", desc: "Juoksupojat pysyvät koordinoituna paremmin. Selvä tehostus taustatuottoon.", kind: "crew", amount: 0.14, rarity: 'rare' },
  { id: "hervannan_legenda", name: "Hervannan Legendan Pipo", desc: "Sanotaan että tämä pipo on nähnyt joka kadunkulman Hervannassa. Kaikki keräily paranee huomattavasti.", kind: "dig", amount: 0.18, rarity: 'legendary' },
  { id: "kultainen_pahvi", name: "Kultainen Pahvikyltti", desc: "Legendaarinen kyltti jonka teksti muuttuu aina osuvaksi. Kerjuu tuottaa moninkertaisesti.", kind: "beg", amount: 0.22, rarity: 'legendary' }
];

// --------------------------- Achievements ---------------------------

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_bottle", name: "Ensimmäinen löytö", desc: "Kerää ensimmäinen pullosi.", rewardKind: "money", rewardAmount: 0.50 },
  { id: "hundred_digs", name: "Rutinoitunut", desc: "Kerää pulloja 100 kertaa yhteensä.", rewardKind: "money", rewardAmount: 3.00 },
  { id: "thousand_digs", name: "Alueen tuntija", desc: "Kerää pulloja 1000 kertaa yhteensä.", rewardKind: "permMultiplier", rewardAmount: 0.2 },
  { id: "streak_10", name: "Hyvä käsi", desc: "Saavuta 10 onnistuneen keräyksen putki.", rewardKind: "maine", rewardAmount: 5 },
  { id: "streak_25", name: "Kuuma käsi", desc: "Saavuta 25 onnistuneen keräyksen putki.", rewardKind: "permMultiplier", rewardAmount: 0.1 },
  { id: "first_recruit", name: "Ei enää yksin", desc: "Rekrytoi ensimmäinen juoksupoika.", rewardKind: "tupakat", rewardAmount: 2 },
  { id: "full_crew", name: "Koko porukka koolla", desc: "Rekrytoi kaikki kuusi juoksupoikaa.", rewardKind: "permMultiplier", rewardAmount: 0.3 },
  { id: "all_areas", name: "Koko kaupunki tuttu", desc: "Avaa kaikki alueet.", rewardKind: "permMultiplier", rewardAmount: 0.5 },
  { id: "first_prestige", name: "Uusi alku", desc: "Tee ensimmäinen Uusi Alku -kierros.", rewardKind: "maine", rewardAmount: 10 },
  { id: "maine_100", name: "Alueen luottohenkilö", desc: "Nosta maine täyteen 100:aan.", rewardKind: "money", rewardAmount: 5.00 },
  { id: "legendary_item", name: "Löytö jota kukaan ei usko", desc: "Löydä legendaarinen esine.", rewardKind: "permMultiplier", rewardAmount: 0.2 },
  { id: "level_10", name: "Kadun konkari", desc: "Saavuta hahmotaso 10.", rewardKind: "money", rewardAmount: 8.00 }
];

// --------------------------- Weather ---------------------------

export const WEATHER_TYPES: WeatherDef[] = [
  { key: "clear", name: "Selkeää", desc: "Tavallinen päivä, ei erityistä.", digMod: 1.0, begMod: 1.0, copMod: 1.0 },
  { key: "rain", name: "Sadetta", desc: "Kadut tyhjenevät, mutta pullot pysyvät piilossa vartijoilta.", digMod: 0.9, begMod: 0.75, copMod: 0.6 },
  { key: "cold", name: "Kova pakkanen", desc: "Harvempi liikkeellä, keräily hidasta mutta rauhallista.", digMod: 0.85, begMod: 0.85, copMod: 0.7 },
  { key: "festival", name: "Tapahtumapäivä", desc: "Väkeä on paljon liikkeellä joka puolella. Sekä pullot että kolikot löytyvät helpommin, mutta myös vartijat valvovat tarkemmin.", digMod: 1.25, begMod: 1.3, copMod: 1.4 },
  { key: "foggy", name: "Sumuinen ilta", desc: "Näkyvyys huono kaikille - myös vartijoille.", digMod: 1.05, begMod: 0.95, copMod: 0.5 }
];

// --------------------------- Other constants ---------------------------

export const RIVALS: string[] = [
  "Tesoman jengi", "Keskustan kundit", "Kaupin poppoo", "Hepolamminkadun kaverit",
  "Lukonmäen lauma", "Rasteri-Roope ja kaverit", "Koskipuiston kingit", "Ratinan remmi"
];

export const COP_LINES: string[] = [
  "Partioauto pysähtyy kadulle. \"Siirretäänpä nyt vähän matkaa eteenpäin, kiitos.\"",
  "Poliisi kiertää alueen ja pyytää porukkaa hajaantumaan.",
  "\"Onko täällä lupa oleskella?\" Ei jää selviämään, kannattaa vain kävellä."
];

export const DEFAULT_GUARD_LINES: string[] = [
  "Vartija käskee sinut siirtymään kauemmas.",
  "\"Ette voi oleskella tässä\", sanoo vartija."
];

export const STREAK_MILESTONE_LINES: Record<number, string> = {
  5: "Käsi alkaa lämmetä. 5 onnistunutta putkeen.",
  10: "Hyvä putki! 10 peräkkäistä onnistunutta löytöä.",
  25: "Käsi on tulessa. 25 putkeen — tänään on hyvä päivä.",
  50: "Legendaarinen putki. 50 onnistunutta peräkkäin, ei kukaan usko tätä."
};

export const STREAK_BROKEN_LINES: string[] = [
  "Putki katkesi. Seuraava kerta on parempi.",
  "No niin, taas alusta. Ei se mitään.",
  "Huono osuma katkaisi hyvän vireen."
];

// Helper to get area by key (with fallback safety)
export function getArea(key: string): Area {
  return AREAS[key] ?? AREAS.duo;
}

// Ordered list helper
export function getAreaOrder(): string[] {
  return [...AREA_ORDER];
}

export function getAchievement(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find(a => a.id === id);
}

export function getWeather(key: string): WeatherDef {
  return WEATHER_TYPES.find(w => w.key === key) ?? WEATHER_TYPES[0];
}
