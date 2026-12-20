export type Term = { key: string; hi: string; en: string; words: string[] };
// `home` lists districts where this craft is traditionally made. A mismatch is a
// question for the reviewer, never an automatic rejection.
export type Craft = Term & { home?: string[]; minDays?: number };

export const CRAFTS: Craft[] = [
  { key: "banarasi-saree", hi: "बनारसी साड़ी", en: "Banarasi saree", minDays: 3,
    words: ["बनारसी साड़ी", "बनारसी", "banarasi saree", "banarasi sari", "banarasi"],
    home: ["varanasi", "mirzapur", "chandauli", "bhadohi", "jaunpur", "azamgarh"] },
  { key: "chikankari", hi: "चिकनकारी", en: "Chikankari garment", minDays: 2,
    words: ["चिकनकारी", "चिकन कढ़ाई", "चिकन का कुर्ता", "chikankari", "chikan"],
    home: ["lucknow", "barabanki", "sitapur", "hardoi", "unnao", "raebareli", "amethi"] },
  { key: "carpet", hi: "हाथ से बुना कालीन", en: "Hand-knotted carpet", minDays: 7,
    words: ["कालीन", "गलीचा", "kaleen", "kalin", "galicha", "carpet"],
    home: ["bhadohi", "mirzapur", "varanasi", "ghazipur", "sonbhadra", "kaushambi", "prayagraj", "jaunpur", "chandauli"] },
  { key: "black-pottery", hi: "काली मिट्टी के बर्तन", en: "Black clay pottery", minDays: 2,
    words: ["काली मिट्टी", "ब्लैक पॉटरी", "kali mitti", "black pottery"], home: ["azamgarh"] },
  { key: "terracotta", hi: "टेराकोटा", en: "Terracotta piece", minDays: 2,
    words: ["टेराकोटा", "terracotta"], home: ["gorakhpur"] },
  { key: "brassware", hi: "पीतल का सामान", en: "Brassware",
    words: ["पीतल का", "पीतल की", "peetal ka", "peetal ki", "pital ka", "brassware"], home: ["moradabad", "sant-kabir-nagar", "varanasi"] },
  { key: "wood-carving", hi: "लकड़ी की नक्काशी", en: "Carved woodwork",
    words: ["लकड़ी की नक्काशी", "लकड़ी की", "लकड़ी का", "lakdi ki nakkashi", "lakdi ki", "lakdi ka", "wood carving"],
    home: ["saharanpur", "bijnor", "basti", "raebareli", "varanasi", "chitrakoot"] },
  { key: "glassware", hi: "कांच का सामान", en: "Glassware",
    words: ["कांच की", "कांच का", "चूड़ी", "चूड़ियां", "kaanch ki", "kanch ki", "choodi", "chudiyan", "glassware", "bangles"], home: ["firozabad"] },
  { key: "attar", hi: "इत्र", en: "Attar", minDays: 5,
    words: ["इत्र", "अत्तर", "itra", "ittar", "attar"], home: ["kannauj"] },
  { key: "zardozi", hi: "ज़री ज़रदोज़ी", en: "Zari zardozi work", minDays: 2,
    words: ["ज़रदोज़ी", "जरदोजी", "zardozi", "zardosi"],
    home: ["bareilly", "lucknow", "unnao", "budaun", "kasganj", "shahjahanpur", "chandauli", "farrukhabad", "hardoi", "sitapur", "raebareli"] },
  { key: "block-print", hi: "ब्लॉक प्रिंट कपड़ा", en: "Block-printed cloth",
    words: ["ब्लॉक प्रिंट", "छपाई", "block print", "chhapai"], home: ["farrukhabad", "kannauj", "lucknow"] },
  { key: "ceramic", hi: "खुर्जा के चीनी मिट्टी बर्तन", en: "Khurja ceramic",
    words: ["चीनी मिट्टी", "सिरेमिक", "chini mitti", "ceramic"], home: ["bulandshahr"] },
  { key: "moonj", hi: "मूंज की टोकरी", en: "Moonj basket",
    words: ["मूंज", "डलिया", "टोकरी", "moonj", "munj", "daliya", "tokri", "basket"], home: ["prayagraj", "sultanpur", "amethi"] },
  { key: "dari", hi: "दरी", en: "Handwoven dari", words: ["दरी", "dari", "durrie"], home: ["sitapur", "mirzapur", "bhadohi", "agra"] },
  { key: "leather", hi: "चमड़े का सामान", en: "Leather goods",
    words: ["चमड़े का", "चमड़े की", "चमड़े के", "chamde ka", "chamde ki", "leather bag"], home: ["agra", "kanpur-nagar", "hamirpur"] },
  { key: "saree", hi: "हथकरघा साड़ी", en: "Handloom saree", minDays: 2, words: ["साड़ी", "साडी", "saree", "sari"] },
  { key: "other", hi: "हाथ का बना सामान", en: "Handmade piece", words: [] },
];

export const MATERIALS: Term[] = [
  { key: "silk", hi: "रेशम", en: "Silk", words: ["रेशम", "रेशमी", "सिल्क", "resham", "reshmi", "silk"] },
  { key: "cotton", hi: "सूती", en: "Cotton", words: ["सूती", "सूत", "कॉटन", "sooti", "suti", "cotton"] },
  { key: "wool", hi: "ऊन", en: "Wool", words: ["ऊन", "ऊनी", "oon", "ooni", "wool"] },
  { key: "brass", hi: "पीतल", en: "Brass", words: ["पीतल", "peetal", "pital", "brass"] },
  { key: "clay", hi: "मिट्टी", en: "Clay", words: ["मिट्टी", "mitti", "clay"] },
  { key: "wood", hi: "लकड़ी", en: "Wood", words: ["लकड़ी", "शीशम", "lakdi", "sheesham", "wood"] },
  { key: "glass", hi: "कांच", en: "Glass", words: ["कांच", "शीशा", "kaanch", "kanch", "glass"] },
  { key: "grass", hi: "मूंज घास", en: "Moonj grass", words: ["मूंज", "घास", "moonj", "munj"] },
  { key: "leather", hi: "चमड़ा", en: "Leather", words: ["चमड़ा", "चमड़े", "chamda", "chamde", "leather"] },
  { key: "georgette", hi: "जॉर्जेट", en: "Georgette", words: ["जॉर्जेट", "georgette"] },
  { key: "sandalwood", hi: "चंदन तेल", en: "Sandalwood oil", words: ["चंदन", "chandan", "sandalwood"] },
];

export const TECHNIQUES: Term[] = [
  { key: "kadhua", hi: "कढ़ुआ बुनाई", en: "Kadhua weave", words: ["कढ़ुआ", "कडुआ", "kadhua", "kadua"] },
  { key: "handloom", hi: "हथकरघा", en: "Handloom", words: ["हथकरघा", "हथकरघे", "करघे", "करघा", "हैंडलूम", "hathkargha", "kargha", "karghe", "handloom"] },
  { key: "hand-embroidery", hi: "हाथ की कढ़ाई", en: "Hand embroidery", words: ["कढ़ाई", "kadhai", "kadhaai", "embroidery"] },
  { key: "hand-knotted", hi: "हाथ की गांठ", en: "Hand-knotted", words: ["गांठ", "gaanth", "knotted"] },
  { key: "hand-carved", hi: "हाथ की नक्काशी", en: "Hand carving", words: ["नक्काशी", "nakkashi", "nakkaashi", "carving", "carved"] },
  { key: "wheel", hi: "चाक पर", en: "Thrown on the wheel", words: ["चाक", "chaak", "wheel"] },
  { key: "block", hi: "ठप्पे की छपाई", en: "Hand block printing", words: ["छपाई", "ठप्पा", "ठप्पे", "chhapai", "thappa", "block print"] },
  { key: "deg-bhapka", hi: "देग भपका", en: "Deg-bhapka distillation", words: ["भपका", "bhapka"] },
  { key: "by-hand", hi: "हाथ से बना", en: "Made by hand", words: ["हाथ से", "हाथों से", "haath se", "hath se", "by hand", "handmade"] },
];

const find = <T extends Term>(list: T[], key: string) => list.find((t) => t.key === key);
export const craftOf = (key: string) => find(CRAFTS, key);
export const materialOf = (key: string) => find(MATERIALS, key);
export const techniqueOf = (key: string) => find(TECHNIQUES, key);
