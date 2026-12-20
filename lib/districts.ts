// key | English | Hindi | ODOP product | other spellings people say
const ROWS = `
agra|Agra|आगरा|Leather goods|
aligarh|Aligarh|अलीगढ़|Locks and hardware|
ambedkar-nagar|Ambedkar Nagar|अंबेडकर नगर|Textiles|अम्बेडकर नगर,tanda,टांडा
amethi|Amethi|अमेठी|Moonj products|
amroha|Amroha|अमरोहा|Dholak|
auraiya|Auraiya|औरैया|Desi ghee|
ayodhya|Ayodhya|अयोध्या|Jaggery|faizabad,फैजाबाद
azamgarh|Azamgarh|आजमगढ़|Black pottery|nizamabad,निजामाबाद,mubarakpur,मुबारकपुर
baghpat|Baghpat|बागपत|Home furnishing|
bahraich|Bahraich|बहराइच|Wheat stalk craft|
ballia|Ballia|बलिया|Bindi|
balrampur|Balrampur|बलरामपुर|Pulses|
banda|Banda|बांदा|Shazar stone craft|
barabanki|Barabanki|बाराबंकी|Textiles|
bareilly|Bareilly|बरेली|Zari zardozi|
basti|Basti|बस्ती|Wood craft|
bhadohi|Bhadohi|भदोही|Carpets|sant ravidas nagar,संत रविदास नगर
bijnor|Bijnor|बिजनौर|Wood craft|nagina,नगीना
budaun|Budaun|बदायूं|Zari zardozi|badaun
bulandshahr|Bulandshahr|बुलंदशहर|Ceramics|khurja,खुर्जा
chandauli|Chandauli|चंदौली|Zari zardozi|
chitrakoot|Chitrakoot|चित्रकूट|Wooden toys|
deoria|Deoria|देवरिया|Decorative products|
etah|Etah|एटा|Ghungroo and bells|jalesar,जलेसर
etawah|Etawah|इटावा|Textiles|
farrukhabad|Farrukhabad|फर्रुखाबाद|Block printing|
fatehpur|Fatehpur|फतेहपुर|Bedsheets|
firozabad|Firozabad|फिरोजाबाद|Glassware|
gautam-buddha-nagar|Gautam Buddha Nagar|गौतम बुद्ध नगर|Garments|noida,नोएडा
ghaziabad|Ghaziabad|गाजियाबाद|Engineering goods|
ghazipur|Ghazipur|गाजीपुर|Jute wall hangings|
gonda|Gonda|गोंडा|Pulses|
gorakhpur|Gorakhpur|गोरखपुर|Terracotta|
hamirpur|Hamirpur|हमीरपुर|Shoes|
hapur|Hapur|हापुड़|Home furnishing|
hardoi|Hardoi|हरदोई|Handloom|
hathras|Hathras|हाथरस|Asafoetida|
jalaun|Jalaun|जालौन|Handmade paper|kalpi,कालपी
jaunpur|Jaunpur|जौनपुर|Woollen carpets|
jhansi|Jhansi|झांसी|Soft toys|
kannauj|Kannauj|कन्नौज|Attar|
kanpur-dehat|Kanpur Dehat|कानपुर देहात|Aluminium utensils|
kanpur-nagar|Kanpur Nagar|कानपुर नगर|Leather goods|kanpur,कानपुर
kasganj|Kasganj|कासगंज|Zari zardozi|
kaushambi|Kaushambi|कौशांबी|Banana products|कौशाम्बी
kushinagar|Kushinagar|कुशीनगर|Banana fibre|
lakhimpur-kheri|Lakhimpur Kheri|लखीमपुर खीरी|Tribal craft|lakhimpur,लखीमपुर
lalitpur|Lalitpur|ललितपुर|Zari silk sarees|
lucknow|Lucknow|लखनऊ|Chikankari|kakori,काकोरी
maharajganj|Maharajganj|महाराजगंज|Furniture|
mahoba|Mahoba|महोबा|Gaura stone craft|
mainpuri|Mainpuri|मैनपुरी|Tarkashi|
mathura|Mathura|मथुरा|Sanitary fittings|
mau|Mau|मऊ|Powerloom textiles|
meerut|Meerut|मेरठ|Sports goods|
mirzapur|Mirzapur|मिर्जापुर|Carpets|
moradabad|Moradabad|मुरादाबाद|Metal craft|
muzaffarnagar|Muzaffarnagar|मुजफ्फरनगर|Jaggery|
pilibhit|Pilibhit|पीलीभीत|Flutes|
pratapgarh|Pratapgarh|प्रतापगढ़|Amla products|
prayagraj|Prayagraj|प्रयागराज|Moonj products|allahabad,इलाहाबाद
raebareli|Raebareli|रायबरेली|Woodwork|rae bareli
rampur|Rampur|रामपुर|Patchwork|
saharanpur|Saharanpur|सहारनपुर|Wood carving|
sambhal|Sambhal|संभल|Horn and bone craft|सम्भल
sant-kabir-nagar|Sant Kabir Nagar|संत कबीर नगर|Brassware|
shahjahanpur|Shahjahanpur|शाहजहांपुर|Zari zardozi|
shamli|Shamli|शामली|Wheel rims|
shravasti|Shravasti|श्रावस्ती|Tribal craft|
siddharthnagar|Siddharthnagar|सिद्धार्थनगर|Kala namak rice|
sitapur|Sitapur|सीतापुर|Dari|
sonbhadra|Sonbhadra|सोनभद्र|Carpets|
sultanpur|Sultanpur|सुल्तानपुर|Moonj products|
unnao|Unnao|उन्नाव|Zari zardozi|
varanasi|Varanasi|वाराणसी|Banarasi silk|banaras,बनारस,benares,kashi,काशी
`;

export type District = { key: string; en: string; hi: string; odop: string; words: string[] };

export const DISTRICTS: District[] = ROWS.trim().split("\n").map((row) => {
  const [key, en, hi, odop, extra] = row.split("|");
  return { key, en, hi, odop, words: [en, hi, ...extra.split(",").filter(Boolean)] };
});

export const districtOf = (key: string) => DISTRICTS.find((d) => d.key === key);
