/**
 * Static game data for Herwood Blues.
 *
 * REBALANCE PASS (see CHANGES.md):
 * - Area unlock costs increased significantly, especially later areas,
 *   so progression takes meaningfully longer and matches income growth
 *   from crew/upgrades/prestige multiplier.
 * - Upgrade cost growth rates increased and maxLvl raised so the shop
 *   remains a long-term sink instead of being cleared in minutes.
 * - Autopilot upgrades made more expensive so automation is a mid/late
 *   game reward rather than something bought in the first few minutes.
 *
 * Flavor text, area descriptions, sign lines, recruit flavor, and all
 * non-numeric content are unchanged.
 */

import type { Area, UpgradeDef, RecruitDef, ItemDef } from './types';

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
  "KOSKIPUISTO ON MEIDÄN, VAIKKEI KUKAAN OLE MYÖNTÄNYT SITÄ"
];

// --------------------------- Areas ---------------------------

export const AREAS: Record<string, Area> = {
  // REBALANCE: unlockCost values raised across the board (see CHANGES.md).
  // Old values kept as comments for reference during review.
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
    keraysMod: 1.08, begMod: 0.85, copPerMin: 0.18, unlockCost: 4.00, // was 2.50
    returnPoint: false
  },
  kaarmekallio: {
    key: "kaarmekallio", name: "Käärmekallio",
    desc: "Kallioinen oikopolku metsän reunassa. Löytöjä on vähemmän, mutta vartijoita ei juuri näy.",
    keraysMod: 1.18, begMod: 0.65, copPerMin: 0.07, unlockCost: 12.00, // was 5.00
    returnPoint: false
  },
  laituri: {
    key: "laituri", name: "Ahvenisjärven Laituri",
    desc: "Puinen laituri järven yllä. Hyvä paikka miettiä elämänvalintoja ja kalastaa tölkkejä vedestä kepillä.",
    keraysMod: 1.22, begMod: 0.75, copPerMin: 0.08, unlockCost: 25.00, // was 9.00
    returnPoint: false
  },
  ibiza: {
    key: "ibiza", name: 'Ahvenisjärven Ranta ("Ibiza")',
    desc: "Hiekkakaista jota koko Hervanta kutsuu Ibizaksi heti kun aurinko näyttäytyy. Paljon väkeä, paljon tölkkejä.",
    keraysMod: 1.05, begMod: 1.35, copPerMin: 0.34, unlockCost: 45.00, // was 14.00
    returnPoint: false
  },
  prisma: {
    key: "prisma", name: "Kalevan Prisma",
    desc: "Iso marketti, isot palautusautomaatit ja tasainen virta kärryjä. Hyvä rahapaikka, jos pokka pitää.",
    keraysMod: 1.15, begMod: 1.0, copPerMin: 0.32, unlockCost: 80.00, // was 18.00
    returnPoint: true, jamChance: 0.06,
    guardLines: [
      "Prisman vartija pyytää sinua irti palautusautomaatin suulta. Tuotot laskevat hetkeksi.",
      "\"Anna asiakkaiden palauttaa ensin\", vartija sanoo. Jatkaa voi, mutta nihkeämmin."
    ], guardChancePerMin: 0.24
  },
  asema: {
    key: "asema", name: "Rautatieasema",
    desc: "Junat tuovat väkeä, väki tuo tölkkejä, ja jokaisella on kiire. Kerjääminen toimii täällä paremmin.",
    keraysMod: 0.95, begMod: 1.55, copPerMin: 0.48, unlockCost: 140.00, // was 24.00
    returnPoint: false
  },
  koskipuisto: {
    key: "koskipuisto", name: "Koskipuisto",
    desc: "Tammerkosken partaalla, vanhojen tehtaiden varjossa. Rauhallinen puisto, jossa apupojat löytävät hyvin pantteja.",
    keraysMod: 1.12, begMod: 1.05, copPerMin: 0.25, unlockCost: 220.00, // was 35.00
    returnPoint: false, contested: true
  },
  ratina: {
    key: "ratina", name: "Kauppakeskus Ratina",
    desc: "Kauppakeskus ja stadion joen varrella. Parhaat pullonpalautusautomaatit koko kaupungissa, mutta vartijoitakin riittää.",
    keraysMod: 1.2, begMod: 1.12, copPerMin: 0.4, unlockCost: 350.00, // was 55.00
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
    keraysMod: 0.9, begMod: 1.65, copPerMin: 0.5, unlockCost: 550.00, // was 78.00
    returnPoint: true, jamChance: 0.06
  },
  finlayson: {
    key: "finlayson", name: "Finlaysonin Alue",
    desc: "Vanha puuvillatehdas, nyt kahviloita ja start-uppeja. Hipsterit maksavat huonoa omaatuntoa vastaan yllättävän hyvin.",
    keraysMod: 1.0, begMod: 1.25, copPerMin: 0.15, unlockCost: 850.00, // was 100.00
    returnPoint: false
  }
};

export const AREA_ORDER: string[] = [
  "duo", "juoppopenkit", "kaarmekallio", "laituri", "ibiza",
  "prisma", "asema", "koskipuisto", "ratina", "keskustori", "finlayson"
];

// --------------------------- Upgrades ---------------------------

export const UPGRADES: UpgradeDef[] = [
  // REBALANCE: growth rates raised (was ~1.55-1.6, now ~1.85-2.1) and
  // maxLvl raised on most upgrades so the shop stays relevant much longer.
  // Autopilot upgrades cost significantly more so automation arrives
  // mid-game as a reward, not something bought in the first few minutes.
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
// REBALANCE: cash/tupakat costs raised slightly for the mid/late recruits
// so crew power scales with the slower area/upgrade curve instead of
// being trivially affordable right after the first couple of areas.

export const RECRUITS: RecruitDef[] = [
  { id: "ville", name: "Nopee-Ville", blurb: "Kiertää lähialueen roskikset ja tuo panttirahaa tasaisesti.", bottles: 5, coins: 0, smokes: 0, costTupakat: 4, costCash: 3.00 },
  { id: "riitta", name: "Tuuli-Riitta", blurb: "Osaa jututtaa ohikulkijoita. Pieni mutta varma rahavirta.", bottles: 1, coins: 6, smokes: 0, costTupakat: 5, costCash: 1.50 },
  { id: "hannu", name: "Hiljainen Hannu", blurb: "Ei sano paljoa. Löytää silti sekä tölkit että tupakat.", bottles: 3, coins: 1, smokes: 1, costTupakat: 3, costCash: 1.00 },
  { id: "pekka", name: "Kalja-Pekka", blurb: "Tekee töitä mieluiten olutpalkalla ja tuo välillä täysiä tölkkejä.", bottles: 2, coins: 1, smokes: 0, beers: 1, costTupakat: 4, costCash: 1.00, costBeers: 1 },
  { id: "reiska", name: "Duo-Reiska", blurb: "Alueen legenda. Hoitaa isommat palautuskeikat ilman erillistä käskyä.", bottles: 8, coins: 2, smokes: 0, costTupakat: 10, costCash: 35, requireCrew: 2 },
  { id: "kaisu", name: "Koskipuiston Kaisu", blurb: "Tuntee jokaisen penkin ja osaa lähettää porukan oikeaan suuntaan.", bottles: 6, coins: 3, smokes: 1, costTupakat: 8, costCash: 25, requireAreaUnlocked: "koskipuisto" }
];

// --------------------------- Loot Items ---------------------------

export const ITEMS_POOL: ItemDef[] = [
  { id: "hanskat", name: "Hyvät hanskat", desc: "Löysit parin käyttökelpoisia hanskoja penkin alta. Keräily sujuu paremmin.", kind: "dig", amount: 0.06 },
  { id: "takki", name: "Kunnon talvitakki", desc: "Ei enää tarvitse pysähtyä lämmittelemään niin usein.", kind: "cooldown", amount: 0.05 },
  { id: "aurinkolasit", name: "Aurinkolasit", desc: "Näytät rennommalta. Ihmiset antavat herkemmin.", kind: "beg", amount: 0.08 },
  { id: "onnenkolikko", name: "Onnenkolikko", desc: "Pidät sitä taskussa. Ei käytetä koskaan, mutta tuo tuuria.", kind: "bigfind", amount: 0.02 },
  { id: "radio", name: "Vanha radio", desc: "Porukka jaksaa paremmin kun on musiikkia.", kind: "crew", amount: 0.08 },
  { id: "koira", name: "Reppu-niminen koira", desc: "Ilmestyi eräänä päivänä eikä lähtenyt. Ihmiset pysähtyvät silittämään sitä, ja sinä saat rahaa.", kind: "beg", amount: 0.06 }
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

// Helper to get area by key (with fallback safety)
export function getArea(key: string): Area {
  return AREAS[key] ?? AREAS.duo;
}

// Ordered list helper
export function getAreaOrder(): string[] {
  return [...AREA_ORDER];
}
