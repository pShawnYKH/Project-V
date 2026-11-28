/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SubArea {
  id: string;
  name: string;
  points: [number, number][]; // [x%, y%] pairs in 0-100 map space
  minZoom: number; // Zoom level where this border fades in (1.7 = regional, 2.3+ = local)
}

export interface Champion {
  name: string;
  title: string;
  role: 'Assassin' | 'Mage' | 'Marksman' | 'Fighter' | 'Tank' | 'Support';
  lore: string;
  avatarUrl: string;
  abilities: { name: string; desc: string; icon: string }[];
}

export interface Landmark {
  id: string;
  name: string;
  type: 'city' | 'natural' | 'building' | 'ruins' | 'kingdom';
  coords: { x: number; y: number }; // Percentage coords on the map 0-100
  shortDesc: string;
  lore: string;
  icon: string;
  threatLevel: 'Low' | 'Medium' | 'High' | 'Extreme';
  secrets: string[];
  population?: string;
  ruler?: string;
}

export interface Region {
  id: string;
  name: string;
  title: string;
  summary: string;
  detailedLore: string;
  faction: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    glow: string;
    bgGradient: string;
  };
  champions: Champion[];
  landmarks: Landmark[];
  history: { year: string; event: string }[];
  borderPoints?: [number, number][];
  labelCoords?: { x: number; y: number };
  subAreas?: SubArea[];
}

export const VELMOHR_HISTORY = [
  { year: "1 A.C.", event: "The Great Sundering: The sky splits and the Isle of Mythria crashes into the Eastern seas, creating the Cloudveil Archipelago." },
  { year: "142 A.C.", event: "First Wyrm War: Cultists of Mount Solmur awaken the Fire-Drakes of Westfell, scorching Almeria foothills. Order of the Dragonwards is established." },
  { year: "480 A.C.", event: "Founding of Vehl: Druids and scholars discovery the river-junction delta of Ohryen and raise the pristine stone foundations of Vehl." },
  { year: "722 A.C.", event: "The Smelter Treaty: Sunrock's forge-masters sign an alliance with Drakengard, weaponizing dragon-glass to conquer trading pathways." },
  { year: "1026 A.C. (Present)", event: "The Crimson Eclipse: The seals beneath Mount Solmur weaken. Sparks fly across the Sierra Madre mountains, threatening all kingdoms." }
];

export const EMBERS_VALE_HISTORY = [
  { year: "612 A.C.", event: "The Foundation: The first massive blast furnace, 'The Titan's Hearth', is built, marking the birth of Ember's Vale." },
  { year: "700 A.C.", event: "First steam boiler is designed in the forge of Ember's Vale by the newly formed Guild of Artificers." },
  { year: "815 A.C.", event: "The Great Coal Strike: Workers revolt against the Forge Lords, leading to the establishment of the Smelter Ward agreements." },
  { year: "950 A.C.", event: "Construction begins on the Iron Fleet at the Dreadnought Berths, shifting Sunrock's military focus purely to naval dominance." },
  { year: "1015 A.C.", event: "High Admiral Alaric successfully defends the Iron Docks from sea-born reivers." },
  { year: "1026 A.C. (Present)", event: "Rumors arise of secret blueprints for a steam-powered airship hidden in the Guild vaults." }
];

export const REGIONS: Region[] = [
  {
    id: "westfell",
    name: "Westfell",
    title: "The Scorched Barrens",
    summary: "A scorched dark wasteland of basalt deserts, sulfur vents, and boiling river beds centered around the colossal roaring volcano, Mount Solmur.",
    detailedLore: "Westfell is a highly imposing, obsidian-laced barrens where the earth itself bleeds liquid fire. Forged in ancient times by volcanic cataclysms, it is a territory of extreme danger. The sky is dark, filled with ash storms, while magma pools outline the cracked earth. The local population is composed of rugged metal-smiths, iron-dervishes, and the Fireborn (magical fire elementals). They reside in subterranean bastions built directly into the volcanic pipeworks, leveraging raw geothermal energy to create impenetrable runic steel.",
    faction: "Obsidian Coven / Fireborn Tribes",
    colors: {
      primary: "text-red-500",
      secondary: "border-red-800",
      accent: "bg-red-600",
      glow: "rgba(239, 68, 68, 0.4)",
      bgGradient: "from-amber-950 via-red-950 to-stone-950"
    },
    champions: [
      {
        name: "Ignis",
        title: "The Scorched Bard",
        role: "Mage",
        lore: "An enigmatic wanderer who channels the molten vibrations of Mount Solmur into symphonies of fire. Ignis was born blind, but learned to 'see' through the rhythmic thrums of tectonic activity.",
        avatarUrl: "https://picsum.photos/seed/ignis/300/300",
        abilities: [
          { name: "Magma Sonata", desc: "Launches a shockwave of boiling ash that scorches enemies in a line.", icon: "Flame" },
          { name: "Tectonic Crescendo", desc: "Strikes his fiery harp to shatter the ground, locking foes in cooled basalt.", icon: "Music" }
        ]
      },
      {
        name: "Kaelen",
        title: "The Obsidian Bastion",
        role: "Fighter",
        lore: "Encased in armor that was poured directly onto him in the magma forges, Kaelen is an unbreakable behemoth. He patrols the fire-bridges protecting the volcanic citadels.",
        avatarUrl: "https://picsum.photos/seed/kaelen/300/300",
        abilities: [
          { name: "Molten Cleave", desc: "A sweeping sword slash that leaves a burning trail of tar on the floor.", icon: "ShieldAlert" },
          { name: "Obsidian Stride", desc: "Kaelen shields himself in active basalt, gaining defense and reflecting damage.", icon: "Shield" }
        ]
      }
    ],
    landmarks: [
      {
        id: "mount_solmur",
        name: "Mount Solmur",
        type: "natural",
        coords: { x: 21.08, y: 36.22 },
        shortDesc: "The prime cosmic volcano, a source of legendary tectonic sorcery and mineral mines.",
        lore: "Mount Solmur is the beating, molten heart of Westfell. Reaching deep into the planet's mantle, its perpetual ash-plume can be seen from almost any region of Velmohr. Whispers claim an ancient elemental titan is slumbering within its core, chained by golden runes that are slowly melting away.",
        icon: "Flame",
        threatLevel: "Extreme",
        secrets: [
          "The Core of Mount Solmur holds the Pyros-Heart, an item capable of igniting an ocean.",
          "Smuggler paths lead underneath the volcano, connecting Westfell directly to Ohryen forest veins."
        ],
        population: "~2,400 (Dwarven Smiths & Coven Cultists)",
        ruler: "High Alchemist Ignis"
      },
      {
        id: "stillbent",
        name: "Stillbent",
        type: "city",
        coords: { x: 28.00, y: 48.33 },
        shortDesc: "A rough town perched on the volatile ash ledges.",
        lore: "Stillbent is a rough mining town known for its volatile nature. Built upon precarious ash ledges, it is constantly threatened by both tremors and outlaws. Its hardened residents harvest sulfur and rare minerals for trade.",
        icon: "MapPin",
        threatLevel: "High",
        secrets: [
          "Beneath the central tavern is a hidden tunnel leading directly to magma veins used by cultists."
        ],
        population: "Outlaws, Miners",
        ruler: "Baron Coal"
      }
    ],
    history: [
      { year: "20 A.C.", event: "First ash-burst: Mount Solmur blackens the Velmohr sky for three straight cycles." },
      { year: "510 A.C.", event: "Kaelen secures the lava bridge of Brimstone against deep-earth ravagers." }
    ]
  },
  {
    id: "almeria",
    name: "Almeria",
    title: "Cradle of Eternity",
    summary: "A celestial highland of sprawling emerald meadows, ancient druidic stone ruins, and crystal-clear lakes centered around the giant magical Tree of Destiny.",
    detailedLore: "Almeria stands as the absolute archetype of untainted fantasy. Protected by mountain ranges and magical wards, its air feels crisp, smelling of pine and starlight. The region is governed by the Circle of Sages, who maintain the environmental treaties of Velmohr. At the heart lies a stunning deep blue basin, and atop a rocky islet rises the Tree of Destiny, whose roots delve into the spiritual leylines of the world. Time itself is mythologically distorted under the Tree's branches; some say an hour spent beneath its golden leaves amounts to decades in the outer worlds.",
    faction: "Circle of Emerald Sages",
    colors: {
      primary: "text-emerald-400",
      secondary: "border-emerald-800",
      accent: "bg-emerald-500",
      glow: "rgba(52, 211, 153, 0.4)",
      bgGradient: "from-teal-950 via-emerald-950 to-stone-950"
    },
    champions: [
      {
        name: "Seraphina",
        title: "The Starlight Weaver",
        role: "Support",
        lore: "A star-touched weaver who braids raw cosmic starlight passing through the canopy of the Tree of Destiny into protective wards representing destiny itself.",
        avatarUrl: "https://picsum.photos/seed/seraphina/300/300",
        abilities: [
          { name: "Cosmic Weft", desc: "Tethers two allies together, sharing healing and boosting movement speed.", icon: "Sparkles" },
          { name: "Starlit Canopy", desc: "Summons a glowing aurora field that shields allies and blinds dark-aligned creatures.", icon: "Sun" }
        ]
      },
      {
        name: "Sylas",
        title: "The Thornranger",
        role: "Marksman",
        lore: "Sylas rides a majestic celestial stag, wielding a longbow grown from sacred wood. He watches over the borders of Almeria, putting an arrow through any who disturb the sacred lakes.",
        avatarUrl: "https://picsum.photos/seed/sylas/300/300",
        abilities: [
          { name: "Stag Charge", desc: "Leaps backward while firing a salvo of armor-piercing celestial briars.", icon: "ArrowUpRight" },
          { name: "Grip of the Wild", desc: "Anchors targeted enemies to the soil using living wooden vines.", icon: "TreePine" }
        ]
      }
    ],
    landmarks: [
      {
        id: "synngorn",
        name: "Synngorn",
        type: "city",
        coords: { x: 50.8, y: 32.8 },
        shortDesc: "The prime elven city protected by ancient illusory magic.",
        lore: "Synngorn is a magnificent elven city hidden deep within the verdant canopy of Almeria. Shielded by powerful illusions, the city appears and disappears based on its inhabitants' desires. Elven artisans craft weapons and magical items of unparalleled beauty here, drawing upon the ley energy flowing from the Tree of Destiny.",
        icon: "TreePine",
        threatLevel: "Medium",
        secrets: [
          "Beneath the central courtyard lies an armory dating back to the Calamity.",
          "The illusionary cloak can optionally teleport the city to the Fey Realm in times of extreme peril."
        ],
        population: "Elves, Half-Elves, Sages",
        ruler: "Highwarden Verdant"
      },
      {
        id: "tree_of_destiny",
        name: "Tree of Destiny",
        type: "natural",
        coords: { x: 48.5, y: 26.0 },
        shortDesc: "A colossal, luminescent world tree reflecting golden star power.",
        lore: "The Tree of Destiny is an astronomical phenomenon, pulsing with a gentle emerald rhythm. Its leaves are rumored to contain memories of paths not taken, and those seeking cosmic wisdom journey for years to stand in its shadow. Highly sacred, any steel weapon drawn within a league of the tree instantly rusts into dust.",
        icon: "TreePine",
        threatLevel: "Low",
        secrets: [
          "The highest branches are said to house the Nest of the First Gryphon.",
          "Every hundred years, the Tree drops a golden seed capable of restoring a dying kingdom."
        ],
        population: "Sages & Celestial Spirits Only",
        ruler: "Arch-Druid Elidor"
      }
    ],
    history: [
      { year: "1 A.C.", event: "The Tree of Destiny blooms for the first time, establishing the calendar system." },
      { year: "890 A.C.", event: "Starlight Shield is placed around the Almeria borders to halt Sunrock advances." }
    ]
  },
  {
    id: "sierra_madre",
    name: "Sierra Madre",
    title: "Mountain of Wyrms",
    summary: "The colossal, razor-sharp central mountain range home to wild drakes, gale-winds, and the famous, dangerous cliffside pass known as Drowmire's Pass.",
    detailedLore: "The Sierra Madre peaks slice Velmohr in half, separating the fiery west from the lush eastern woods. It is an awe-inspiring, bone-chilling terrain of jagged rock spires perpetually covered in mist and ice. Dragons and ancient drakes nested here since prehistory, establishing nests on inaccessible cliff faces. Traveling this range on foot is a near-suicidal endeavor. The only safe route is Drowmire's Pass, a treacherous mountain path protected by stone defense towers, where heavy winds blow continuously.",
    faction: "The Windrunners / Dragonwards",
    colors: {
      primary: "text-amber-400",
      secondary: "border-amber-800",
      accent: "bg-amber-500",
      glow: "rgba(251, 191, 36, 0.4)",
      bgGradient: "from-amber-950 via-stone-900 to-slate-950"
    },
    champions: [
      {
        name: "Aethelgard",
        title: "The Dragonward",
        role: "Fighter",
        lore: "Wielding a giant spear crafted from a fallen dragon’s fang, Aethelgard is a champion of ancient lineage. He acts as an emissary between humanity and the grand wind drakes of the peaks.",
        avatarUrl: "https://picsum.photos/seed/aethelgard/300/300",
        abilities: [
          { name: "Skyward Lance", desc: "Leaps high in the air and crashes down, creating a shockwave that knocks back foes.", icon: "Swords" },
          { name: "Drake Call", desc: "Summons a gust of wind from a flying companion that sweeps enemies off-course.", icon: "Wind" }
        ]
      }
    ],
    landmarks: [
      {
        id: "sierra_peaks",
        name: "Sierra Peaks & Wyrm Nests",
        type: "natural",
        coords: { x: 54.4, y: 36.6 },
        shortDesc: "A scenic dragon sanctuary nested across misty mountain peaks.",
        lore: "The high peaks of the Sierra Madre are home to the sovereign wind-drakes of Velmohr. Two massive legendary dragons, a crimson and green pair, are often seen circling of these peaks, guarding their primordial eggs from ambitious hunters from Sunrock.",
        icon: "Mountain",
        threatLevel: "High",
        secrets: [
          "A hidden cavern behind the main peak holds ancient tablets detailing dragon-tongue runes.",
          "The skeleton of the Great Wyrm Ignis-Rax forms a natural bridge across an abyss."
        ],
        ruler: "The Dragon Matriarch, Raxana"
      },
      {
        id: "drowmires_pass",
        name: "Drowmire's Pass",
        type: "building",
        coords: { x: 68.75, y: 43.33 },
        shortDesc: "The legendary, dangerous rocky trail connecting Almeria to the outer eastern kingdoms.",
        lore: "Constructed during the early trade treaties, Drowmire’s Pass is a stone walkway carved directly into the sheer cliffs of the Sierra range. It is bordered by deep chasms, strong crosswinds, and guarded by watchtowers who collect tolls for safe passage.",
        icon: "Compass",
        threatLevel: "Medium",
        secrets: [
          "The pass watchtowers contain secret signal fire mechanisms to warn Ohryen of military invasions."
        ]
      }
    ],
    history: [
      { year: "150 A.C.", event: "Signing of the Pass Treaty, ensuring trade routes remain open during winter seasons." },
      { year: "995 A.C.", event: "Aethelgard tames his wind-mount, cementing her role as Peacekeeper." }
    ]
  },
  {
    id: "ohryen",
    name: "Ohryen",
    title: "The Emerald Canopy",
    summary: "An expansive, mysterious wet woodland filled with towering redwoods, giant root systems, and the aquatic stone city of Vehl.",
    detailedLore: "Ohryen is a gorgeous rainforest system that covers the lower valleys of Velmohr. Fed by alpine meltwater from the Sierra Madre mountains, it contains massive rivers that join to form a grand delta. High humidity, glowing forest canopies, and floating marsh-lights make Ohryen highly magical. The native fauna includes massive river-serpents, glowing dryads, and bird tribes. At its heart sits the City of Vehl, whose structures are marvels of alchemical woodcraft and ancient masonry.",
    faction: "The Delta Assembly of Vehl",
    colors: {
      primary: "text-cyan-400",
      secondary: "border-cyan-800",
      accent: "bg-cyan-500",
      glow: "rgba(34, 211, 238, 0.4)",
      bgGradient: "from-blue-950 via-cyan-950 to-stone-950"
    },
    champions: [
      {
        name: "Lyra",
        title: "Blade of Ohryen",
        role: "Assassin",
        lore: "A silent scout sworn to protect the delta. Moving through tree limbs with ease, Lyra uses active forest camouflage and poisoned twin-daggers to neutralize invaders.",
        avatarUrl: "https://picsum.photos/seed/lyra/300/300",
        abilities: [
          { name: "Canopy Drop", desc: "Leaps from stealth, slashing a targets throat and blinding them with moss powder.", icon: "Ghost" },
          { name: "Verdant Blur", desc: "Lyra dissolves into a shifting leaf storm, gaining extreme movement speed.", icon: "Wind" }
        ]
      },
      {
        name: "Talonius",
        title: "The Torrent Alchemist",
        role: "Support",
        lore: "A stellar scholar from the Academy of Vehl. Talonius channels river energies and luminescent river-moss into vials, generating potent water waves and healing mist.",
        avatarUrl: "https://picsum.photos/seed/talonius/300/300",
        abilities: [
          { name: "Aqua Brew", desc: "Hurls a pressurized flask that explodes in water, pushing back foes.", icon: "Droplets" },
          { name: "River Blessing", desc: "Surges a target ally with revitalizing river currents, cleansing crowd-controls.", icon: "Sparkles" }
        ]
      }
    ],
    landmarks: [
      {
        id: "city_of_vehl",
        name: "City of Vehl",
        type: "city",
        coords: { x: 39.83, y: 63.22 },
        shortDesc: "A pristine metropolis of wood and marble built over a sprawling delta.",
        lore: "The City of Vehl is a beacon of high magic and science. Its stone blocks are linked with brass waterways that power watermills and alchemical labs. All trade of lumber, medical flora, and crystals flows through the major canals of Vehl.",
        icon: "Anchor",
        threatLevel: "Low",
        secrets: [
          "The Deep Delta aqueducts contain the Sunken Athenaeum, an archive of pre-Shattering spell books.",
          "Beneath the central plaza lies the root of the Great Elder Redwood."
        ],
        population: "45,000 (Elves, Humans, Alchemists)",
        ruler: "Chancellor Elara"
      },
      {
        id: "etril",
        name: "Etril",
        type: "city",
        coords: { x: 24.33, y: 70.89 },
        shortDesc: "A riverside town situated on the lush waterways of Ohryen.",
        lore: "Etril serves as a crucial agricultural hub for the Delta Assembly, exporting rare marsh-grown crops and herbal remedies harvested from the deep woods. Its wooden docks are constantly bustling with river trade.",
        icon: "Compass",
        threatLevel: "Low",
        secrets: [
          "Smugglers use the heavy river mist to hide unauthorized shipments of alchemical materials."
        ],
        population: "Riverfolk, Traders",
        ruler: "Mayor Fennel"
      },
      {
        id: "dargbor",
        name: "Dargbor",
        type: "city",
        coords: { x: 37.58, y: 80.44 },
        shortDesc: "A western coastal settlement guarding the shores of the Emerald Canopy.",
        lore: "Dargbor is a beautiful coastal outpost nestled between the sea and the redwood forests. It serves as both a thriving fishing community and an early warning outpost against rogue pirate fleets.",
        icon: "Anchor",
        threatLevel: "Low",
        secrets: [
          "Dargbor pearl divers have uncovered ancient drowned ruins just off the coast."
        ],
        population: "Fishermen, Sentinels",
        ruler: "Harbormaster Kael"
      },
      {
        id: "eindill",
        name: "Eindill",
        type: "city",
        coords: { x: 37.5, y: 50.33 },
        shortDesc: "A small woodland settlement deep within the canopy.",
        lore: "Eindill is a secluded woodland settlement known for its skilled woodcarvers and rangers. Tucked away under the massive canopy of the Redwoods, it provides a safe haven for travelers escaping the main river routes.",
        icon: "TentTree",
        threatLevel: "Low",
        secrets: [
          "Ancient spirits are said to bless the carvings made by Eindill artisans."
        ],
        population: "Woodcarvers, Rangers",
        ruler: "Elder Thorne"
      }
    ],
    history: [
      { year: "480 A.C.", event: "First stone laid for City of Vehl." },
      { year: "920 A.C.", event: "Talonius develops the Aqua-Filter, providing clean drinking water to all districts." }
    ]
  },
  {
    id: "sunrock",
    name: "Sunrock",
    title: "The Copper Coast",
    summary: "The militaristic industrial nation of Velmohr, boasting fortified castle walls and heavy-smoke coastal shipwrights of Ember's Vale.",
    detailedLore: "Sunrock is defined by red-clay earth, rich copper and iron mines, and deep water harbors. The nobility of Drakengard rules from stone keeps nested high on ocean cliffs, while the merchant guilds handle heavy manufacturing in Ember's Vale. Sunrock possesses the most advanced military navy in Velmohr, with ironclad vessels propelled by charcoal engines. They seek to expand their pathways through Sierra Madre to claim the mystical materials of Almeria.",
    faction: "Iron Coalition of Drakengard",
    colors: {
      primary: "text-amber-500",
      secondary: "border-amber-700",
      accent: "bg-amber-600",
      glow: "rgba(245, 158, 11, 0.4)",
      bgGradient: "from-stone-900 via-orange-950 to-stone-950"
    },

    borderPoints: [
      [56, 56],
      [79, 46],
      [83, 73],
      [60, 78],
      [53, 67]
    ],
    labelCoords: { x: 70, y: 63 },
    subAreas: [
      {
        id: "embers_vale_basin",
        name: "Ember's Vale Basin",
        minZoom: 1.7,
        points: [
          [63, 68],
          [74, 67],
          [76, 76],
          [64, 77]
        ]
      },
      {
        id: "drakengard_reach",
        name: "Drakengard Reach",
        minZoom: 2.3,
        points: [
          [60, 62],
          [69, 61],
          [70, 68],
          [61, 68]
        ]
      }
    ],
    
    champions: [
      {
        name: "Alaric",
        title: "The Steel Bastion",
        role: "Tank",
        lore: "First Knight of the Drakengard Guard. Alaric carries a massive tower-shield of layered iron and dragonscale, holding frontline formations during naval invasions.",
        avatarUrl: "https://picsum.photos/seed/alaric/300/300",
        abilities: [
          { name: "Bastion Shield", desc: "Deploys a barrier that absorbs all incoming projectile attacks for 3 seconds.", icon: "Shield" },
          { name: "Anvil Ground", desc: "Leaps and slams his hammer down, stunning foes in a circular zone.", icon: "Wrench" }
        ]
      },
      {
        name: "Captain Vaelin",
        title: "The Dread-Captain",
        role: "Marksman",
        lore: "A rugged, scarred sea commander. Vaelin commands the ironclad fleet 'Iron Maiden'. Armed with a heavy hand-mortar, he shoots blasts of shrapnel and gunpowder.",
        avatarUrl: "https://picsum.photos/seed/vaelin/300/300",
        abilities: [
          { name: "Mortar Blast", desc: "Fires an explosive ball that detonates, coating targeted tiles in smoke and fire.", icon: "Flame" },
          { name: "Iron Salvo", desc: "Signals his warship offshore, dropping fire artillery onto a designated area.", icon: "Bomb" }
        ]
      }
    ],
    landmarks: [
      {
        id: "drakengard_castle",
        name: "Drakengard Castle",
        type: "building",
        coords: { x: 65.17, y: 67.56 },
        shortDesc: "The imposing stone cliffside stronghold of the Sunrock dragon-slaying nobles.",
        lore: "A massive, stone castle carved straight into the sea cliffs. Drakengard features dragon-fang banners and deep dungeon docks where steel armor is treated. It stands as an impenetrable stronghold.",
        icon: "Shield",
        threatLevel: "Medium",
        secrets: [
          "The lowest dungeon is a natural cave housing high-purity magma, connected to a legendary hammer-anvil."
        ],
        population: "8,000 (Military, Knights, Nobles)",
        ruler: "Grand Duke Kenneth"
      },
      {
        id: "embers_vale",
        name: "Ember's Vale",
        type: "kingdom",
        coords: { x: 67.25, y: 71.67 },
        shortDesc: "A bustling seaside industrial forge and grand harbor.",
        lore: "The economic core of Sunrock. In Ember's Vale, smoke rises from immense blast furnaces twenty-four hours a day. Copper and iron are refined here into weapons, tools, and ship hulls for the Iron fleet.",
        icon: "Ship",
        threatLevel: "Medium",
        secrets: [
          "Secret blueprints for a steam-powered airship are locked within the Guild Registry vaults."
        ],
        population: "30,000 (Blacksmiths, Merchants, Sailors)",
        ruler: "Guildmaster Thorne"
      }
    ],
    history: [
      { year: "700 A.C.", event: "First steam boiler is designed in the forge of Ember's Vale." },
      { year: "1015 A.C.", event: "Alaric successfully defends the coast from sea-born reivers." }
    ]
  },
  {
    id: "mythria",
    name: "Isle of Mythria",
    title: "The Shrouded Sanctuary",
    summary: "A mysterious cluster of floating rock islands and violet crystal spires, permanently wrapped in dense columns of cosmic fog and cloud rings.",
    detailedLore: "Mythria lies separated from main Velmohr, suspended in an eternal magical storm. Violet crystalline energy erupts from the ocean floor, causing small and large landmasses to float upwards in defiance of gravity. Thick, opaque clouds encircle the islands, preventing traditional ships from navigating. Myths state that Mythria is the site where the astral realm overlaps with Velmohr, making it possible to bend reality, cast cosmic spells, or peer into alternative universes.",
    faction: "Astral Covenant / Void Pilgrims",
    colors: {
      primary: "text-purple-400",
      secondary: "border-purple-800",
      accent: "bg-purple-500",
      glow: "rgba(192, 132, 252, 0.4)",
      bgGradient: "from-purple-950 via-slate-900 to-stone-950"
    },
    champions: [
      {
        name: "Astrid",
        title: "The Void Singer",
        role: "Mage",
        lore: "Swallowed by the cloudveil as a child, Astrid returned with glowing violet eyes. She is attuned to the whispers of cosmic crystal shards, shaping sound waves into magic blasts.",
        avatarUrl: "https://picsum.photos/seed/astrid/300/300",
        abilities: [
          { name: "Void Chord", desc: "Shoots a piercing psychic blast that fractures enemy defenses.", icon: "Sparkles" },
          { name: "Crystal Echo", desc: "Plants a resonant crystal that mimics Astrid's spell casts in an area.", icon: "Zap" }
        ]
      }
    ],
    landmarks: [
      {
        id: "isle_of_mythria",
        name: "Mythrian Archipelago",
        type: "ruins",
        coords: { x: 89.0, y: 44.0 },
        shortDesc: "A cloudy, floating world of cosmic crystals and ancient magical ruins.",
        lore: "Shrouded in high-altitude clouds, this archipelago defies physics. Crystal spires generate glowing starlight paths between floating land shards, while mystical stone rings orbit the main island.",
        icon: "Cloud",
        threatLevel: "Extreme",
        secrets: [
          "The central obelisk is an elder gate leading to the Outer Void plains.",
          "Crystals mined from Mythria can power a warmachine indefinitely."
        ],
        population: "~200 (Scattered Mystics, Hermits, Void creatures)",
        ruler: "The Cloud Elder, Kor"
      }
    ],
    history: [
      { year: "1 A.C.", event: "The Sky-Crash: Mythria arrives in a blast of purple fire." },
      { year: "1024 A.C.", event: "Astrid opens her eyes and sings her first Void Chord, summoning crystal bridges." }
    ]
  },
  {
    id: "cormyr",
    name: "Cormyr Mountain Range",
    title: "The Snowy Peaks",
    summary: "A frozen mountain range inhabited by elusive tribes.",
    detailedLore: "The Cormyr Mountain Range stretches across the frozen tundras, creating a natural barrier that very few dare to cross. The icy winds and treacherous passes have claimed many lives, but those who brave the heights may discover untouched ancient secrets.",
    faction: "The Frostbound",
    colors: {
      primary: "text-cyan-400",
      secondary: "border-cyan-800",
      accent: "bg-cyan-500",
      glow: "rgba(34, 211, 238, 0.4)",
      bgGradient: "from-cyan-950 via-slate-900 to-stone-950"
    },
    champions: [
      {
        name: "Sylas",
        title: "The Ice Climber",
        role: "Marksman",
        lore: "Sylas knows the Cormyr passes better than anyone. He guides travelers and hunts the frozen beasts that roam the peaks.",
        avatarUrl: "https://picsum.photos/seed/sylas/300/300",
        abilities: [
          { name: "Frost Shot", desc: "Fires an arrow that chills and slows the target.", icon: "Crosshair" },
          { name: "Avalanche", desc: "Causes a localized snowslide, burying enemies.", icon: "Mountain" }
        ]
      }
    ],
    landmarks: [
      {
        id: "hollows_reach_pass",
        name: "Hollows Reach Pass",
        type: "ruins",
        coords: { x: 33.25, y: 47.44 },
        shortDesc: "A treacherous pass leading through the highest peaks.",
        lore: "Hollows Reach is notorious for sudden blizzards. Only the bravest mountaineers dare attempt crossing it, and even they do so only when the winds are favorable.",
        icon: "Mountain",
        threatLevel: "High",
        secrets: [
          "A hidden cavern near the pass contains frozen ancient artifacts."
        ],
        population: "Very few",
        ruler: "None"
      }
    ],
    history: [
      { year: "400 A.C.", event: "First documented crossing of Hollows Reach Pass." }
    ]
  }
];

export const EMBERS_VALE_MAP: Region[] = [
  {
    id: "ev_harbor",
    name: "The Iron Docks",
    title: "Ember's Vale Port",
    summary: "The booming waterfront of the industrial city.",
    detailedLore: "The Iron Docks are the lifeblood of Ember's Vale. Massive crane systems powered by charcoal engines unload ore from incoming vessels. The air smells of salt and sulfur.",
    faction: "Harbor Guild",
    colors: {
      primary: "text-amber-500",
      secondary: "border-amber-700",
      accent: "bg-amber-600",
      glow: "rgba(245, 158, 11, 0.4)",
      bgGradient: "from-stone-900 via-amber-950 to-stone-950"
    },
    champions: [],
    landmarks: [
      {
        id: "dreadnought_berths",
        name: "Dreadnought Berths",
        type: "city",
        coords: { x: 30, y: 70 },
        shortDesc: "Massive docks for ironclad ships.",
        lore: "Where the formidable Iron Fleet is constructed and repaired.",
        icon: "Ship",
        threatLevel: "Low",
        secrets: ["A hidden submarine drydock belongs to the Guildmaster."],
        population: "Dockworkers, Sailors",
        ruler: "Harbormaster Kael"
      },
      {
        id: "cog_markets",
        name: "Cog Markets",
        type: "building",
        coords: { x: 45, y: 65 },
        shortDesc: "A bustling black market for machinery.",
        lore: "Vendors selling stolen scrap, gears, and rare oil are common here.",
        icon: "Wrench",
        threatLevel: "Medium",
        secrets: ["Access to the smuggling tunnels below the city."],
      }
    ],
    history: []
  },
  {
    id: "ev_furnace",
    name: "The Smelter Ward",
    title: "Industrial Core",
    summary: "The scorching hot heart of the city where ore is refined.",
    detailedLore: "Endless rows of blast furnaces operate day and night. The heat is almost unbearable to outsiders, but the locals wear heat-resistant leather aprons and consider it home.",
    faction: "Forge Lords",
    colors: {
      primary: "text-red-500",
      secondary: "border-red-800",
      accent: "bg-red-600",
      glow: "rgba(239, 68, 68, 0.4)",
      bgGradient: "from-amber-950 via-red-950 to-stone-950"
    },
    champions: [],
    landmarks: [
      {
        id: "grand_forge",
        name: "The Grand Forge",
        type: "building",
        coords: { x: 60, y: 40 },
        shortDesc: "The largest furnace in Velmohr.",
        lore: "Powered by deep thermal vents, it can melt dragon-glass.",
        icon: "Flame",
        threatLevel: "Low",
        secrets: ["Forgemasters are experimenting with chaotic core energy."],
      },
      {
        id: "ash_slums",
        name: "Ash Slums",
        type: "ruins",
        coords: { x: 75, y: 50 },
        shortDesc: "The impoverished worker housing.",
        lore: "Blanketed in perpetual smoke and ash from the forge roofs.",
        icon: "Cloud",
        threatLevel: "High",
        secrets: ["A group of rebellious workers are stashing explosives here."],
      }
    ],
    history: []
  }
];
