// Decision tree for dating an undated world map.
// Logic follows xkcd #2480 "Guide to Figuring Out the Age of an Undated World Map"
// (https://xkcd.com/2480/). Shared by the browser (manual mode) and the server (AI mode).
//
// Each node is either a question:
//   { q: "Question?", hint: "What to look for", a: [{ label, to }] }
// or a result:
//   { range: "1946-47", note: "optional" }

export const START = "start";

const R = (range, note) => ({ range, note });

export const NODES = {
  // ---------- Entry ----------
  start: {
    q: "Istanbul or Constantinople?",
    hint: "How is the big city on the Bosphorus (NW Turkey) labeled? 'Neither' if it is unlabeled, or the map has no such city.",
    a: [
      { label: "Constantinople", to: "anyExist" },
      { label: "Neither", to: "ottoman" },
      { label: "Istanbul", to: "sovietExists" },
    ],
  },

  // ---------- Pre-1930 political maps ----------
  anyExist: {
    q: "Do any of these exist: independent Canada, the US territory of Alaska, Tokyo?",
    hint: "Canada as its own country (not 'British North America'), Alaska as US (not Russian America), or the city of Tokyo (not 'Edo/Yedo').",
    a: [
      { label: "No", to: "hre" },
      { label: "Yes", to: "southAfrica" },
    ],
  },
  hre: {
    q: "The Holy Roman Empire?",
    hint: "Is the Holy Roman Empire (German Empire / Holy Roman Empire in central Europe) shown?",
    a: [
      { label: "Yes", to: "r_hre" },
      { label: "No", to: "unitedStates" },
    ],
  },
  r_hre: R("1805 or earlier", "Before this point, the modern idea of a complete political map of the world gets hard to apply."),
  unitedStates: {
    q: "The United States?",
    hint: "Does the United States appear?",
    a: [
      { label: "No", to: "r_english" },
      { label: "Yes", to: "texas" },
    ],
  },
  r_english: R("Unknown", "How sure are you that this map is in English?"),
  texas: {
    q: "Texas is...",
    hint: "Is Texas part of Mexico, an independent republic, or a US state?",
    a: [
      { label: "Part of Mexico", to: "florida" },
      { label: "Independent", to: "r_texas" },
      { label: "Part of the US", to: "russiaJapan" },
    ],
  },
  r_texas: R("1834-45"),
  florida: {
    q: "Florida is part of...",
    hint: "Spanish Florida or US Florida?",
    a: [
      { label: "Spain", to: "paraguay" },
      { label: "The US", to: "venezuela" },
    ],
  },
  paraguay: {
    q: "Paraguay?",
    hint: "Is Paraguay shown as a country?",
    a: [
      { label: "No", to: "r_par_no" },
      { label: "Yes", to: "r_par_yes" },
    ],
  },
  r_par_no: R("1806-10"),
  r_par_yes: R("1811-17"),
  venezuela: {
    q: "Venezuela and/or Ecuador?",
    hint: "Are Venezuela or Ecuador shown as separate countries (rather than part of Gran Colombia)?",
    a: [
      { label: "No", to: "r_ven_no" },
      { label: "Yes", to: "r_ven_yes" },
    ],
  },
  r_ven_no: R("1818-29"),
  r_ven_yes: R("1830-33"),
  russiaJapan: {
    q: "Does Russia border the Sea of Japan?",
    hint: "Does Russian territory reach the Sea of Japan (Vladivostok / Primorye region)?",
    a: [
      { label: "No", to: "usBorder" },
      { label: "Yes", to: "r_rus_yes" },
    ],
  },
  r_rus_yes: R("1858-67"),
  usBorder: {
    q: "The US's southern border looks...",
    hint: "Weird = the border with Mexico lacks the Gadsden Purchase notch (southern Arizona/New Mexico still Mexican). Normal = today's shape.",
    a: [
      { label: "Weird", to: "r_border_weird" },
      { label: "Normal", to: "r_border_normal" },
    ],
  },
  r_border_weird: R("1846-53"),
  r_border_normal: R("1854-56"),

  southAfrica: {
    q: "South Africa?",
    hint: "Is there a country called South Africa (Union of South Africa)?",
    a: [
      { label: "No", to: "rhodesia" },
      { label: "Yes", to: "austriaHungary" },
    ],
  },
  rhodesia: {
    q: "Rhodesia?",
    hint: "Is Rhodesia labeled?",
    a: [
      { label: "No", to: "bolivia" },
      { label: "Yes", to: "norwaySweden" },
    ],
  },
  norwaySweden: {
    q: "Is Norway part of Sweden?",
    hint: "Are Norway and Sweden shown as one united kingdom (Sweden-Norway)?",
    a: [
      { label: "Yes", to: "r_nor_yes" },
      { label: "No", to: "r_nor_no" },
    ],
  },
  r_nor_yes: R("1896-1905"),
  r_nor_no: R("1906-09"),
  bolivia: {
    q: "Is Bolivia landlocked?",
    hint: "Does Bolivia have no Pacific coastline?",
    a: [
      { label: "No", to: "budapest" },
      { label: "Yes", to: "r_bol_yes" },
    ],
  },
  r_bol_yes: R("1884-95"),
  budapest: {
    q: "\"Buda\" and \"Pest\" or \"Budapest\"?",
    hint: "How is the Hungarian capital labeled?",
    a: [
      { label: "Buda and Pest", to: "r_buda" },
      { label: "Budapest", to: "r_budapest" },
    ],
  },
  r_buda: R("1868-72"),
  r_budapest: R("1873-83"),
  austriaHungary: {
    q: "Austria-Hungary?",
    hint: "Is Austria-Hungary shown as one empire?",
    a: [
      { label: "Yes", to: "albania" },
      { label: "No", to: "leningrad" },
    ],
  },
  albania: {
    q: "Albania?",
    hint: "Is Albania shown as a country?",
    a: [
      { label: "No", to: "r_alb_no" },
      { label: "Yes", to: "r_alb_yes" },
    ],
  },
  r_alb_no: R("1910-12"),
  r_alb_yes: R("1913-18"),
  leningrad: {
    q: "Leningrad?",
    hint: "Is the city at the head of the Gulf of Finland labeled Leningrad (rather than Petrograd / St. Petersburg)?",
    a: [
      { label: "No", to: "r_len_no" },
      { label: "Yes", to: "r_len_yes" },
    ],
  },
  r_len_no: R("1919-23"),
  r_len_yes: R("1924-29"),

  // ---------- "Neither" branch ----------
  ottoman: {
    q: "Does the Ottoman Empire exist?",
    hint: "Is the Ottoman Empire / Turkish Empire shown?",
    a: [
      { label: "Yes", to: "anyExist" },
      { label: "No", to: "sovietUnion" },
    ],
  },
  sovietUnion: {
    q: "The Soviet Union?",
    hint: "Is the USSR / Soviet Union shown?",
    a: [
      { label: "Yes", to: "saudi" },
      { label: "No", to: "northKorea" },
    ],
  },
  saudi: {
    q: "Saudi Arabia?",
    hint: "Is Saudi Arabia labeled (rather than Hejaz / Nejd)?",
    a: [
      { label: "Yes", to: "westAfrica" },
      { label: "No", to: "r_saudi_no" },
    ],
  },
  r_saudi_no: R("1922-1932"),
  northKorea: {
    q: "North Korea?",
    hint: "Is Korea split, with North Korea shown?",
    a: [
      { label: "Yes", to: "zaire" },
      { label: "No", to: "saintTrimble" },
    ],
  },
  saintTrimble: {
    q: "Saint Trimble's Island?",
    hint: "Is there an island called Saint Trimble's Island?",
    a: [
      { label: "Yes", to: "r_trimble" },
      { label: "No", to: "janMayen" },
    ],
  },
  r_trimble: R("No, I made that one up."),
  janMayen: {
    q: "Is Jan Mayen part of the Kingdom of Norway?",
    hint: "Jan Mayen is a small Arctic island NE of Iceland. Answer 'What?' if there are no recognizable countries at all (a physical, fantasy, or non-map image).",
    a: [
      { label: "Not yet", to: "anyExist" },
      { label: "What?", to: "continents" },
      { label: "Yes", to: "pakistan" },
    ],
  },

  // ---------- 1930-1991 ----------
  sovietExists: {
    q: "Does the Soviet Union exist?",
    hint: "Is the USSR / Soviet Union shown?",
    a: [
      { label: "Yes", to: "westAfrica" },
      { label: "No", to: "zaire" },
    ],
  },
  westAfrica: {
    q: "Is most of West Africa a giant French blob?",
    hint: "Is French West Africa shown as one large colonial territory (rather than Senegal, Mali, Niger, etc.)?",
    a: [
      { label: "Yes", to: "pakistan" },
      { label: "No", to: "vietnams" },
    ],
  },
  pakistan: {
    q: "Pakistan?",
    hint: "Is Pakistan shown as a country?",
    a: [
      { label: "No", to: "germanys" },
      { label: "Yes", to: "cambodia" },
    ],
  },
  germanys: {
    q: "How many Germanys are there?",
    hint: "One = a single normal Germany. One, but it's huge = Germany swallowing much of Europe (WWII). Two = East and West Germany.",
    a: [
      { label: "One", to: "persia" },
      { label: "One, but it's huge", to: "r_ger_huge" },
      { label: "Two", to: "r_ger_two" },
    ],
  },
  r_ger_huge: R("1941-45"),
  r_ger_two: R("1946-47"),
  persia: {
    q: "Persia or Iran?",
    hint: "How is Iran labeled?",
    a: [
      { label: "Persia", to: "r_persia" },
      { label: "Iran", to: "r_iran" },
    ],
  },
  r_persia: R("1930-34"),
  r_iran: R("1935-40"),
  cambodia: {
    q: "Cambodia?",
    hint: "Is Cambodia shown as an independent country (rather than part of French Indochina)?",
    a: [
      { label: "No", to: "eritrea" },
      { label: "Yes", to: "uar" },
    ],
  },
  eritrea: {
    q: "Eritrea is part of...",
    hint: "Italy (colony / Italian East Africa) or Ethiopia?",
    a: [
      { label: "Italy", to: "canada" },
      { label: "Ethiopia", to: "r_eri_eth" },
    ],
  },
  r_eri_eth: R("1952-53"),
  canada: {
    q: "Canada is...",
    hint: "Missing a piece = Newfoundland (and Labrador) is separate from Canada. Fine = Newfoundland is part of Canada.",
    a: [
      { label: "Missing a piece", to: "r_can_missing" },
      { label: "Fine", to: "truthOrConsequences" },
    ],
  },
  r_can_missing: R("1948"),
  truthOrConsequences: {
    q: "The town on I-25 between Albuquerque and El Paso is...",
    hint: "In southern New Mexico: 'Hot Springs' or 'Truth or Consequences'?",
    a: [
      { label: "Hot Springs", to: "r_hot" },
      { label: "Truth or Consequences", to: "r_toc" },
    ],
  },
  r_hot: R("1948-49"),
  r_toc: R("1950-52"),
  uar: {
    q: "The United Arab Republic?",
    hint: "Are Egypt (and Syria) labeled as the United Arab Republic?",
    a: [
      { label: "No", to: "r_uar_no" },
      { label: "Yes", to: "r_uar_yes" },
    ],
  },
  r_uar_no: R("1954-57"),
  r_uar_yes: R("1958-60"),
  vietnams: {
    q: "How many Vietnams are there?",
    hint: "North and South Vietnam (two) or a single Vietnam (one)?",
    a: [
      { label: "Two", to: "bangladesh" },
      { label: "One", to: "jimmyCarter" },
    ],
  },
  bangladesh: {
    q: "Bangladesh?",
    hint: "Is Bangladesh shown (rather than East Pakistan)?",
    a: [
      { label: "No", to: "lakeVictoria" },
      { label: "Yes", to: "r_bang_yes" },
    ],
  },
  r_bang_yes: R("1972-75"),
  lakeVictoria: {
    q: "Is the area south of Lake Victoria...",
    hint: "British (Tanganyika Territory / British East Africa), Tanganyika (independent), or Tanzania?",
    a: [
      { label: "British", to: "r_lv_brit" },
      { label: "Tanganyika", to: "r_lv_tang" },
      { label: "Tanzania", to: "r_lv_tanz" },
    ],
  },
  r_lv_brit: R("1960"),
  r_lv_tang: R("1961-64"),
  r_lv_tanz: R("1965-71"),
  jimmyCarter: {
    q: "Jimmy Carter is...",
    hint: "Is anything on the map showing Jimmy Carter being attacked by a giant swimming rabbit? If not, he's fine.",
    a: [
      { label: "Being attacked by a giant swimming rabbit", to: "r_rabbit" },
      { label: "Fine", to: "sinai" },
    ],
  },
  r_rabbit: R("April 20, 1979"),
  sinai: {
    q: "The Sinai is part of what country?",
    hint: "Who controls the Sinai peninsula on the map?",
    a: [
      { label: "Israel", to: "r_sinai_isr" },
      { label: "Mostly Israel", to: "r_sinai_misr" },
      { label: "Mostly Egypt", to: "r_sinai_megy" },
      { label: "Egypt", to: "micronesia" },
    ],
  },
  r_sinai_isr: R("1976-79"),
  r_sinai_misr: R("1980"),
  r_sinai_megy: R("1981"),
  micronesia: {
    q: "What's the capital of Micronesia?",
    hint: "Federated States of Micronesia capital: Kolonia or Palikir? (If not shown, pick the one more consistent with other clues.)",
    a: [
      { label: "Kolonia", to: "upperVolta" },
      { label: "Palikir", to: "yemenGermany" },
    ],
  },
  upperVolta: {
    q: "Republic of the Upper Volta or Burkina Faso?",
    hint: "How is the West African country north of Ghana labeled?",
    a: [
      { label: "Upper Volta", to: "r_volta" },
      { label: "Burkina Faso", to: "r_burkina" },
    ],
  },
  r_volta: R("1982-84"),
  r_burkina: R("1985-88"),
  yemenGermany: {
    q: "(Number of Yemens) + (Number of Germanys) = ?",
    hint: "Count North/South Yemen and East/West Germany.",
    a: [
      { label: "Four", to: "r_yg4" },
      { label: "Three", to: "r_yg3" },
      { label: "Two", to: "r_yg2" },
    ],
  },
  r_yg4: R("1989-early 1990"),
  r_yg3: R("mid-1990"),
  r_yg2: R("late 1990-1991"),

  // ---------- Post-Soviet ----------
  zaire: {
    q: "Zaire? (or \"Hong Kong (UK)\")",
    hint: "Is the Democratic Republic of the Congo labeled Zaire, or is Hong Kong marked as British?",
    a: [
      { label: "Yes", to: "r_zaire" },
      { label: "No", to: "serbia" },
    ],
  },
  r_zaire: R("1992-96"),
  serbia: {
    q: "Serbia/Montenegro are...",
    hint: "One country (Yugoslavia / Serbia and Montenegro) or two separate countries?",
    a: [
      { label: "One country", to: "eastTimor" },
      { label: "Two countries", to: "sudans" },
    ],
  },
  eastTimor: {
    q: "East Timor?",
    hint: "Is East Timor (Timor-Leste) an independent country?",
    a: [
      { label: "No", to: "r_et_no" },
      { label: "Yes", to: "r_et_yes" },
    ],
  },
  r_et_no: R("1997-2001"),
  r_et_yes: R("2002-06"),
  sudans: {
    q: "How many Sudans are there?",
    hint: "Sudan only, or Sudan and South Sudan?",
    a: [
      { label: "One", to: "r_sudan1" },
      { label: "Two", to: "crimea" },
    ],
  },
  r_sudan1: R("2007-11"),
  crimea: {
    q: "Is Crimea disputed?",
    hint: "Is Crimea shown as disputed / hatched / annexed by Russia?",
    a: [
      { label: "Yes", to: "colorado" },
      { label: "No", to: "r_crimea_no" },
    ],
  },
  r_crimea_no: R("2012-13"),
  colorado: {
    q: "\"Colorado\" or \"Danger-Radioactive Exclusion Zone-Avoid\"?",
    hint: "What is written where Colorado is?",
    a: [
      { label: "Colorado", to: "r_colorado" },
      { label: "Danger", to: "spiders" },
    ],
  },
  r_colorado: R("2014-21"),
  spiders: {
    q: "Does the warning mention the spiders?",
    hint: "Does the danger warning mention spiders?",
    a: [
      { label: "No", to: "r_spiders_no" },
      { label: "Yes", to: "r_spiders_yes" },
    ],
  },
  r_spiders_no: R("2022"),
  r_spiders_yes: R("2023 or later"),

  // ---------- Physical maps / satellite photos ----------
  continents: {
    q: "Can you see the familiar continents?",
    hint: "Are Earth's real continents visible (even without political borders)?",
    a: [
      { label: "Yes", to: "physical" },
      { label: "No", to: "sirion" },
    ],
  },
  physical: {
    q: "This sounds like a physical map or satellite photo.",
    hint: "Confirm it is a physical map or satellite image.",
    a: [{ label: "Yes, that's it", to: "lakeChad" }],
  },
  lakeChad: {
    q: "Is Lake Chad missing?",
    hint: "Lake Chad (central Africa, where Chad, Niger, Nigeria and Cameroon meet) has shrunk to almost nothing.",
    a: [
      { label: "No", to: "prairies" },
      { label: "Yes", to: "aral" },
    ],
  },
  aral: {
    q: "Is the Aral Sea missing?",
    hint: "The Aral Sea (Kazakhstan/Uzbekistan) is largely dried up in modern imagery.",
    a: [
      { label: "No", to: "r_aral_no" },
      { label: "Yes", to: "r_aral_yes" },
    ],
  },
  r_aral_no: R("1970s-90s"),
  r_aral_yes: R("2000s+"),
  prairies: {
    q: "How far east do the American prairies reach?",
    hint: "Grassland vs. farmland/forest coloring in North America.",
    a: [
      { label: "Indiana", to: "r_indiana" },
      { label: "The Mississippi", to: "r_mississippi" },
      { label: "Nebraska", to: "saltonSea" },
      { label: "What prairies?", to: "voltaLake" },
    ],
  },
  r_indiana: R("Before 1830"),
  r_mississippi: R("1830s-80s"),
  saltonSea: {
    q: "Is there a big lake in the middle of Southern California? (created by mistake)",
    hint: "The Salton Sea, formed in 1905-07.",
    a: [
      { label: "No", to: "r_salton_no" },
      { label: "Yes", to: "r_salton_yes" },
    ],
  },
  r_salton_no: R("1860s-1900s"),
  r_salton_yes: R("1910s"),
  voltaLake: {
    q: "Is there a big lake in the middle of Ghana? (created on purpose)",
    hint: "Lake Volta, a reservoir filled from 1965.",
    a: [
      { label: "No", to: "r_voltalake_no" },
      { label: "Yes", to: "r_voltalake_yes" },
    ],
  },
  r_voltalake_no: R("1920s-50s"),
  r_voltalake_yes: R("1960s-70s"),

  // ---------- Fictional worlds ----------
  sirion: {
    q: "Rivers \"Sirion\" or \"Anduin\"?",
    hint: "Is either river labeled (Middle-earth)?",
    a: [
      { label: "Yes", to: "mordor" },
      { label: "No", to: "cairParavel" },
    ],
  },
  mordor: {
    q: "Mordor?",
    hint: "Is Mordor on the map?",
    a: [
      { label: "No", to: "beleriand" },
      { label: "Yes", to: "numenor" },
    ],
  },
  beleriand: {
    q: "Beleriand?",
    hint: "Is Beleriand on the map?",
    a: [
      { label: "Yes", to: "r_bel_yes" },
      { label: "No", to: "r_bel_no" },
    ],
  },
  r_bel_yes: R("First Age"),
  r_bel_no: R("Early Second Age"),
  numenor: {
    q: "Númenor?",
    hint: "Is the island of Númenor on the map?",
    a: [
      { label: "Yes", to: "r_numenor" },
      { label: "No", to: "forest" },
    ],
  },
  r_numenor: R("Late Second Age"),
  forest: {
    q: "The forest east of the Misty Mountains is...",
    hint: "How is the great forest labeled?",
    a: [
      { label: "Greenwood the Great", to: "r_greenwood" },
      { label: "Mirkwood", to: "r_mirkwood" },
      { label: "The Wood of Greenleaves", to: "r_greenleaves" },
    ],
  },
  r_greenwood: R("Early Third Age"),
  r_mirkwood: R("Late Third Age"),
  r_greenleaves: R("Fourth Age"),
  cairParavel: {
    q: "Cair Paravel?",
    hint: "Is Cair Paravel on the map (Narnia)?",
    a: [
      { label: "Yes", to: "calormen" },
      { label: "No", to: "mossflower" },
    ],
  },
  calormen: {
    q: "Calormen?",
    hint: "Is Calormen on the map?",
    a: [
      { label: "No", to: "islands" },
      { label: "Yes", to: "heaven" },
    ],
  },
  islands: {
    q: "Lotta islands?",
    hint: "Is the map mostly lots of islands?",
    a: [
      { label: "No", to: "beruna" },
      { label: "Yes", to: "r_dawn" },
    ],
  },
  r_dawn: R("The Voyage of the Dawn Treader"),
  beruna: {
    q: "Beruna?",
    hint: "Is there a Ford of Beruna or a Bridge of Beruna?",
    a: [
      { label: "Ford", to: "r_ford" },
      { label: "Bridge", to: "r_bridge" },
    ],
  },
  r_ford: R("The Lion, the Witch and the Wardrobe"),
  r_bridge: R("Prince Caspian"),
  heaven: {
    q: "Weird recursive heaven?",
    hint: "Is there a strange nested/recursive heaven?",
    a: [
      { label: "No", to: "r_later" },
      { label: "Yes", to: "r_lastbattle" },
    ],
  },
  r_later: R("One of the random later books"),
  r_lastbattle: R("The Last Battle"),
  mossflower: {
    q: "Mossflower?",
    hint: "Is Mossflower Wood on the map?",
    a: [
      { label: "Yes", to: "r_redwall" },
      { label: "No", to: "turtle" },
    ],
  },
  r_redwall: R("Redwall"),
  turtle: {
    q: "Is the world on the back of a turtle?",
    hint: "A flat world carried on a giant turtle?",
    a: [
      { label: "Yes", to: "r_discworld" },
      { label: "No", to: "sureMap" },
    ],
  },
  r_discworld: R("Discworld"),
  sureMap: {
    q: "Are you sure this is a map?",
    hint: "Is the image actually a map?",
    a: [
      { label: "Yes", to: "madeIt" },
      { label: "No", to: "bite" },
    ],
  },
  madeIt: {
    q: "Did you make it yourself?",
    hint: "",
    a: [{ label: "Yes", to: "r_nice" }],
  },
  r_nice: R("It's very nice.", "Thank you!"),
  bite: {
    q: "Is it trying to bite you?",
    hint: "",
    a: [
      { label: "No", to: "breadbox" },
      { label: "Yes", to: "letGo" },
    ],
  },
  breadbox: {
    q: "Is it larger than a breadbox?",
    hint: "",
    a: [
      { label: "Yes", to: "r_tuba" },
      { label: "No", to: "r_stapler" },
      { label: "About the same", to: "r_breadbox" },
    ],
  },
  r_tuba: R("Tuba"),
  r_stapler: R("Stapler"),
  r_breadbox: R("Breadbox"),
  letGo: {
    q: "If you let it go, what does it do?",
    hint: "",
    a: [
      { label: "Hisses and runs away", to: "r_cat" },
      { label: "Screeches and flaps around the room breaking things", to: "r_seagull" },
    ],
  },
  r_cat: R("Cat"),
  r_seagull: R("Seagull"),
};

export const isResult = (id) => NODES[id] && "range" in NODES[id];

/**
 * Walk the tree using a map of { nodeId: { answer, observation?, source? } }.
 * Returns the visited path and either the result node or the question still to answer.
 */
export function walk(answers) {
  const path = [];
  let id = START;
  const seen = new Set();
  while (id && !isResult(id)) {
    if (seen.has(id)) throw new Error(`Cycle at ${id}`);
    seen.add(id);
    const node = NODES[id];
    const given = answers[id];
    const choice = given && node.a.find((x) => x.label === given.answer);
    if (!choice) return { path, pending: id };
    path.push({ id, question: node.q, answer: choice.label, ...given, answer: choice.label });
    id = choice.to;
  }
  return { path, resultId: id, result: NODES[id] };
}

// ---------- Shared AI helpers (server and hosted page) ----------

// Tree as the model sees it: questions, hints, and where each answer leads.
const treeForModel = Object.fromEntries(
  Object.entries(NODES).map(([id, n]) =>
    isResult(id)
      ? [id, { result: n.range }]
      : [id, { question: n.q, hint: n.hint || undefined, answers: Object.fromEntries(n.a.map((x) => [x.label, x.to])) }],
  ),
);

export const SYSTEM_PROMPT = `You date undated world maps by following a fixed decision tree (a flowchart).
You will be shown one image. Starting at node "${START}", answer the node's question by looking carefully at the image,
then follow the chosen answer to the next node, until you reach a node with a "result".

Rules:
- Each answer MUST be copied exactly from that node's "answers" keys.
- Base answers on what is actually visible: labels, borders, coastlines, lakes, place names. Zoom in mentally on small text.
- If a feature is not visible, choose the answer most consistent with the rest of the map's evidence, and say so in "observation".
- The tree also covers physical maps, satellite photos, fantasy maps (Middle-earth, Narnia, Redwall, Discworld) and non-maps; follow it faithfully even then.
- Record every node you visit, in order, in "steps".

Decision tree (JSON; "answers" maps each answer to the next node id):
${JSON.stringify(treeForModel)}`;

export const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    map_description: { type: "string", description: "One or two sentences on what kind of map this is." },
    steps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          node: { type: "string" },
          answer: { type: "string" },
          observation: { type: "string", description: "What in the image supports this answer." },
        },
        required: ["node", "answer", "observation"],
        additionalProperties: false,
      },
    },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
  },
  required: ["map_description", "steps", "confidence"],
  additionalProperties: false,
};

const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

/** Turn the model's [{node, answer, observation}] into walk() answers, tolerating small spelling differences. */
export function answersFromSteps(steps = []) {
  const answers = {};
  for (const step of steps) {
    const node = NODES[step?.node];
    if (!node || isResult(step.node)) continue;
    const match = node.a.find((x) => norm(x.label) === norm(step.answer));
    if (match) answers[step.node] = { answer: match.label, observation: step.observation, source: "ai" };
  }
  return answers;
}

/** Messages API request body for dating one map image. Used by the server and by the browser (visitor's own key). */
export function claudeRequest({ model = "claude-opus-5-5", mediaType, data }) {
  return {
    model,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // if the model declines, the API retries on a recommended fallback model
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
    system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data } },
          { type: "text", text: "Date this map by walking the decision tree." },
        ],
      },
    ],
  };
}

/** Read the model's JSON answer, or throw an Error with a user-facing message. */
export function readClaudeResponse(response) {
  const fail = (message, status) => Object.assign(new Error(message), { status });
  if (response.stop_reason === "refusal") throw fail("The model declined to analyze this image.", 422);
  if (response.stop_reason === "max_tokens") throw fail("The analysis was cut off. Please try again.", 502);
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  try {
    return JSON.parse(text);
  } catch {
    throw fail("Could not read the model's answer. Please try again.", 502);
  }
}
