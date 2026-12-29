import type { EnrichedOutbreakRecord } from '../types/surveillance';
import guidanceJson from '../data/standardized/evidence-guidance.json';

export type RrtLanguage = 'en' | 'hi' | 'mr';

export type SyndromeCategory =
  | 'waterborne'
  | 'vector'
  | 'vpd_rash'
  | 'high_consequence'
  | 'febrile_other';

export interface LocalizedSopStep {
  id: string;
  title: string;
  detail: string;
  roleTag: string;
}

export interface RrtActionPack {
  record: EnrichedOutbreakRecord;
  language: RrtLanguage;
  languageLabel: string;
  syndrome: SyndromeCategory;
  syndromeLabel: string;
  cardTitle: string;
  priorityBanner: string;
  diseaseLocalized: string;
  suspectedPathogen: string;
  labPathway: string;
  observedNarrativeNote: string;
  reportingDateDisplay: string;
  onsetDateDisplay: string;
  checklist: LocalizedSopStep[];
  communityAdvisory: string;
  officialPortalRef: {
    agency: string;
    title: string;
    url: string;
  };
  limitationsNotice: string;
  whatsappText: string;
  smsText: string;
  smsStats: {
    characters: number;
    encoding: 'GSM-7' | 'UCS-2';
    segments: number;
  };
}

interface LocalizedStrings {
  en: string;
  hi: string;
  mr: string;
}

interface DiseaseProfile {
  syndrome: SyndromeCategory;
  disease: LocalizedStrings;
  pathogen: LocalizedStrings;
  labPathway: LocalizedStrings;
}

const DISEASE_PROFILES: Record<string, DiseaseProfile> = {
  'Acute Diarrhoeal Disease': {
    syndrome: 'waterborne',
    disease: {
      en: 'Acute Diarrhoeal Disease (ADD)',
      hi: 'तीव्र अतिसार रोग (Acute Diarrhoeal Disease)',
      mr: 'तीव्र अतिसार आजार (Acute Diarrhoeal Disease)',
    },
    pathogen: {
      en: 'Enteric bacterial/viral pathogens (e.g., Vibrio cholerae, Shigella spp., ETEC, or Rotavirus — confirm via stool/rectal swab culture)',
      hi: 'आंत्र जीवाणु/विषाणु रोगजनक (जैसे Vibrio cholerae, Shigella, ETEC या Rotavirus — मल/रेक्टल स्वैब कल्चर से पुष्टि करें)',
      mr: 'आतड्याचे जीवाणू/विषाणूजन्य रोगजनक (उदा. Vibrio cholerae, Shigella, ETEC किंवा Rotavirus — स्टूल/रेक्टल स्वॅब कल्चरद्वारे पुष्टी करा)',
    },
    labPathway: {
      en: 'District Public Health Lab (DPHL) / State VRDL — stool or rectal swab culture + drinking-water H2S / coliform MPN',
      hi: 'जिला जन स्वास्थ्य प्रयोगशाला (DPHL) — मल/रेक्टल स्वैब कल्चर एवं पेयजल H2S/कोलीफॉर्म परीक्षण',
      mr: 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा (DPHL) — स्टूल/रेक्टल स्वॅब कल्चर आणि पिण्याच्या पाण्याची H2S/कोलीफॉर्म तपासणी',
    },
  },
  'Acute Gastroenteritis': {
    syndrome: 'waterborne',
    disease: {
      en: 'Acute Gastroenteritis (AGE)',
      hi: 'तीव्र गैस्ट्रोएंटेराइटिस (आंत्रशोथ)',
      mr: 'तीव्र गॅस्ट्रोएंटेरायटिस (जठर व आतड्यांचा दाह)',
    },
    pathogen: {
      en: 'Enteric viral/bacterial pathogens or food/waterborne toxins — confirm by stool culture & water microbiology',
      hi: 'आंत्र विषाणु/जीवाणु अथवा दूषित जल/भोजन जनित रोगजनक — मल कल्चर व जल परीक्षण से पुष्टि करें',
      mr: 'दूषित पाणी/अन्नजन्य जीवाणू किंवा विषाणू — स्टूल कल्चर व जलस्रोत सूक्ष्मजीव तपासणीने पुष्टी करा',
    },
    labPathway: {
      en: 'DPHL / Medical College Microbiology — rectal swab/stool culture + residual chlorine & coliform check',
      hi: 'DPHL / मेडिकल कॉलेज माइक्रोबायोलॉजी — मल नमूना कल्चर एवं अवशिष्ट क्लोरीन जांच',
      mr: 'DPHL / वैद्यकीय महाविद्यालय सूक्ष्मजीवशास्त्र — मल नमुना कल्चर व उर्वरित क्लोरीन तपासणी',
    },
  },
  'Suspected Food Poisoning': {
    syndrome: 'waterborne',
    disease: {
      en: 'Suspected Food Poisoning',
      hi: 'संदिग्ध खाद्य विषाक्तता (फूड पॉइजनिंग)',
      mr: 'संशयित अन्नविषबाधा (फूड पॉयझनिंग)',
    },
    pathogen: {
      en: 'Suspected Staphylococcus aureus enterotoxin, Bacillus cereus, Salmonella spp., or Clostridium perfringens — verify via food-handler & remnant sampling',
      hi: 'संदिग्ध S. aureus एंटेरोटॉक्सिन, Bacillus cereus या Salmonella — बचे हुए भोजन व मल नमूनों से पुष्टि करें',
      mr: 'संशयित S. aureus एंटेरोटॉक्सिन, Bacillus cereus किंवा Salmonella — शिल्लक अन्न व रुग्णांच्या नमुन्यांतून तपासणी करा',
    },
    labPathway: {
      en: 'Food Safety Officer + DPHL — remnant food samples, vomitus/stool specimens, and water source check',
      hi: 'खाद्य सुरक्षा अधिकारी एवं DPHL — बचे हुए भोजन, उल्टी/मल नमूने एवं जल परीक्षण',
      mr: 'अन्न सुरक्षा अधिकारी व DPHL — शिल्लक अन्न नमुने, उलटी/मल नमुने आणि पाणी तपासणी',
    },
  },
  Cholera: {
    syndrome: 'waterborne',
    disease: {
      en: 'Cholera',
      hi: 'हैजा (कॉलरा)',
      mr: 'कॉलरा (पटकी)',
    },
    pathogen: {
      en: 'Vibrio cholerae O1 / O139 (confirm via Cary-Blair transport medium & TCBS culture)',
      hi: 'Vibrio cholerae O1 / O139 (केरी-ब्लेयर ट्रांसपोर्ट माध्यम एवं TCBS कल्चर से पुष्टि करें)',
      mr: 'Vibrio cholerae O1 / O139 (कॅरी-ब्लेअर माध्यम व TCBS कल्चरद्वारे पुष्टी आवश्यक)',
    },
    labPathway: {
      en: 'DPHL / State Reference Lab — rectal swab in Cary-Blair medium + water Vibrio testing',
      hi: 'DPHL / राज्य संदर्भ प्रयोगशाला — केरी-ब्लेयर माध्यम में स्वैब एवं जल जांच',
      mr: 'DPHL / राज्य संदर्भ प्रयोगशाळा — कॅरी-ब्लेअर माध्यमात स्वॅब आणि पाणी तपासणी',
    },
  },
  Shigellosis: {
    syndrome: 'waterborne',
    disease: {
      en: 'Shigellosis',
      hi: 'शिगेलोसिस (रक्तातिसार)',
      mr: 'शिगेलोसिस (रक्ताची जुलाब)',
    },
    pathogen: {
      en: 'Shigella spp. (S. dysenteriae / S. flexneri / S. sonnei) — confirm culture & antimicrobial sensitivity',
      hi: 'Shigella प्रजाति (S. dysenteriae / S. flexneri) — कल्चर और एंटीमाइक्रोबियल संवेदनशीलता जांच कराएं',
      mr: 'Shigella प्रजाती (S. dysenteriae / S. flexneri) — कल्चर व प्रतिजैविक संवेदनशीलता तपासणी करा',
    },
    labPathway: {
      en: 'DPHL / Medical College Lab — fresh stool culture + antimicrobial susceptibility testing (AST)',
      hi: 'DPHL / मेडिकल कॉलेज लैब — ताजा मल कल्चर व AST जांच',
      mr: 'DPHL / वैद्यकीय महाविद्यालय लॅब — ताज्या मलाचे कल्चर व AST चाचणी',
    },
  },
  Dysentery: {
    syndrome: 'waterborne',
    disease: {
      en: 'Dysentery',
      hi: 'पेचिश (अमीबिक/बैसिलरी अतिसार)',
      mr: 'आव / रक्ताची जुलाब (Dysentery)',
    },
    pathogen: {
      en: 'Shigella spp. or Entamoeba histolytica — confirm via stool microscopy & bacterial culture',
      hi: 'Shigella जीवाणु अथवा Entamoeba histolytica — मल माइक्रोस्कोपी और कल्चर से पुष्टि करें',
      mr: 'Shigella जीवाणू किंवा Entamoeba histolytica — मल सूक्ष्मदर्शक तपासणी व कल्चरद्वारे पुष्टी करा',
    },
    labPathway: {
      en: 'PHC / DPHL — stool wet mount + culture sensitivity + drinking-water coliform test',
      hi: 'PHC / DPHL — मल जांच, कल्चर और पेयजल कोलीफॉर्म परीक्षण',
      mr: 'PHC / DPHL — स्टूल तपासणी, कल्चर व पिण्याच्या पाण्याची कोलीफॉर्म चाचणी',
    },
  },
  'Hepatitis A': {
    syndrome: 'waterborne',
    disease: {
      en: 'Hepatitis A',
      hi: 'हेपेटाइटिस A (पीलिया)',
      mr: 'हिपॅटायटिस A (कावीळ)',
    },
    pathogen: {
      en: 'Hepatitis A Virus (HAV; feco-oral water/food transmission) — confirm via Anti-HAV IgM ELISA',
      hi: 'हेपेटाइटिस A विषाणु (HAV — दूषित जल/भोजन द्वारा प्रसार) — Anti-HAV IgM ELISA से पुष्टि करें',
      mr: 'हिपॅटायटिस A विषाणू (HAV — दूषित पाणी/अन्नातून प्रसार) — Anti-HAV IgM ELISA द्वारे पुष्टी करा',
    },
    labPathway: {
      en: 'DPHL / VRDL — serum Anti-HAV IgM ELISA + water pipeline sanitary audit',
      hi: 'DPHL / VRDL — सीरम Anti-HAV IgM ELISA एवं पेयजल पाइपलाइन जांच',
      mr: 'DPHL / VRDL — सिरम Anti-HAV IgM ELISA व पाणी पुरवठा पाईपलाईन गळती तपासणी',
    },
  },
  'Hepatitis E': {
    syndrome: 'waterborne',
    disease: {
      en: 'Hepatitis E',
      hi: 'हेपेटाइटिस E (जलजनित पीलिया)',
      mr: 'हिपॅटायटिस E (जलजन्य कावीळ)',
    },
    pathogen: {
      en: 'Hepatitis E Virus (HEV; high risk in pregnant women) — confirm via Anti-HEV IgM ELISA',
      hi: 'हेपेटाइटिस E विषाणु (HEV; गर्भवती महिलाओं में उच्च जोखिम) — Anti-HEV IgM ELISA से पुष्टि करें',
      mr: 'हिपॅटायटिस E विषाणू (HEV; गर्भवती महिलांसाठी विशेष धोका) — Anti-HEV IgM ELISA चाचणी करा',
    },
    labPathway: {
      en: 'DPHL / VRDL — serum Anti-HEV IgM ELISA + immediate ANC line-listing & water chlorination',
      hi: 'DPHL / VRDL — सीरम Anti-HEV IgM ELISA + गर्भवती महिलाओं की सक्रिय निगरानी',
      mr: 'DPHL / VRDL — सिरम Anti-HEV IgM ELISA + गरोदर मातांची सक्रिय तपासणी व जल शुद्धीकरण',
    },
  },
  Jaundice: {
    syndrome: 'waterborne',
    disease: {
      en: 'Acute Viral Hepatitis / Jaundice',
      hi: 'तीव्र वायरल हेपेटाइटिस / पीलिया',
      mr: 'तीव्र कावीळ (Jaundice)',
    },
    pathogen: {
      en: 'Suspected Hepatitis A or E Virus (or leptospirosis in flood-prone zones) — confirm via IgM HAV/HEV panel',
      hi: 'संदिग्ध हेपेटाइटिस A/E विषाणु — IgM HAV/HEV पैनल व LFT से पुष्टि करें',
      mr: 'संशयित हिपॅटायटिस A किंवा E विषाणू — IgM HAV/HEV चाचणीने पुष्टी करा',
    },
    labPathway: {
      en: 'DPHL / District Hospital — serum Anti-HAV/HEV IgM + LFT + water-supply chlorination',
      hi: 'DPHL / जिला अस्पताल — Anti-HAV/HEV IgM + लिवर फंक्शन टेस्ट + पेयजल जांच',
      mr: 'DPHL / जिल्हा रुग्णालय — Anti-HAV/HEV IgM + LFT + पिण्याच्या पाण्याचे नमुने',
    },
  },
  'Suspected Typhoid': {
    syndrome: 'waterborne',
    disease: {
      en: 'Suspected Enteric Fever (Typhoid)',
      hi: 'संदिग्ध टाइफाइड (आंत्र ज्वर)',
      mr: 'संशयित टायफॉइड (विषमज्वर)',
    },
    pathogen: {
      en: 'Salmonella enterica serotype Typhi / Paratyphi — confirm via blood culture (preferred over Widal)',
      hi: 'Salmonella Typhi / Paratyphi — ब्लड कल्चर से पुष्टि करें (केवल विडाल पर निर्भर न रहें)',
      mr: 'Salmonella Typhi / Paratyphi — ब्लड कल्चरद्वारे पुष्टी करा',
    },
    labPathway: {
      en: 'DPHL / District Hospital — blood culture + AST + water source sanitation audit',
      hi: 'DPHL / जिला अस्पताल — ब्लड कल्चर, AST एवं जल स्रोत स्वच्छता जांच',
      mr: 'DPHL / जिल्हा रुग्णालय — ब्लड कल्चर, AST व जलस्रोत तपासणी',
    },
  },
  Dengue: {
    syndrome: 'vector',
    disease: {
      en: 'Dengue',
      hi: 'डेंगू',
      mr: 'डेंग्यू',
    },
    pathogen: {
      en: 'Dengue Virus (DENV 1–4; Aedes aegypti vector) — confirm via NS1 antigen (Day 1–5) or IgM MAC-ELISA (Day 5+)',
      hi: 'डेंगू विषाणु (DENV 1–4; एडीज मच्छर वाहक) — NS1 (1–5 दिन) या IgM MAC-ELISA (5+ दिन) से पुष्टि करें',
      mr: 'डेंग्यू विषाणू (DENV 1–4; एडिस इजिप्ती डास) — NS1 अँटीजन किंवा IgM MAC-ELISA द्वारे पुष्टी करा',
    },
    labPathway: {
      en: 'Sentinel Surveillance Hospital (SSH) / DPHL — NS1 ELISA / Dengue IgM MAC-ELISA',
      hi: 'सेंटिनल निगरानी अस्पताल (SSH) / DPHL — NS1 / डेंगू IgM MAC-ELISA',
      mr: 'सेंटिनेल सर्व्हेलन्स हॉस्पिटल (SSH) / DPHL — NS1 / डेंग्यू IgM MAC-ELISA',
    },
  },
  Chikungunya: {
    syndrome: 'vector',
    disease: {
      en: 'Chikungunya',
      hi: 'चिकनगुनिया',
      mr: 'चिकनगुनिया',
    },
    pathogen: {
      en: 'Chikungunya Virus (CHIKV; Aedes vector) — confirm via Chikungunya IgM ELISA or RT-PCR',
      hi: 'चिकनगुनिया विषाणु (CHIKV; एडीज मच्छर वाहक) — IgM ELISA या RT-PCR से पुष्टि करें',
      mr: 'चिकनगुनिया विषाणू (CHIKV; एडिस डास वाहक) — IgM ELISA किंवा RT-PCR ने पुष्टी करा',
    },
    labPathway: {
      en: 'SSH / VRDL — serum Chikungunya IgM ELISA or RT-PCR + Aedes larval index survey',
      hi: 'SSH / VRDL — सीरम IgM ELISA / RT-PCR एवं एडीज लार्वा सर्वेक्षण',
      mr: 'SSH / VRDL — सिरम IgM ELISA / RT-PCR आणि एडिस अळी सर्वेक्षण',
    },
  },
  Malaria: {
    syndrome: 'vector',
    disease: {
      en: 'Malaria',
      hi: 'मलेरिया',
      mr: 'मलेरिया (हिवताप)',
    },
    pathogen: {
      en: 'Plasmodium vivax / Plasmodium falciparum (Anopheles vector) — confirm via microscopy blood smear & bivalent RDT',
      hi: 'Plasmodium vivax / P. falciparum (एनोफिलीज मच्छर) — रक्त स्लाइड माइक्रोस्कोपी व RDT से पुष्टि करें',
      mr: 'Plasmodium vivax / P. falciparum (अ‍ॅनोफिलिस डास) — रक्त नमुना स्लाइड तपासणी व RDT ने पुष्टी करा',
    },
    labPathway: {
      en: 'PHC / NCVBDC District Malaria Office — thick & thin blood smear + bivalent RDT + radical treatment check',
      hi: 'PHC / जिला मलेरिया कार्यालय — मोटी/पतली रक्त स्लाइड + RDT + पूर्ण उपचार',
      mr: 'PHC / जिल्हा हिवताप कार्यालय — रक्त स्लाइड तपासणी + RDT + समूळ उपचार',
    },
  },
  'Malaria (P. falciparum & P. vivax)': {
    syndrome: 'vector',
    disease: {
      en: 'Mixed Malaria (P. falciparum & P. vivax)',
      hi: 'मिश्रित मलेरिया (P. falciparum एवं P. vivax)',
      mr: 'मिश्र हिवताप (P. falciparum आणि P. vivax)',
    },
    pathogen: {
      en: 'Dual Plasmodium falciparum + P. vivax infection — confirm species & G6PD safety per NCVBDC drug policy',
      hi: 'P. falciparum और P. vivax मिश्रित संक्रमण — NCVBDC प्रोटोकॉल अनुसार प्रजाति पुष्टि व उपचार करें',
      mr: 'P. falciparum व P. vivax मिश्र संसर्ग — NCVBDC मार्गदर्शक तत्त्वांनुसार प्रजाती पुष्टी व उपचार करा',
    },
    labPathway: {
      en: 'PHC / NCVBDC Lab — Giemsa blood smear + ACT & primaquine follow-up per NCVBDC protocol',
      hi: 'PHC / NCVBDC लैब — गिम्सा रक्त स्लाइड + ACT एवं प्राइमाक्विन फॉलो-अप',
      mr: 'PHC / NCVBDC लॅब — जिम्सा रक्त स्लाइड + ACT व प्रायमाक्विन उपचार निरीक्षण',
    },
  },
  'Zika Virus': {
    syndrome: 'vector',
    disease: {
      en: 'Zika Virus Disease',
      hi: 'जीका वायरस रोग',
      mr: 'झिका विषाणू आजार',
    },
    pathogen: {
      en: 'Zika Virus (Flavivirus; Aedes vector) — confirm via RT-PCR at VRDL/NIV & prioritize ANC maternal follow-up',
      hi: 'जीका वायरस (एडीज वाहक) — VRDL/NIV में RT-PCR से पुष्टि एवं गर्भवती महिलाओं की विशेष निगरानी करें',
      mr: 'झिका विषाणू (एडिस वाहक) — VRDL/NIV मध्ये RT-PCR ने पुष्टी व गरोदर महिलांची विशेष नोंद ठेवा',
    },
    labPathway: {
      en: 'ICMR-VRDL / NIV Pune — serum & urine Zika RT-PCR + Aedes house-to-house larval elimination',
      hi: 'ICMR-VRDL / NIV पुणे — सीरम व यूरिन Zika RT-PCR + मच्छर लार्वा उन्मूलन',
      mr: 'ICMR-VRDL / NIV पुणे — सिरम व युरीन झिका RT-PCR + डास अळी नाशक मोहीम',
    },
  },
  Measles: {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Measles',
      hi: 'खसरा (मीजल्स)',
      mr: 'गोवर (Measles)',
    },
    pathogen: {
      en: 'Measles Morbillivirus — confirm via serum Measles IgM ELISA / throat swab PCR & review MR1/MR2 coverage',
      hi: 'खसरा मॉर्बिलीवायरस — सीरम IgM ELISA / थ्रोट स्वैब PCR एवं MR1/MR2 टीकाकरण स्थिति की जांच करें',
      mr: 'गोवर मॉर्बिलीव्हायरस — सिरम IgM ELISA / थ्रोट स्वॅब PCR व MR1/MR2 लसीकरण तपासणी करा',
    },
    labPathway: {
      en: 'WHO-NPSP / ICMR-VRDL — serum Measles/Rubella IgM ELISA + throat swab + Vitamin A supplementation',
      hi: 'WHO-NPSP / ICMR-VRDL — सीरम IgM ELISA + गले का स्वैब + विटामिन A पूरक',
      mr: 'WHO-NPSP / ICMR-VRDL — सिरम IgM ELISA + घशाचा स्वॅब + व्हिटॅमिन A पूरक डोस',
    },
  },
  Rubella: {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Rubella',
      hi: 'रूबेला (जर्मन खसरा)',
      mr: 'रुबेला (जर्मन गोवर)',
    },
    pathogen: {
      en: 'Rubella Virus (critical congenital rubella risk in early pregnancy) — confirm via Rubella IgM ELISA',
      hi: 'रूबेला विषाणु (गर्भावस्था में CRS जोखिम) — सीरम IgM ELISA से पुष्टि एवं गर्भवती संपर्कों की जांच करें',
      mr: 'रुबेला विषाणू (गरोदरपणात CRS चा धोका) — सिरम IgM ELISA चाचणी व गरोदर संपर्कांची तपासणी करा',
    },
    labPathway: {
      en: 'WHO-NPSP / VRDL — serum Rubella/Measles IgM ELISA + pregnant contact screening',
      hi: 'WHO-NPSP / VRDL — सीरम रूबेला/खसरा IgM ELISA + गर्भवती संपर्क जांच',
      mr: 'WHO-NPSP / VRDL — सिरम रुबेला/गोवर IgM ELISA + गरोदर महिला तपासणी',
    },
  },
  Chickenpox: {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Chickenpox (Varicella)',
      hi: 'चेचक / छोटी माता (चिकनपॉक्स)',
      mr: 'कांजिण्या (चिकनपॉक्स / व्हेरिसेला)',
    },
    pathogen: {
      en: 'Varicella-Zoster Virus (VZV) — confirm atypical/severe clusters via VZV IgM ELISA or vesicular fluid PCR',
      hi: 'वैरिसेला-जोस्टर विषाणु (VZV) — क्लिनिकल पहचान एवं आवश्यक होने पर VZV IgM ELISA / PCR कराएं',
      mr: 'व्हेरिसेला-झोस्टर विषाणू (VZV) — वैद्यकीय तपासणी व गरजेनुसार VZV IgM ELISA / PCR करा',
    },
    labPathway: {
      en: 'DPHL / VRDL — vesicular fluid PCR / serum VZV IgM + school/hostel isolation advisory',
      hi: 'DPHL / VRDL — सीरम VZV IgM + स्कूल/छात्रावास आइसोलेशन एवं निगरानी',
      mr: 'DPHL / VRDL — सिरम VZV IgM + शाळा/वसतिगृह विलगीकरण व लक्षण तपासणी',
    },
  },
  'Chickenpox & Rubella': {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Co-circulating Chickenpox & Rubella',
      hi: 'सह-प्रसारित चिकनपॉक्स एवं रूबेला',
      mr: 'संयुक्त कांजिण्या आणि रुबेला उद्रेक',
    },
    pathogen: {
      en: 'Co-circulating Varicella-Zoster Virus + Rubella Virus — run paired VZV & Measles/Rubella IgM serology',
      hi: 'वैरिसेला-जोस्टर एवं रूबेला विषाणु — दोनों के लिए युग्मित IgM सीरोलॉजी परीक्षण आवश्यक',
      mr: 'व्हेरिसेला-झोस्टर व रुबेला विषाणू — दोन्हीसाठी संलग्न IgM रक्त चाचण्या आवश्यक',
    },
    labPathway: {
      en: 'WHO-NPSP / VRDL — paired VZV IgM + Rubella/Measles IgM + MR vaccine coverage review',
      hi: 'WHO-NPSP / VRDL — युग्मित VZV व रूबेला IgM परीक्षण + MR टीकाकरण समीक्षा',
      mr: 'WHO-NPSP / VRDL — संलग्न VZV व रुबेला IgM चाचणी + MR लसीकरण आढावा',
    },
  },
  Mumps: {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Mumps',
      hi: 'गलसुआ (मम्प्स)',
      mr: 'गालफुगी (मम्प्स)',
    },
    pathogen: {
      en: 'Mumps Virus (Paramyxovirus; droplet spread) — confirm via Mumps IgM ELISA / buccal swab RT-PCR',
      hi: 'मम्प्स विषाणु (ड्रॉपलेट प्रसार) — Mumps IgM ELISA या बकल स्वैब RT-PCR से पुष्टि करें',
      mr: 'मम्प्स विषाणू (थुंकीच्या तुषारातून प्रसार) — Mumps IgM ELISA किंवा बकल स्वॅब RT-PCR करा',
    },
    labPathway: {
      en: 'DPHL / VRDL — serum Mumps IgM ELISA + school/paediatric complication monitoring',
      hi: 'DPHL / VRDL — सीरम Mumps IgM ELISA + स्कूल आइसोलेशन एवं जटिलता निगरानी',
      mr: 'DPHL / VRDL — सिरम Mumps IgM ELISA + शाळा विलगीकरण व गुंतागुंत निरीक्षण',
    },
  },
  'Fever with Rash': {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Fever with Rash Syndrome',
      hi: 'दाने के साथ बुखार (Fever with Rash)',
      mr: 'पुरळ व ताप सिंड्रोम (Fever with Rash)',
    },
    pathogen: {
      en: 'Differential: Measles, Rubella, Varicella, or Dengue — test Measles/Rubella IgM ELISA per WHO-NPSP surveillance protocol',
      hi: 'संभावित अंतर: खसरा, रूबेला, चिकनपॉक्स या डेंगू — WHO-NPSP मानक अनुसार IgM पैनल जांच कराएं',
      mr: 'संभाव्य निदान: गोवर, रुबेला, कांजिण्या किंवा डेंग्यू — WHO-NPSP मानकानुसार IgM पॅनेल तपासणी करा',
    },
    labPathway: {
      en: 'WHO-NPSP / VRDL — serum Measles & Rubella IgM + throat swab + active household fever search',
      hi: 'WHO-NPSP / VRDL — खसरा व रूबेला IgM + गले का स्वैब + घर-घर बुखार सर्वेक्षण',
      mr: 'WHO-NPSP / VRDL — गोवर व रुबेला IgM + घशाचा स्वॅब + घरोघरी ताप सर्व्हेक्षण',
    },
  },
  Pertussis: {
    syndrome: 'vpd_rash',
    disease: {
      en: 'Pertussis (Whooping Cough)',
      hi: 'काली खांसी (पर्टुसिस)',
      mr: 'डांग्या खोकला (पर्टुसिस)',
    },
    pathogen: {
      en: 'Bordetella pertussis — confirm via nasopharyngeal swab PCR / culture & verify DPT/Pentavalent coverage',
      hi: 'Bordetella pertussis — नेसोफैरिंजियल स्वैब PCR/कल्चर कराएं व DPT/पेंटावेलेंट टीकाकरण जांचें',
      mr: 'Bordetella pertussis — नासोफॅरिंजियल स्वॅब PCR/कल्चर करा व DPT/पेंटाव्हॅलेंट लसीकरण तपासा',
    },
    labPathway: {
      en: 'VRDL / Medical College Lab — nasopharyngeal swab PCR + infant/household chemoprophylaxis review',
      hi: 'VRDL / मेडिकल कॉलेज लैब — नेसोफैरिंजियल स्वैब PCR + शिशु व संपर्क जांच',
      mr: 'VRDL / वैद्यकीय महाविद्यालय लॅब — नासोफॅरिंजियल स्वॅब PCR + बालके व संपर्क तपासणी',
    },
  },
  'Nipah Virus': {
    syndrome: 'high_consequence',
    disease: {
      en: 'Nipah Virus Disease (Priority Alert)',
      hi: 'निपाह वायरस रोग (उच्च-प्राथमिकता अलर्ट)',
      mr: 'निपाह विषाणू आजार (अति-तात्काळ इशारा)',
    },
    pathogen: {
      en: 'Nipah Virus (Henipavirus; BSL-4 pathogen) — strict barrier IPC & urgent BSL-3/4 confirmation at ICMR-NIV Pune / VRDL',
      hi: 'निपाह वायरस (BSL-4 उच्च जोखिम रोगजनक) — कड़ा अस्पताल संक्रमण नियंत्रण (IPC) एवं NIV पुणे में पुष्टि अनिवार्य',
      mr: 'निपाह विषाणू (BSL-4 अतिधोकादायक रोगजनक) — कठोर रुग्णालय संसर्ग नियंत्रण (IPC) व NIV पुणे येथे तात्काळ तपासणी',
    },
    labPathway: {
      en: 'ICMR-NIV Pune / Designated BSL-3 Mobile VRDL — throat swab, blood, CSF/urine RT-PCR & IgM ELISA under triple-packaging biosafety',
      hi: 'ICMR-NIV पुणे / नामित BSL-3 VRDL — ट्रिपल-पैकेजिंग बायोसेफ्टी के साथ थ्रोट स्वैब व रक्त RT-PCR',
      mr: 'ICMR-NIV पुणे / BSL-3 VRDL — ट्रिपल-पॅकेजिंग जैवसुरक्षेसह घशाचा स्वॅब व रक्त RT-PCR',
    },
  },
  'Crimean-Congo Haemorrhagic Fever': {
    syndrome: 'high_consequence',
    disease: {
      en: 'Crimean-Congo Haemorrhagic Fever (CCHF)',
      hi: 'क्रीमियन-कांगो रक्तस्रावी बुखार (CCHF)',
      mr: 'क्रिमियन-काँगो हेमोरेजिक फिव्हर (CCHF)',
    },
    pathogen: {
      en: 'CCHF Nairovirus (Hyalomma tick / livestock contact) — confirm at NIV Pune & initiate One Health tick-control response',
      hi: 'CCHF नायरोवायरस (पशु किलनी/रक्त संपर्क) — NIV पुणे से पुष्टि व पशुपालन विभाग संग वन-हेल्थ नियंत्रण करें',
      mr: 'CCHF नायरोव्हायरस (जनावरांवरील गोचीड/रक्त संपर्क) — NIV पुणे येथे पुष्टी व पशुसंवर्धन विभागासह वन-हेल्थ मोहीम',
    },
    labPathway: {
      en: 'ICMR-NIV Pune + Animal Husbandry Department — human serum RT-PCR/IgM + livestock/tick CCHF screening & anti-tick spray',
      hi: 'ICMR-NIV पुणे + पशुपालन विभाग — मानव सीरम RT-PCR/IgM + पशु/किलनी जांच व छिड़काव',
      mr: 'ICMR-NIV पुणे + पशुसंवर्धन विभाग — मानवी सिरम RT-PCR/IgM + जनावरे व गोचीड तपासणी/फवारणी',
    },
  },
  'Mpox (Clade I)': {
    syndrome: 'high_consequence',
    disease: {
      en: 'Mpox (Clade I — High-Consequence Alert)',
      hi: 'एमपॉक्स (क्लेड I — उच्च सतर्कता अलर्ट)',
      mr: 'एमपॉक्स (क्लेड I — उच्च दक्षता इशारा)',
    },
    pathogen: {
      en: 'Monkeypox Virus (MPXV Clade I) — strict isolation, lesion swab PCR at NIV/VRDL, & structured 21-day contact monitoring',
      hi: 'मंकीपॉक्स वायरस (MPXV क्लेड I) — कड़ा आइसोलेशन, घाव स्वैब PCR एवं 21-दिवसीय संपर्क निगरानी',
      mr: 'मंकीपॉक्स विषाणू (MPXV क्लेड I) — कठोर विलगीकरण, जखमेचा स्वॅब PCR व २१ दिवसांची संपर्क तपासणी',
    },
    labPathway: {
      en: 'ICMR-NIV Pune / Designated VRDL — lesion fluid/roof/oropharyngeal swab MPXV clade-specific PCR',
      hi: 'ICMR-NIV पुणे / नामित VRDL — घाव/ग्रसनी स्वैब MPXV क्लेड-विशिष्ट PCR',
      mr: 'ICMR-NIV पुणे / VRDL — जखमेचा व घशाचा स्वॅब MPXV क्लेड-विशिष्ट PCR',
    },
  },
  'Mpox (Clade II)': {
    syndrome: 'high_consequence',
    disease: {
      en: 'Mpox (Clade II)',
      hi: 'एमपॉक्स (क्लेड II)',
      mr: 'एमपॉक्स (क्लेड II)',
    },
    pathogen: {
      en: 'Monkeypox Virus (MPXV Clade II) — clinical isolation, lesion swab PCR confirmation, & 21-day contact follow-up',
      hi: 'मंकीपॉक्स वायरस (MPXV क्लेड II) — क्लिनिकल आइसोलेशन, घाव स्वैब PCR एवं 21-दिवसीय संपर्क निगरानी',
      mr: 'मंकीपॉक्स विषाणू (MPXV क्लेड II) — वैद्यकीय विलगीकरण, स्वॅब PCR पुष्टी व २१ दिवसांचा संपर्क पाठपुरावा',
    },
    labPathway: {
      en: 'ICMR-VRDL / NIV — lesion crust/swab & serum MPXV PCR under NCDC Mpox guidelines',
      hi: 'ICMR-VRDL / NIV — NCDC दिशानिर्देशानुसार घाव स्वैब MPXV PCR',
      mr: 'ICMR-VRDL / NIV — NCDC मार्गदर्शक तत्त्वांनुसार स्वॅब MPXV PCR',
    },
  },
  'Human Rabies': {
    syndrome: 'high_consequence',
    disease: {
      en: 'Human Rabies',
      hi: 'मानव रेबीज (अलर्क रोग)',
      mr: 'मानवी रेबीज',
    },
    pathogen: {
      en: 'Rabies Lyssavirus (fatal zoonotic encephalitis) — urgent One Health canine bite investigation, ARV/RIG post-exposure audit',
      hi: 'रेबीज लायसावायरस — तत्काल डॉग-बाइट/पशु जांच एवं क्षेत्र में ARV/RIG टीकाकरण उपलब्धता सुनिश्चित करें',
      mr: 'रेबीज लायसाव्हायरस — तात्काळ श्वानदंश/प्राणी तपासणी आणि परिसरात ARV/RIG लस साठा व संपर्क उपचार तपासा',
    },
    labPathway: {
      en: 'NCDC / Municipal Veterinary + NRCP — contact bite-exposure audit, ARV/RIG stock verification & Animal Birth Control linkage',
      hi: 'NCDC / पशु चिकित्सा एवं NRCP — संपर्क जोखिम ऑडिट, ARV/RIG स्टॉक सत्यापन एवं पशु निगरानी',
      mr: 'NCDC / पशुवैद्यकीय विभाग व NRCP — संपर्क चावा तपासणी, ARV/RIG साठा पडताळणी व श्वान नियंत्रण समन्वय',
    },
  },
  'Meningococcal Meningitis': {
    syndrome: 'high_consequence',
    disease: {
      en: 'Meningococcal Meningitis',
      hi: 'मेनिंगोकोकल मेनिन्जाइटिस (मस्तिष्क ज्वर)',
      mr: 'मेनिंगोकोकल मेनिंजायटिस (मेंदूज्वर)',
    },
    pathogen: {
      en: 'Neisseria meningitidis — urgent CSF/blood culture & PCR + immediate close-contact chemoprophylaxis under physician guidance',
      hi: 'Neisseria meningitidis — तत्काल CSF/रक्त जांच एवं चिकित्सक सलाह से निकट संपर्कों की रोकथाम (केमोप्रोफिलैक्सिस)',
      mr: 'Neisseria meningitidis — तात्काळ CSF/रक्त तपासणी व डॉक्टरांच्या सल्ल्याने निकट संपर्कांना प्रतिबंधात्मक औषधोपचार',
    },
    labPathway: {
      en: 'Medical College Microbiology / NCDC — CSF Gram stain, latex agglutination, blood culture & PCR',
      hi: 'मेडिकल कॉलेज माइक्रोबायोलॉजी / NCDC — CSF ग्राम स्टेन, ब्लड कल्चर एवं PCR',
      mr: 'वैद्यकीय महाविद्यालय सूक्ष्मजीवशास्त्र / NCDC — CSF ग्राम स्टेन, ब्लड कल्चर व PCR',
    },
  },
  Fever: {
    syndrome: 'febrile_other',
    disease: {
      en: 'Undifferentiated Acute Febrile Illness (Fever Cluster)',
      hi: 'अविभेदित तीव्र ज्वर (Fever Cluster)',
      mr: 'ताप उद्रेक (Acute Febrile Illness)',
    },
    pathogen: {
      en: 'Suspected multi-pathogen febrile etiology (Dengue, Malaria, Scrub Typhus, Leptospirosis, Enteric Fever) — run IDSP syndromic differential testing',
      hi: 'संभावित बहु-रोगजनक ज्वर (डेंगू, मलेरिया, स्क्रब टाइफस, लेप्टोस्पायरोसिस, टाइफाइड) — विभेदित लैब पैनल चलाएं',
      mr: 'संभाव्य विविध ताप रोगजनक (डेंग्यू, मलेरिया, स्क्रब टायफस, लेप्टोस्पायरोसिस, टायफॉइड) — एकत्रित लॅब चाचणी करा',
    },
    labPathway: {
      en: 'DPHL / PHC — Malaria RDT/smear + Dengue NS1/IgM + Scrub Typhus/Lepto IgM + blood culture',
      hi: 'DPHL / PHC — मलेरिया स्लाइड/RDT + डेंगू NS1/IgM + स्क्रब टाइफस/लेप्टो IgM + ब्लड कल्चर',
      mr: 'DPHL / PHC — मलेरिया स्लाइड/RDT + डेंग्यू NS1/IgM + स्क्रब टायफस/लेप्टो IgM + ब्लड कल्चर',
    },
  },
};

const SYNDROME_LABELS: Record<SyndromeCategory, LocalizedStrings> = {
  waterborne: {
    en: 'Water, Food & Sanitation (WASH)',
    hi: 'जल, भोजन एवं स्वच्छता (WASH)',
    mr: 'पाणी, अन्न व स्वच्छता (WASH)',
  },
  vector: {
    en: 'Vector-Borne & Entomological Surveillance',
    hi: 'वेक्टर-जनित एवं कीटवैज्ञानिक निगरानी',
    mr: 'कीटकजन्य आजार व डास सर्वेक्षण',
  },
  vpd_rash: {
    en: 'Vaccine-Preventable / Fever-with-Rash',
    hi: 'टीका-निवार्य एवं दानेदार ज्वर निगरानी',
    mr: 'लसीकरण-प्रतिबंधक व पुरळ-ताप निरीक्षण',
  },
  high_consequence: {
    en: 'High-Consequence Pathogen Escalation',
    hi: 'उच्च-जोखिम रोगजनक त्वरित नियंत्रण',
    mr: 'अति-तात्काळ उच्च-धोका रोगजनक प्रतिसाद',
  },
  febrile_other: {
    en: 'Acute Febrile Cluster Investigation',
    hi: 'तीव्र ज्वर क्लस्टर जांच',
    mr: 'तीव्र ताप उद्रेक तपासणी',
  },
};

const SYNDROME_CHECKLISTS: Record<
  SyndromeCategory,
  Array<{
    id: string;
    role: LocalizedStrings;
    title: LocalizedStrings;
    detail: LocalizedStrings;
  }>
> = {
  waterborne: [
    {
      id: 'line-list',
      role: { en: 'RRT / ANM', hi: 'RRT / ANM', mr: 'RRT / ANM' },
      title: {
        en: 'House-to-house active line-listing & hydration triage',
        hi: 'घर-घर सक्रिय केस खोज एवं ORS/हाइड्रेशन जांच',
        mr: 'घरोघरी सक्रिय रुग्ण शोध व ORS/जलसंजीवनी वाटप',
      },
      detail: {
        en: 'Record onset dates, age/sex, severe dehydration signs, and common water/food exposure; distribute ORS packets & zinc.',
        hi: 'लक्षण प्रारंभ तिथि, आयु, निर्जलीकरण और साझा जल/भोजन स्रोत दर्ज करें; ORS व जिंक वितरित करें।',
        mr: 'लक्षण सुरुवात दिनांक, वय, डिहायड्रेशन व सामायिक पाणी/अन्न स्रोत नोंदवा; ORS पॅकेट व झिंक द्या.',
      },
    },
    {
      id: 'water-test',
      role: { en: 'PHED / Sanitarian', hi: 'PHED / स्वच्छता टीम', mr: 'PHED / आरोग्य निरीक्षक' },
      title: {
        en: 'Test residual chlorine (OT) & collect H2S / coliform water samples',
        hi: 'पेयजल में अवशिष्ट क्लोरीन (OT) व H2S/कोलीफॉर्म सैंपल जांच',
        mr: 'पिण्याच्या पाण्यात उर्वरित क्लोरीन (OT) व H2S/कोलीफॉर्म नमुने तपासणी',
      },
      detail: {
        en: 'Inspect pipelines near drains for leaks or back-siphonage; prioritize acute bacteriological testing before attributing cause.',
        hi: 'नालों के पास पाइपलाइन रिसाव की जांच करें और तीव्र बैक्टीरियोलॉजिकल परीक्षण सुनिश्चित करें।',
        mr: 'गटारांजवळील पाईपलाईन गळती तपासा आणि जीवाणूजन्य जलप्रदूषण चाचणी प्राधान्याने करा.',
      },
    },
    {
      id: 'chlorinate',
      role: { en: 'Gram Panchayat / ULB', hi: 'पंचायत / नगर निकाय', mr: 'ग्रामपंचायत / नगरपरिषद' },
      title: {
        en: 'Chlorinate overhead tanks & arrange safe alternate water',
        hi: 'टंकियों का क्लोरीनीकरण एवं सुरक्षित वैकल्पिक पेयजल आपूर्ति',
        mr: 'पाण्याच्या टाक्यांचे क्लोरिनेशन व सुरक्षित पर्यायी पाणीपुरवठा',
      },
      detail: {
        en: 'Verify safe free residual chlorine (0.2–0.5 mg/L at tail-end) and halt use of contaminated borewells/tanks.',
        hi: 'अंतिम छोर पर 0.2–0.5 mg/L मुक्त क्लोरीन सुनिश्चित करें और दूषित स्रोतों का उपयोग रोकें।',
        mr: 'शेवटच्या टोकापर्यंत ०.२–०.५ mg/L क्लोरीन राखा व दूषित स्रोतांचा वापर तात्काळ थांबवा.',
      },
    },
    {
      id: 'stool-lab',
      role: { en: 'MO / DPHL', hi: 'चिकित्सा अधिकारी / DPHL', mr: 'वैद्यकीय अधिकारी / DPHL' },
      title: {
        en: 'Refer stool/rectal swabs to DPHL for pathogen confirmation',
        hi: 'रोगजनक पुष्टि हेतु मल/रेक्टल स्वैब DPHL भेजें',
        mr: 'निदानासाठी स्टूल/रेक्टल स्वॅब नमुने DPHL ला पाठवा',
      },
      detail: {
        en: 'Use Cary-Blair medium for suspected cholera/bacterial clusters before starting empiric antibiotics where clinically safe.',
        hi: 'संदिग्ध हैजा/जीवाणु प्रकोप में केरी-ब्लेयर माध्यम में नमूने भेजें।',
        mr: 'संशयित कॉलरा/जीवाणू उद्रेकात कॅरी-ब्लेअर माध्यमातून नमुने पाठवा.',
      },
    },
    {
      id: 'wash-iec',
      role: { en: 'ASHA / IEC', hi: 'आशा / समुदाय टीम', mr: 'आशा / आरोग्य सेवक' },
      title: {
        en: 'Issue boiled-water, handwashing & safe food-handling advisories',
        hi: 'उबला पानी, हाथ धोने और सुरक्षित भोजन की सामुदायिक सलाह',
        mr: 'उकळलेले पाणी, हात धुणे व सुरक्षित अन्नाबाबत जनजागृती',
      },
      detail: {
        en: 'Instruct households to boil or chlorinate drinking water and seek immediate PHC care for persistent vomiting or lethargy.',
        hi: 'परिवारों को पानी उबालकर पीने और गंभीर निर्जलीकरण पर तुरंत PHC जाने की सलाह दें।',
        mr: 'नागरिकांना पाणी उकळून पिण्याचे व उलट्या/सुस्ती असल्यास त्वरित PHC मध्ये जाण्याचे आवाहन करा.',
      },
    },
  ],
  vector: [
    {
      id: 'fever-survey',
      role: { en: 'RRT / MPW', hi: 'RRT / MPW', mr: 'RRT / MPW' },
      title: {
        en: 'Active fever line-listing & platelet/warning-sign screening',
        hi: 'सक्रिय बुखार सर्वेक्षण एवं खतरे के लक्षणों की जांच',
        mr: 'सक्रिय ताप सर्व्हेक्षण व धोक्याच्या लक्षणांची तपासणी',
      },
      detail: {
        en: 'Screen all febrile households within 400m index radius; flag warning signs (persistent vomiting, mucosal bleed, abdominal pain).',
        hi: 'प्रभावित क्षेत्र के 400 मीटर दायरे में बुखार के मामले खोजें और गंभीर चेतावनी लक्षण तुरंत रेफर करें।',
        mr: 'प्रभावित क्षेत्राच्या ४०० मीटर परिघात तापाचे रुग्ण शोधा आणि गंभीर लक्षणे आढळल्यास त्वरित संदर्भित करा.',
      },
    },
    {
      id: 'larval-index',
      role: { en: 'Entomology / VBD', hi: 'कीटविज्ञान / VBD टीम', mr: 'कीटकशास्त्र / हिवताप विभाग' },
      title: {
        en: 'Measure House, Container & Breteau indices (HI / CI / BI)',
        hi: 'हाउस, कंटेनर और ब्रेटो इंडेक्स (HI / CI / BI) का आकलन',
        mr: 'हाऊस, कंटेनर व ब्रेटो निर्देशांक (HI / CI / BI) मोजणी',
      },
      detail: {
        en: 'Inspect coolers, tires, sumps, overhead tanks, and construction sites for Aedes or Anopheles larvae.',
        hi: 'कूलर, टायर, पानी की टंकियों व निर्माण स्थलों में मच्छर लार्वा की सघन जांच करें।',
        mr: 'कुलर, टायर, पाण्याच्या टाक्या व बांधकाम ठिकाणी डासांच्या अळ्यांची तपासणी करा.',
      },
    },
    {
      id: 'source-reduction',
      role: { en: 'Sanitation / ULB', hi: 'स्वच्छता / नगर निगम', mr: 'स्वच्छता / स्थानिक स्वराज्य' },
      title: {
        en: 'Eliminate breeding containers & apply targeted larvicide',
        hi: 'प्रजनन स्थलों का उन्मूलन एवं लक्षित लार्वासाइड छिड़काव',
        mr: 'डास उत्पत्ती स्थाने नष्ट करणे व अळीनाशक फवारणी',
      },
      detail: {
        en: 'Empty stagnant containers first; use temephos/BTI per NCVBDC norms rather than relying on fogging alone.',
        hi: 'केवल फॉगिंग पर निर्भर न रहें — ठहरे पानी को खाली करें और NCVBDC मानक अनुसार लार्वासाइड डालें।',
        mr: 'फक्त धूर फवारणीवर अवलंबून न राहता साचलेले पाणी रिकामे करा व NCVBDC निकषांनुसार अळीनाशक वापरा.',
      },
    },
    {
      id: 'vbd-lab',
      role: { en: 'MO / SSH', hi: 'चिकित्सा अधिकारी / SSH', mr: 'वैद्यकीय अधिकारी / SSH' },
      title: {
        en: 'Refer samples for NS1 / IgM MAC-ELISA or malaria microscopy',
        hi: 'NS1 / IgM MAC-ELISA या मलेरिया स्लाइड पुष्टि हेतु नमूने भेजें',
        mr: 'NS1 / IgM MAC-ELISA किंवा मलेरिया स्लाइड तपासणीसाठी नमुने पाठवा',
      },
      detail: {
        en: 'Confirm pathogen before final classification and check severe case referral readiness at District Hospital.',
        hi: 'अंतिम वर्गीकरण से पहले लैब पुष्टि कराएं और जिला अस्पताल में प्लेटलेट/बेड तैयारी जांचें।',
        mr: 'अंतिम निदानापूर्वी प्रयोगशाळा पुष्टी करा आणि जिल्हा रुग्णालयातील उपचारांची सज्जता तपासा.',
      },
    },
    {
      id: 'vector-iec',
      role: { en: 'ASHA / Community', hi: 'आशा / समुदाय', mr: 'आशा / समुदाय' },
      title: {
        en: 'Enforce weekly dry-day, bed-net & full-sleeve protection',
        hi: 'साप्ताहिक ड्राई-डे, मच्छरदानी एवं पूरी बांह के कपड़ों की सलाह',
        mr: 'साप्ताहिक कोरडा दिवस, मच्छरदाणी व पूर्ण बाह्यांच्या कपड्यांची सूचना',
      },
      detail: {
        en: 'Advise avoiding self-medication with NSAIDs/aspirin in suspected dengue until evaluated by a doctor.',
        hi: 'संदिग्ध डेंगू में डॉक्टर की सलाह के बिना NSAIDs/एस्पिरिन न लेने की चेतावनी दें।',
        mr: 'संशयित डेंग्यूमध्ये डॉक्टरांच्या सल्ल्याशिवाय वेदनाशामक गोळ्या/एस्पिरिन न घेण्याबाबत सतर्क करा.',
      },
    },
  ],
  vpd_rash: [
    {
      id: 'rash-search',
      role: { en: 'RRT / ANM', hi: 'RRT / ANM', mr: 'RRT / ANM' },
      title: {
        en: 'Active fever-with-rash search & vaccination history audit',
        hi: 'सक्रिय दानेदार ज्वर खोज एवं टीकाकरण इतिहास जांच',
        mr: 'सक्रिय पुरळ-ताप शोध व लसीकरण नोंदी तपासणी',
      },
      detail: {
        en: 'Line-list school, hostel, and household contacts; record MR1/MR2 or DPT vaccination cards verbatim.',
        hi: 'स्कूल, छात्रावास और घरों में संपर्कों की सूची बनाएं और MR1/MR2 या DPT टीकाकरण कार्ड जांचें।',
        mr: 'शाळा, वसतिगृह व घरांतील रुग्णांची यादी करा; MR1/MR2 किंवा DPT लसीकरण कार्ड तपासा.',
      },
    },
    {
      id: 'vpd-lab',
      role: { en: 'MO / WHO-NPSP', hi: 'MO / WHO-NPSP', mr: 'MO / WHO-NPSP' },
      title: {
        en: 'Collect serum IgM ELISA & throat/nasopharyngeal swabs',
        hi: 'सीरम IgM ELISA एवं गले/नासिका स्वैब नमूने एकत्रित करें',
        mr: 'सिरम IgM ELISA व घशाचा/नाकाचा स्वॅब नमुना संकलित करा',
      },
      detail: {
        en: 'Ship cold-chain specimens to designated VRDL / WHO-NPSP reference lab to separate measles, rubella, VZV, or pertussis.',
        hi: 'खसरा, रूबेला या चिकनपॉक्स की सटीक पहचान हेतु कोल्ड-चेन में नमूने VRDL भेजें।',
        mr: 'गोवर, रुबेला किंवा कांजिण्या वेगळे ओळखण्यासाठी कोल्ड-चेनद्वारे नमुने VRDL ला पाठवा.',
      },
    },
    {
      id: 'vit-a-care',
      role: { en: 'PHC / MO', hi: 'PHC / चिकित्सा अधिकारी', mr: 'PHC / वैद्यकीय अधिकारी' },
      title: {
        en: 'Provide clinical assessment, Vitamin A (if measles) & nutrition check',
        hi: 'चिकित्सीय मूल्यांकन, विटामिन A (खसरा हेतु) एवं पोषण सहायता',
        mr: 'वैद्यकीय तपासणी, व्हिटॅमिन A (गोवरसाठी) व पोषण देखभाल',
      },
      detail: {
        en: 'Screen high-risk children for pneumonia, dehydration, or secondary infection under physician direction.',
        hi: 'बच्चों में निमोनिया, निर्जलीकरण या जटिलताओं की डॉक्टर द्वारा समय पर जांच सुनिश्चित करें।',
        mr: 'बालकांमध्ये न्यूमोनिया किंवा इतर गुंतागुंतीची लक्षणे वैद्यकीय अधिकाऱ्यांद्वारे तपासा.',
      },
    },
    {
      id: 'isolation-school',
      role: { en: 'School / Warden', hi: 'स्कूल / वार्डन', mr: 'शाळा / वसतिगृह प्रमुख' },
      title: {
        en: 'Implement respiratory/lesion isolation & inform pregnant contacts',
        hi: 'सुरक्षित आइसोलेशन एवं गर्भवती संपर्कों को तत्काल सतर्क करें',
        mr: 'सुरक्षित विलगीकरण लागू करा व गरोदर संपर्कांना सतर्क करा',
      },
      detail: {
        en: 'Advise staying home through the infectious window and refer pregnant contacts promptly in suspected rubella/VZV.',
        hi: 'संक्रामक अवधि तक घर पर आराम की सलाह दें और रूबेला/VZV संदेह में गर्भवती संपर्कों की जांच कराएं।',
        mr: 'संसर्गजन्य कालावधीत घरी विश्रांतीचा सल्ला द्या आणि रुबेला/VZV संशयात गरोदर महिलांची तपासणी करा.',
      },
    },
    {
      id: 'catchup-ri',
      role: { en: 'DIO / UIP Team', hi: 'DIO / टीकाकरण टीम', mr: 'DIO / लसीकरण पथक' },
      title: {
        en: 'Plan targeted immunization catch-up for unimmunized cohorts',
        hi: 'छूटे हुए बच्चों हेतु लक्षित टीकाकरण सत्र की योजना बनाएं',
        mr: 'लसीकरण राहिलेल्या बालकांसाठी विशेष लसीकरण सत्राचे नियोजन करा',
      },
      detail: {
        en: 'Coordinate with District Immunization Officer (DIO) before scheduling supplementary MR/DPT sessions.',
        hi: 'अतिरिक्त MR/DPT सत्र आयोजित करने से पहले जिला टीकाकरण अधिकारी (DIO) से समन्वय करें।',
        mr: 'पूरक MR/DPT सत्र घेण्यापूर्वी जिल्हा लसीकरण अधिकाऱ्यांशी (DIO) समन्वय साधा.',
      },
    },
  ],
  high_consequence: [
    {
      id: 'statutory-alert',
      role: { en: 'DSO / State SSU', hi: 'DSO / राज्य SSU', mr: 'DSO / राज्य SSU' },
      title: {
        en: 'Immediate statutory escalation to DSO, State Surveillance Unit & NCDC',
        hi: 'DSO, राज्य निगरानी इकाई (SSU) और NCDC को तत्काल रिपोर्टिंग',
        mr: 'DSO, राज्य सर्वेक्षण कक्ष (SSU) आणि NCDC ला तात्काळ कळवा',
      },
      detail: {
        en: 'Verify clinical narrative, mortality timeline, and index hospital isolation status immediately.',
        hi: 'क्लिनिकल विवरण, मृत्यु समयरेखा और इंडेक्स अस्पताल की आइसोलेशन स्थिति का तुरंत सत्यापन करें।',
        mr: 'रुग्णाचा वैद्यकीय तपशील, मृत्यूचा कालावधी आणि रुग्णालयातील विलगीकरण स्थितीची तात्काळ पडताळणी करा.',
      },
    },
    {
      id: 'barrier-ipc',
      role: { en: 'Hospital IPC Team', hi: 'अस्पताल IPC टीम', mr: 'रुग्णालय IPC पथक' },
      title: {
        en: 'Enforce strict barrier nursing, PPE & biomedical waste segregation',
        hi: 'सख्त बैरियर नर्सिंग, PPE किट और जैव-चिकित्सा अपशिष्ट नियंत्रण',
        mr: 'कठोर बॅरिअर नर्सिंग, PPE किट व जैव-वैद्यकीय कचरा व्यवस्थापन',
      },
      detail: {
        en: 'Protect healthcare workers and prevent hospital-acquired transmission during triage, sampling, or body handling.',
        hi: 'सैंपलिंग, उपचार और प्रबंधन के दौरान स्वास्थ्य कर्मियों में संक्रमण रोकथाम (HAI) सुनिश्चित करें।',
        mr: 'नमुने घेताना व उपचार करताना आरोग्य कर्मचाऱ्यांना संसर्ग (HAI) होऊ नये म्हणून कडक सुरक्षा पाळा.',
      },
    },
    {
      id: 'ref-biosafety',
      role: { en: 'VRDL / NIV', hi: 'VRDL / NIV पुणे', mr: 'VRDL / NIV पुणे' },
      title: {
        en: 'Dispatch triple-packaged confirmatory specimens to NIV Pune / VRDL',
        hi: 'ट्रिपल-पैकेजिंग के साथ NIV पुणे / नामित VRDL को नमूने भेजें',
        mr: 'ट्रिपल-पॅकेजिंगसह पुष्टीकरणासाठी नमुने NIV पुणे / VRDL ला पाठवा',
      },
      detail: {
        en: 'Follow BSL-3/4 specimen transport SOPs; never ship unsealed specimens via routine courier.',
        hi: 'बायोसेफ्टी मानकों के तहत ही रेफरेंस लैब को नमूने प्रेषित करें।',
        mr: 'जैवसुरक्षा मार्गदर्शक तत्त्वांनुसारच संदर्भ प्रयोगशाळेत नमुने पाठवा.',
      },
    },
    {
      id: 'contact-trace',
      role: { en: 'RRT Contact Team', hi: 'RRT संपर्क टीम', mr: 'RRT संपर्क पथक' },
      title: {
        en: 'Complete structured contact line-listing & daily symptom monitoring',
        hi: 'निकट संपर्कों की पूर्ण सूची एवं दैनिक लक्षण निगरानी शुरू करें',
        mr: 'निकट संपर्कांची संपूर्ण यादी व दैनंदिन लक्षण निरीक्षण सुरू करा',
      },
      detail: {
        en: 'Track asymptomatic and symptomatic contacts (e.g., 21-day window for Nipah/Mpox, or bite/chemoprophylaxis roster for Rabies/Meningococcal).',
        hi: 'सभी उच्च/निम्न जोखिम संपर्कों (जैसे 21-दिन की निगरानी या ARV/प्रोफिलैक्सिस स्थिति) का दैनिक रिकॉर्ड रखें।',
        mr: 'सर्व उच्च व कमी धोका असलेल्या संपर्कांची (उदा. २१ दिवस निरीक्षण किंवा ARV/प्रतिबंधात्मक उपचार) रोज नोंद घ्या.',
      },
    },
    {
      id: 'one-health',
      role: { en: 'One Health / Vet', hi: 'वन-हेल्थ / पशु विभाग', mr: 'वन-हेल्थ / पशुसंवर्धन' },
      title: {
        en: 'Coordinate One Health veterinary, tick/vector, or reservoir containment',
        hi: 'पशुपालन व नगर निकाय संग वन-हेल्थ स्रोत नियंत्रण समन्वय',
        mr: 'पशुसंवर्धन व स्थानिक यंत्रणांसोबत वन-हेल्थ नियंत्रण मोहीम राबवा',
      },
      detail: {
        en: 'Align animal serum/tick screening (CCHF), canine bite/ARV drives (Rabies), or fruit-bat/food precaution (Nipah) with district authorities.',
        hi: 'CCHF में पशु/किलनी जांच, रेबीज में श्वान टीकाकरण व निपाह में फल-चमगादड़ सुरक्षा कदम समन्वित करें।',
        mr: 'CCHF साठी जनावरे/गोचीड तपासणी, रेबीजसाठी श्वान लसीकरण व निपाहसाठी फळ-वटवाघूळ सुरक्षा उपाय समन्वयित करा.',
      },
    },
  ],
  febrile_other: [
    {
      id: 'active-fever',
      role: { en: 'RRT / ANM', hi: 'RRT / ANM', mr: 'RRT / ANM' },
      title: {
        en: 'Conduct active household fever search & clinical severity triage',
        hi: 'सक्रिय घर-घर बुखार खोज एवं गंभीर लक्षण ट्राइएज',
        mr: 'घरोघरी सक्रिय ताप शोध व गंभीर लक्षणांची वर्गवारी',
      },
      detail: {
        en: 'Document symptom profile (rash, arthralgia, jaundice, respiratory distress) and refer danger-sign patients.',
        hi: 'दाने, जोड़ों का दर्द, पीलिया या सांस की तकलीफ जैसे लक्षण दर्ज करें और गंभीर मरीजों को रेफर करें।',
        mr: 'पुरळ, सांधेदुखी, कावीळ किंवा श्वासोच्छ्वासाचा त्रास नोंदवून गंभीर रुग्णांना संदर्भित करा.',
      },
    },
    {
      id: 'diff-panel',
      role: { en: 'MO / DPHL', hi: 'MO / DPHL', mr: 'MO / DPHL' },
      title: {
        en: 'Collect paired serum & blood samples for IDSP fever differential panel',
        hi: 'IDSP बुखार विभेदित पैनल हेतु रक्त व सीरम नमूने भेजें',
        mr: 'IDSP ताप निदान पॅनेलसाठी रक्त व सिरम नमुने पाठवा',
      },
      detail: {
        en: 'Test for malaria, dengue, scrub typhus, leptospirosis, and enteric fever to isolate the causative agent.',
        hi: 'मलेरिया, डेंगू, स्क्रब टाइफस, लेप्टोस्पायरोसिस और टाइफाइड की जांच कर सटीक कारण पहचानें।',
        mr: 'मलेरिया, डेंग्यू, स्क्रब टायफस, लेप्टोस्पायरोसिस व टायफॉइड चाचणीद्वारे अचूक निदान करा.',
      },
    },
    {
      id: 'env-scan',
      role: { en: 'Sanitarian / VBD', hi: 'स्वच्छता / VBD', mr: 'आरोग्य निरीक्षक / VBD' },
      title: {
        en: 'Inspect both drinking water and peri-domestic vector habitats',
        hi: 'पेयजल स्रोतों और मच्छर प्रजनन स्थलों दोनों का निरीक्षण करें',
        mr: 'पिण्याचे पाणी आणि डास उत्पत्ती स्थाने दोन्हीची तपासणी करा',
      },
      detail: {
        en: 'Cover dual environmental pathways until laboratory confirmation identifies the exact etiology.',
        hi: 'लैब पुष्टि मिलने तक जल व वेक्टर दोनों पर्यावरणीय जोखिम मार्गों पर निवारक कार्रवाई करें।',
        mr: 'प्रयोगशाळा पुष्टी होईपर्यंत पाणी आणि डास या दोन्ही पर्यावरणीय मार्गांवर प्रतिबंधात्मक उपाय करा.',
      },
    },
    {
      id: 'case-mgmt',
      role: { en: 'PHC Team', hi: 'PHC टीम', mr: 'PHC पथक' },
      title: {
        en: 'Ensure symptomatic care, paracetamol/hydration & follow-up camp',
        hi: 'लक्षण आधारित उपचार, मेडिकल कैंप एवं दैनिक फॉलो-अप सुनिश्चित करें',
        mr: 'लक्षणांनुसार उपचार, आरोग्य शिबिर व दैनंदिन पाठपुरावा राखा',
      },
      detail: {
        en: 'Coordinate local medical camp deployment if case cluster expands across adjacent wards or villages.',
        hi: 'आसपास के वार्ड/गांवों में मामले बढ़ने पर स्थानीय मेडिकल कैंप की व्यवस्था करें।',
        mr: 'शेजारील वॉर्ड/गावांमध्ये रुग्णसंख्या वाढल्यास स्थानिक आरोग्य शिबिराचे आयोजन करा.',
      },
    },
  ],
};

const LANGUAGE_LABELS: Record<RrtLanguage, string> = {
  en: 'English (EN)',
  hi: 'हिन्दी (HI)',
  mr: 'मराठी (MR)',
};

const COMMUNITY_ADVISORIES: Record<SyndromeCategory, LocalizedStrings> = {
  waterborne: {
    en: 'Drink only boiled or chlorinated water, wash hands with soap before meals and after toilet use, eat freshly cooked food, and start ORS immediately if loose stools begin. Visit the nearest PHC if vomiting or drowsiness persists.',
    hi: 'केवल उबला या क्लोरीनयुक्त पानी पिएं, भोजन से पहले व शौच के बाद साबुन से हाथ धोएं, ताजा पका हुआ भोजन करें और दस्त शुरू होते ही तुरंत ORS घोल लें। लगातार उल्टी या सुस्ती होने पर तुरंत नजदीकी PHC जाएं।',
    mr: 'फक्त उकळलेले किंवा क्लोरीनयुक्त पाणी प्या, जेवणापूर्वी व शौचानंतर साबणाने हात स्वच्छ धुवा, ताजे शिजवलेले अन्न खा आणि जुलाब सुरू होताच तात्काळ ORS घ्या. सतत उलट्या किंवा सुस्ती आल्यास जवळच्या PHC मध्ये जा.',
  },
  vector: {
    en: 'Empty and scrub water storage containers, flower pots, and coolers once a week, sleep under mosquito nets, wear full-sleeved clothes, and visit a PHC promptly for fever testing. Avoid taking ibuprofen or aspirin without a doctor’s advice.',
    hi: 'सप्ताह में एक बार पानी की टंकियां, गमले व कूलर खाली कर सुखाएं (ड्राई-डे), मच्छरदानी का उपयोग करें, पूरी बांह के कपड़े पहनें और बुखार आने पर तुरंत नजदीकी PHC में जांच कराएं। बिना डॉक्टर सलाह एस्पिरिन/दर्द निवारक दवा न लें।',
    mr: 'आठवड्यातून एकदा पाण्याचे हौद, कुंड्या व कुलर रिकामे करून कोरडे करा, मच्छरदाणीचा वापर करा, पूर्ण बाह्यांचे कपडे घाला आणि ताप आल्यास त्वरित PHC मध्ये तपासणी करा. डॉक्टरांच्या सल्ल्याशिवाय वेदनाशामक गोळ्या घेऊ नका.',
  },
  vpd_rash: {
    en: 'Keep children with fever and rash resting separately at home, notify the ASHA/ANM or school teacher immediately, maintain good hydration and nutrition, and check immunization cards for missed MR or DPT doses at the nearest health centre.',
    hi: 'बुखार और शरीर पर दाने वाले बच्चों को घर पर अलग आराम दें, तुरंत आशा/ANM या स्कूल को सूचित करें, पर्याप्त तरल व पोषण दें और नजदीकी स्वास्थ्य केंद्र पर छूटे हुए खसरा-रूबेला (MR) या DPT टीकों की जांच कराएं।',
    mr: 'ताप आणि अंगावर पुरळ आलेल्या मुलांना घरी वेगळे विश्रांतीस ठेवा, तात्काळ आशा/ANM किंवा शाळेस कळवा, पुरेसा आहार व पाणी द्या आणि जवळच्या आरोग्य केंद्रात राहिलेल्या गोवर-रुबेला (MR) किंवा DPT लसींची तपासणी करा.',
  },
  high_consequence: {
    en: 'Report sudden severe fever, bleeding, neurological symptoms, or animal-bite exposure immediately to the district hospital or ASHA/ANM. Avoid unprotected contact with bodily fluids or sick livestock/ticks, and cooperate fully with RRT contact monitoring.',
    hi: 'अचानक तेज बुखार, रक्तस्राव, बेहोशी या पशु-दंश/संक्रमण की सूचना तुरंत नजदीकी अस्पताल या आशा/ANM को दें। बीमार पशुओं, किलनियों या शरीर के तरल पदार्थों के असुरक्षित संपर्क से बचें और RRT की संपर्क निगरानी में पूरा सहयोग करें।',
    mr: 'अचानक तीव्र ताप, रक्तस्राव, मेंदूची लक्षणे किंवा प्राणीदंश/संसर्गाची माहिती तात्काळ जिल्हा रुग्णालय किंवा आशा/ANM ला द्या. आजारी जनावरे, गोचीड किंवा रुग्णाच्या स्रावांच्या असुरक्षित संपर्कापासून दूर राहा आणि RRT तपासणीस पूर्ण सहकार्य करा.',
  },
  febrile_other: {
    en: 'Report cluster fevers promptly to the PHC/ASHA, drink safe boiled water, prevent mosquito breeding around homes, and complete prescribed lab tests rather than relying on unverified over-the-counter medicines.',
    hi: 'मोहल्ले या गांव में बुखार के मामले बढ़ने पर तुरंत PHC/आशा को बताएं, सुरक्षित पानी पिएं, घर के आसपास पानी न जमने दें और बिना जांच के दवा लेने के बजाय स्वास्थ्य केंद्र में परीक्षण कराएं।',
    mr: 'परिसरात तापाचे रुग्ण वाढल्यास तात्काळ PHC/आशा सेविकांना कळवा, सुरक्षित पाणी प्या, घराभोवती पाणी साचू देऊ नका आणि स्वतःच्या मनाने गोळ्या न घेता आरोग्य केंद्रात तपासणी करून घ्या.',
  },
};

export function getDiseaseProfile(disease: string): DiseaseProfile {
  return (
    DISEASE_PROFILES[disease] ?? {
      syndrome: 'febrile_other',
      disease: {
        en: disease,
        hi: disease,
        mr: disease,
      },
      pathogen: DISEASE_PROFILES.Fever.pathogen,
      labPathway: DISEASE_PROFILES.Fever.labPathway,
    }
  );
}

/**
 * Computes exact SMS segment count using GSM-7 (160/153) for ASCII English
 * and UCS-2 (70/67) whenever Devanagari / Unicode characters are present.
 */
export function calculateSmsSegments(text: string): {
  characters: number;
  encoding: 'GSM-7' | 'UCS-2';
  segments: number;
} {
  const len = text.length;
  // Detect non-ASCII Unicode (e.g., Devanagari Hindi/Marathi) -> UCS-2
  const isUnicode = /[^\x00-\x7F]/.test(text);
  const encoding: 'GSM-7' | 'UCS-2' = isUnicode ? 'UCS-2' : 'GSM-7';
  if (len === 0) {
    return { characters: 0, encoding, segments: 0 };
  }
  if (encoding === 'GSM-7') {
    const segments = len <= 160 ? 1 : Math.ceil(len / 153);
    return { characters: len, encoding, segments };
  }
  const segments = len <= 70 ? 1 : Math.ceil(len / 67);
  return { characters: len, encoding, segments };
}

function formatDateHonest(iso: string | null, isLate: boolean, lang: RrtLanguage): string {
  if (!iso) {
    if (lang === 'hi') {
      return isLate ? 'दर्ज नहीं (विलंबित तालिका में अनुपस्थित)' : 'दर्ज नहीं';
    }
    if (lang === 'mr') {
      return isLate ? 'नोंद नाही (उशिरा अहवाल तक्त्यात अनुपस्थित)' : 'नोंद नाही';
    }
    return isLate ? 'Not recorded (omitted in late-reported PDF table)' : 'Not recorded';
  }
  const [y, m, d] = iso.split('-');
  if (y && m && d) return `${d}-${m}-${y}`;
  return iso;
}

function formatCountLabel(val: number | null, lang: RrtLanguage): string {
  if (val === null || val === undefined) {
    if (lang === 'hi') return 'दर्ज नहीं';
    if (lang === 'mr') return 'नोंद नाही';
    return 'Not recorded';
  }
  return new Intl.NumberFormat('en-IN').format(val);
}

function pickGuidancePortal(disease: string, syndrome: SyndromeCategory): {
  agency: string;
  title: string;
  url: string;
} {
  const list = guidanceJson.governmentGuidance;
  const direct = list.find(g => g.diseases.includes(disease) && g.id !== 'GOV-NCDC-IDSP');
  if (direct) {
    return { agency: direct.agency, title: direct.title, url: direct.url };
  }
  const fallbackId =
    syndrome === 'waterborne'
      ? 'GOV-JJM-WASH'
      : syndrome === 'vector'
        ? 'GOV-NCVBDC-VBD'
        : syndrome === 'vpd_rash'
          ? 'GOV-NHM-GUIDELINES'
          : syndrome === 'high_consequence'
            ? 'GOV-ICMR-RESEARCH'
            : 'GOV-NCDC-IDSP';
  const found = list.find(g => g.id === fallbackId) ?? list[0];
  return { agency: found.agency, title: found.title, url: found.url };
}

export interface BuildRrtActionPackOptions {
  completedStepIds?: string[];
  officerNote?: string;
}

export function buildRrtActionPack(
  record: EnrichedOutbreakRecord,
  language: RrtLanguage = 'en',
  options: BuildRrtActionPackOptions = {}
): RrtActionPack {
  const profile = getDiseaseProfile(record.disease);
  const syndrome = profile.syndrome;
  const checklist = SYNDROME_CHECKLISTS[syndrome].map(step => ({
    id: step.id,
    roleTag: step.role[language],
    title: step.title[language],
    detail: step.detail[language],
  }));

  const completedSet = new Set(options.completedStepIds ?? []);
  const officerNote = options.officerNote?.trim() ?? '';

  const onsetDateDisplay = formatDateHonest(record.startDateIso, false, language);
  const reportingDateDisplay = formatDateHonest(
    record.reportingDateIso,
    record.isLateReported,
    language
  );
  const casesStr = formatCountLabel(record.cases, language);
  const deathsStr = formatCountLabel(record.deaths, language);
  const hasDeaths = (record.deaths ?? 0) > 0;

  const cardTitle =
    language === 'hi'
      ? 'जिला रैपिड रिस्पांस टीम (RRT) फील्ड एक्शन कार्ड'
      : language === 'mr'
        ? 'जिल्हा रॅपिड रिस्पांस टीम (RRT) फील्ड अ‍ॅक्शन कार्ड'
        : 'District Rapid Response Team (RRT) Field Action Card';

  const priorityBanner =
    language === 'hi'
      ? hasDeaths || record.severity === 'critical'
        ? `उच्च प्राथमिकता · स्कोर ${record.severityScore}/100 (व्युत्पन्न) · आधिकारिक स्थिति: ${record.status}`
        : `निगरानी प्राथमिकता · स्कोर ${record.severityScore}/100 (व्युत्पन्न) · आधिकारिक स्थिति: ${record.status}`
      : language === 'mr'
        ? hasDeaths || record.severity === 'critical'
          ? `अति-तात्काळ प्राधान्य · स्कोर ${record.severityScore}/100 (व्युत्पन्न) · अधिकृत स्थिती: ${record.status}`
          : `निरीक्षण प्राधान्य · स्कोर ${record.severityScore}/100 (व्युत्पन्न) · अधिकृत स्थिती: ${record.status}`
        : hasDeaths || record.severity === 'critical'
          ? `Urgent Priority · Derived Severity ${record.severityScore}/100 · Official Status: ${record.status}`
          : `Surveillance Priority · Derived Severity ${record.severityScore}/100 · Official Status: ${record.status}`;

  const observedNarrativeNote =
    language === 'hi'
      ? `IDSP सप्ताह ${record.weekNumber} (PDF पृ. ${record.sourcePageStart}) लैब सारांश: ${record.labSummary}. विवरण: ${record.comments}`
      : language === 'mr'
        ? `IDSP आठवडा ${record.weekNumber} (PDF पृ. ${record.sourcePageStart}) लॅब सारांश: ${record.labSummary}. तपशील: ${record.comments}`
        : `IDSP Week ${record.weekNumber} (PDF p.${record.sourcePageStart}) lab summary: ${record.labSummary}. Extract: ${record.comments}`;

  const limitationsNotice =
    language === 'hi'
      ? 'निर्णय-सहायता चेतावनी: यह कार्ड सत्यापित IDSP डेटा (सप्ताह 1–8) पर आधारित है और योग्य चिकित्सा/RRT अधिकारी का स्थान नहीं लेता। जनसंख्या हर (denominators) व अस्पताल बेड उपलब्ध नहीं हैं; अनुपस्थित रिपोर्ट तिथियों को null रखा गया है।'
      : language === 'mr'
        ? 'निर्णय-सहाय्य सूचना: हे कार्ड सत्यापित IDSP डेटावर (आठवडा १–८) आधारित आहे आणि पात्र वैद्यकीय/RRT अधिकाऱ्यांची जागा घेत नाही. लोकसंख्या प्रमाण (denominators) व रुग्णालय खाटा उपलब्ध नाहीत; नसलेल्या अहवाल तारखा रिक्त ठेवल्या आहेत.'
        : 'Decision-support notice: Grounded in verified IDSP 2026 Weeks 1–8 records; supports—never replaces—authorized District RRT & medical officers. Population denominators and bed capacities are unavailable; omitted reporting dates remain null.';

  const stepLinesWa = checklist
    .map((s, idx) => {
      const marker = completedSet.has(s.id) ? '[✓]' : `${idx + 1}.`;
      return `${marker} *${s.title}* (${s.roleTag})\n   ${s.detail}`;
    })
    .join('\n');

  const noteLineWa = officerNote
    ? language === 'hi'
      ? `\n*जिला/PHC अधिकारी टिप्पणी:* ${officerNote}\n`
      : language === 'mr'
        ? `\n*जिल्हा/PHC अधिकारी टीप:* ${officerNote}\n`
        : `\n*District / PHC Coordinator Note:* ${officerNote}\n`
    : '';

  const whatsappText =
    language === 'hi'
      ? [
          `*AarogyNet · जिला RRT एक्शन पैक*`,
          `*प्रकोप आईडी:* ${record.id} (IDSP सप्ताह ${record.weekNumber}, PDF पृ. ${record.sourcePageStart})`,
          `*जिला/राज्य:* ${record.district}, ${record.state}`,
          `*रोग:* ${profile.disease.hi}`,
          `*मामले / मृत्यु:* ${casesStr} मामले · ${deathsStr} मृत्यु | *स्थिति:* ${record.status}`,
          `*प्रारंभ / रिपोर्ट तिथि:* ${onsetDateDisplay} / ${reportingDateDisplay}`,
          ``,
          `*संभावित रोगजनक:* ${profile.pathogen.hi}`,
          `*लैब रेफरल:* ${profile.labPathway.hi}`,
          ``,
          `*तत्काल RRT फील्ड SOP:*`,
          stepLinesWa,
          noteLineWa.trimEnd(),
          ``,
          `*आशा / समुदाय सलाह:* ${COMMUNITY_ADVISORIES[syndrome].hi}`,
          ``,
          `_${limitationsNotice}_`,
        ]
          .filter(line => line !== undefined)
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
      : language === 'mr'
        ? [
            `*AarogyNet · जिल्हा RRT अ‍ॅक्शन पॅक*`,
            `*उद्रेक आयडी:* ${record.id} (IDSP आठवडा ${record.weekNumber}, PDF पृ. ${record.sourcePageStart})`,
            `*जिल्हा/राज्य:* ${record.district}, ${record.state}`,
            `*आजार:* ${profile.disease.mr}`,
            `*रुग्ण / मृत्यू:* ${casesStr} रुग्ण · ${deathsStr} मृत्यू | *स्थिती:* ${record.status}`,
            `*सुरुवात / अहवाल दिनांक:* ${onsetDateDisplay} / ${reportingDateDisplay}`,
            ``,
            `*संभाव्य रोगजनक:* ${profile.pathogen.mr}`,
            `*प्रयोगशाळा संदर्भ:* ${profile.labPathway.mr}`,
            ``,
            `*तात्कालिक RRT फील्ड SOP:*`,
            stepLinesWa,
            noteLineWa.trimEnd(),
            ``,
            `*आशा / समुदाय सूचना:* ${COMMUNITY_ADVISORIES[syndrome].mr}`,
            ``,
            `_${limitationsNotice}_`,
          ]
            .filter(line => line !== undefined)
            .join('\n')
            .replace(/\n{3,}/g, '\n\n')
        : [
            `*AarogyNet · District RRT Action Pack*`,
            `*Outbreak ID:* ${record.id} (IDSP Week ${record.weekNumber}, PDF p.${record.sourcePageStart})`,
            `*Location:* ${record.district}, ${record.state}`,
            `*Disease:* ${profile.disease.en}`,
            `*Burden:* ${casesStr} cases · ${deathsStr} deaths | *Status:* ${record.status}`,
            `*Onset / Reported:* ${onsetDateDisplay} / ${reportingDateDisplay}`,
            ``,
            `*Suspected Pathogen:* ${profile.pathogen.en}`,
            `*Lab Pathway:* ${profile.labPathway.en}`,
            ``,
            `*Immediate RRT Verification Checklist:*`,
            stepLinesWa,
            noteLineWa.trimEnd(),
            ``,
            `*Community / ASHA Advisory:* ${COMMUNITY_ADVISORIES[syndrome].en}`,
            ``,
            `_${limitationsNotice}_`,
          ]
            .filter(line => line !== undefined)
            .join('\n')
            .replace(/\n{3,}/g, '\n\n');

  const topStepsShort = checklist
    .slice(0, 2)
    .map(s => s.title)
    .join('; ');

  const smsText =
    language === 'hi'
      ? `RRT अलर्ट ${record.id}: ${record.disease} (${record.district}, ${record.state}), ${casesStr} मामले/${deathsStr} मृत्यु, Wk${record.weekNumber}. कदम: ${topStepsShort}. ${officerNote ? `नोट: ${officerNote}. ` : ''}अधिकृत RRT सत्यापन आवश्यक।`
      : language === 'mr'
        ? `RRT इशारा ${record.id}: ${record.disease} (${record.district}, ${record.state}), ${casesStr} रुग्ण/${deathsStr} मृत्यू, Wk${record.weekNumber}. उपाय: ${topStepsShort}. ${officerNote ? `टीप: ${officerNote}. ` : ''}RRT पडताळणी आवश्यक.`
        : `IDSP RRT Alert ${record.id}: ${record.disease} in ${record.district}, ${record.state} (Wk${record.weekNumber}, ${casesStr} cases/${deathsStr} deaths). Actions: ${topStepsShort}. ${officerNote ? `Note: ${officerNote}. ` : ''}Verify with District RRT.`;

  return {
    record,
    language,
    languageLabel: LANGUAGE_LABELS[language],
    syndrome,
    syndromeLabel: SYNDROME_LABELS[syndrome][language],
    cardTitle,
    priorityBanner,
    diseaseLocalized: profile.disease[language],
    suspectedPathogen: profile.pathogen[language],
    labPathway: profile.labPathway[language],
    observedNarrativeNote,
    reportingDateDisplay,
    onsetDateDisplay,
    checklist,
    communityAdvisory: COMMUNITY_ADVISORIES[syndrome][language],
    officialPortalRef: pickGuidancePortal(record.disease, syndrome),
    limitationsNotice,
    whatsappText,
    smsText,
    smsStats: calculateSmsSegments(smsText),
  };
}

export function getAllCoveredIdspDiseases(): string[] {
  return Object.keys(DISEASE_PROFILES).sort();
}
