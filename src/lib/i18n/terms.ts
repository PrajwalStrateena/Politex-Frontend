import { useCallback } from 'react'
import { useLanguage, type Language } from './index'

/**
 * Marathi and Hindi for the English words the Masters screens show: titles, descriptions, column headers,
 * field labels, help texts and buttons. Keyed by the English text, so the master definitions
 * (features/masters/configs) stay in English and every screen that shows them asks `term()`.
 * Text not listed here is shown in English.
 */
const TERMS: Record<string, { mr: string; hi: string }> = {
  // Masters and their sub-menu
  Masters: { mr: 'मास्टर्स', hi: 'मास्टर्स' },
  'Constituency profile': { mr: 'मतदारसंघ माहिती', hi: 'निर्वाचन क्षेत्र प्रोफ़ाइल' },
  'Geography & booths': { mr: 'भूगोल व मतदान केंद्रे', hi: 'भूगोल और मतदान केंद्र' },
  Geography: { mr: 'भूगोल', hi: 'भूगोल' },
  'Complaint categories': { mr: 'तक्रार प्रकार', hi: 'शिकायत श्रेणियाँ' },
  Priorities: { mr: 'प्राधान्यक्रम', hi: 'प्राथमिकताएँ' },
  'Complaint statuses': { mr: 'तक्रार स्थिती', hi: 'शिकायत स्थितियाँ' },
  'Government offices': { mr: 'शासकीय कार्यालये', hi: 'सरकारी कार्यालय' },
  Users: { mr: 'वापरकर्ते', hi: 'उपयोगकर्ता' },
  Roles: { mr: 'भूमिका', hi: 'भूमिकाएँ' },
  'Cadre (karyakarta)': { mr: 'कार्यकर्ते', hi: 'कार्यकर्ता' },
  Languages: { mr: 'भाषा', hi: 'भाषाएँ' },
  'Alert rules': { mr: 'सूचना नियम', hi: 'अलर्ट नियम' },

  // Descriptions
  'When an alert is raised: % rise in a ward and category, minimum complaints, SLA breach, days without an update. Checked every hour.':
    {
      mr: 'सूचना केव्हा तयार होते: प्रभाग व प्रकारातील % वाढ, किमान तक्रारी, मुदत उलटणे, अद्ययावत न झालेले दिवस. दर तासाला तपासले जाते.',
      hi: 'अलर्ट कब बनता है: वार्ड और श्रेणी में % वृद्धि, न्यूनतम शिकायतें, समय-सीमा पार, बिना अपडेट के दिन। हर घंटे जाँचा जाता है।',
    },
  'Party workers in the constituency and the area each one looks after: ZP gat, PS gan, Gram Panchayat and polling booth.':
    {
      mr: 'मतदारसंघातील पक्ष कार्यकर्ते आणि प्रत्येकाचे कार्यक्षेत्र: जि.प. गट, पं.स. गण, ग्रामपंचायत व मतदान केंद्र.',
      hi: 'निर्वाचन क्षेत्र के पार्टी कार्यकर्ता और हर एक का क्षेत्र: जि.प. गट, पं.स. गण, ग्राम पंचायत और मतदान केंद्र।',
    },
  'Types of complaint. Each one sends the complaint to a default government office with a default priority.':
    {
      mr: 'तक्रारींचे प्रकार. प्रत्येक प्रकार तक्रार ठरावीक शासकीय कार्यालयाकडे ठरावीक प्राधान्याने पाठवतो.',
      hi: 'शिकायतों के प्रकार। हर प्रकार शिकायत को तय सरकारी कार्यालय में तय प्राथमिकता के साथ भेजता है।',
    },
  'The assembly constituency this installation serves, its MLA and the MLA office contact.': {
    mr: 'ही प्रणाली ज्या विधानसभा मतदारसंघासाठी आहे, त्याचे आमदार आणि आमदार कार्यालयाचा संपर्क.',
    hi: 'यह प्रणाली जिस विधानसभा क्षेत्र के लिए है, उसके विधायक और विधायक कार्यालय का संपर्क।',
  },
  'The constituency: its tehsils with their villages, and the Municipal Council. Gram Panchayats, ZP gats, prabhags and polling booths are added when the official lists are loaded.':
    {
      mr: 'मतदारसंघ: तालुके व त्यांतील गावे, आणि नगर परिषद. ग्रामपंचायती, जि.प. गट, प्रभाग व मतदान केंद्रे अधिकृत याद्या आल्यावर जोडली जातात.',
      hi: 'निर्वाचन क्षेत्र: तहसीलें और उनके गाँव, तथा नगर परिषद। ग्राम पंचायतें, जि.प. गट, प्रभाग और मतदान केंद्र आधिकारिक सूचियाँ आने पर जोड़े जाते हैं।',
    },
  'People who sign in, their role and, for field staff, the area they cover. New accounts get a one-time password from the row menu.':
    {
      mr: 'लॉग इन करणारे लोक, त्यांची भूमिका आणि क्षेत्रीय कर्मचाऱ्यांचे कार्यक्षेत्र. नवीन खात्यांना ओळीच्या मेनूतून एक-वेळ पासवर्ड मिळतो.',
      hi: 'साइन इन करने वाले लोग, उनकी भूमिका और फ़ील्ड स्टाफ़ का क्षेत्र। नए खातों को पंक्ति के मेनू से एक-बार का पासवर्ड मिलता है।',
    },
  'Complaint priorities and their default resolution time.': {
    mr: 'तक्रारींचे प्राधान्यक्रम आणि निवारणाची ठरावीक मुदत.',
    hi: 'शिकायतों की प्राथमिकताएँ और समाधान का तय समय।',
  },
  'Government offices in the constituency that complaints are forwarded to.': {
    mr: 'मतदारसंघातील शासकीय कार्यालये, ज्यांच्याकडे तक्रारी पाठवल्या जातात.',
    hi: 'निर्वाचन क्षेत्र के सरकारी कार्यालय, जिन्हें शिकायतें भेजी जाती हैं।',
  },
  'Languages citizens can use. Managed by the system.': {
    mr: 'नागरिक वापरू शकतील अशा भाषा. प्रणालीद्वारे व्यवस्थापित.',
    hi: 'नागरिक जिन भाषाओं का उपयोग कर सकते हैं। प्रणाली द्वारा प्रबंधित।',
  },
  'Roles and the permissions they grant.': {
    mr: 'भूमिका आणि त्यांना मिळणाऱ्या परवानग्या.',
    hi: 'भूमिकाएँ और उनसे मिलने वाली अनुमतियाँ।',
  },
  'Workflow statuses. Managed by the system.': {
    mr: 'कामकाजातील स्थिती. प्रणालीद्वारे व्यवस्थापित.',
    hi: 'कार्यप्रवाह की स्थितियाँ। प्रणाली द्वारा प्रबंधित।',
  },

  // Columns and fields
  Name: { mr: 'नाव', hi: 'नाम' },
  Code: { mr: 'कोड', hi: 'कोड' },
  Status: { mr: 'स्थिती', hi: 'स्थिति' },
  Active: { mr: 'सक्रिय', hi: 'सक्रिय' },
  Inactive: { mr: 'निष्क्रिय', hi: 'निष्क्रिय' },
  Updated: { mr: 'अद्ययावत', hi: 'अपडेट' },
  Type: { mr: 'प्रकार', hi: 'प्रकार' },
  Level: { mr: 'स्तर', hi: 'स्तर' },
  'Level (1 = most urgent)': { mr: 'स्तर (1 = सर्वात तातडीचे)', hi: 'स्तर (1 = सबसे ज़रूरी)' },
  Order: { mr: 'क्रम', hi: 'क्रम' },
  Parent: { mr: 'वरील स्तर', hi: 'ऊपरी स्तर' },
  Children: { mr: 'उप-घटक', hi: 'उप-इकाइयाँ' },
  'Linked records': { mr: 'जोडलेल्या नोंदी', hi: 'जुड़े रिकॉर्ड' },
  Complaints: { mr: 'तक्रारी', hi: 'शिकायतें' },
  Mobile: { mr: 'मोबाईल', hi: 'मोबाइल' },
  Phone: { mr: 'फोन', hi: 'फ़ोन' },
  'E-mail': { mr: 'ई-मेल', hi: 'ई-मेल' },
  Role: { mr: 'भूमिका', hi: 'भूमिका' },
  Permissions: { mr: 'परवानग्या', hi: 'अनुमतियाँ' },
  Area: { mr: 'क्षेत्र', hi: 'क्षेत्र' },
  'Area (field staff)': { mr: 'क्षेत्र (क्षेत्रीय कर्मचारी)', hi: 'क्षेत्र (फ़ील्ड स्टाफ़)' },
  'Last sign-in': { mr: 'शेवटचे लॉग इन', hi: 'अंतिम साइन इन' },
  Department: { mr: 'विभाग', hi: 'विभाग' },
  'Head of department': { mr: 'विभाग प्रमुख', hi: 'विभाग प्रमुख' },
  'Office address': { mr: 'कार्यालयाचा पत्ता', hi: 'कार्यालय का पता' },
  'Office phone': { mr: 'कार्यालयाचा फोन', hi: 'कार्यालय का फ़ोन' },
  Keywords: { mr: 'कीवर्ड', hi: 'कीवर्ड' },
  'Default office': { mr: 'ठरावीक कार्यालय', hi: 'तय कार्यालय' },
  'Default priority': { mr: 'ठरावीक प्राधान्य', hi: 'तय प्राथमिकता' },
  'Default SLA': { mr: 'ठरावीक मुदत', hi: 'तय समय-सीमा' },
  'Default SLA (hours)': { mr: 'ठरावीक मुदत (तास)', hi: 'तय समय-सीमा (घंटे)' },
  Final: { mr: 'अंतिम', hi: 'अंतिम' },
  Critical: { mr: 'गंभीर', hi: 'गंभीर' },
  Warning: { mr: 'इशारा', hi: 'चेतावनी' },
  Info: { mr: 'माहिती', hi: 'जानकारी' },
  Severity: { mr: 'तीव्रता', hi: 'गंभीरता' },
  Rule: { mr: 'नियम', hi: 'नियम' },
  '% rise': { mr: '% वाढ', hi: '% वृद्धि' },
  '% rise that raises an alert': { mr: 'सूचना देणारी % वाढ', hi: 'अलर्ट देने वाली % वृद्धि' },
  'Days compared': { mr: 'तुलना केलेले दिवस', hi: 'तुलना के दिन' },
  'Min. complaints': { mr: 'किमान तक्रारी', hi: 'न्यूनतम शिकायतें' },
  'Minimum complaints': { mr: 'किमान तक्रारी', hi: 'न्यूनतम शिकायतें' },
  'Days without update': { mr: 'अद्ययावत नसलेले दिवस', hi: 'बिना अपडेट के दिन' },
  'Days without an update': { mr: 'अद्ययावत न झालेले दिवस', hi: 'बिना अपडेट के दिन' },
  Responsibility: { mr: 'जबाबदारी', hi: 'ज़िम्मेदारी' },
  Joined: { mr: 'सामील', hi: 'शामिल' },
  'Joined on': { mr: 'सामील झाल्याची तारीख', hi: 'शामिल होने की तारीख़' },
  'ZP gat': { mr: 'जि.प. गट', hi: 'जि.प. गट' },
  'PS gan': { mr: 'पं.स. गण', hi: 'पं.स. गण' },
  'Gram Panchayat': { mr: 'ग्रामपंचायत', hi: 'ग्राम पंचायत' },
  'Polling booth': { mr: 'मतदान केंद्र', hi: 'मतदान केंद्र' },
  Booth: { mr: 'केंद्र', hi: 'केंद्र' },
  Voters: { mr: 'मतदार', hi: 'मतदाता' },
  'Voters on roll': { mr: 'यादीतील मतदार', hi: 'सूची के मतदाता' },
  'Census code': { mr: 'जनगणना कोड', hi: 'जनगणना कोड' },
  'LGD code': { mr: 'LGD कोड', hi: 'LGD कोड' },
  'EC code': { mr: 'निवडणूक आयोग कोड', hi: 'चुनाव आयोग कोड' },
  Latitude: { mr: 'अक्षांश', hi: 'अक्षांश' },
  Longitude: { mr: 'रेखांश', hi: 'देशांतर' },
  'Rural area': { mr: 'ग्रामीण क्षेत्र', hi: 'ग्रामीण क्षेत्र' },
  Constituency: { mr: 'मतदारसंघ', hi: 'निर्वाचन क्षेत्र' },
  'AC no.': { mr: 'वि.स. क्र.', hi: 'वि.स. क्र.' },
  'AC number': { mr: 'विधानसभा क्रमांक', hi: 'विधानसभा क्रमांक' },
  District: { mr: 'जिल्हा', hi: 'ज़िला' },
  State: { mr: 'राज्य', hi: 'राज्य' },
  Reservation: { mr: 'आरक्षण', hi: 'आरक्षण' },
  General: { mr: 'खुला', hi: 'सामान्य' },
  SC: { mr: 'अनुसूचित जाती', hi: 'अनुसूचित जाति' },
  ST: { mr: 'अनुसूचित जमाती', hi: 'अनुसूचित जनजाति' },
  'Lok Sabha': { mr: 'लोकसभा', hi: 'लोकसभा' },
  'Lok Sabha constituency': { mr: 'लोकसभा मतदारसंघ', hi: 'लोकसभा निर्वाचन क्षेत्र' },
  MLA: { mr: 'आमदार', hi: 'विधायक' },
  'MLA name': { mr: 'आमदारांचे नाव', hi: 'विधायक का नाम' },
  'MLA office address': { mr: 'आमदार कार्यालयाचा पत्ता', hi: 'विधायक कार्यालय का पता' },
  'MLA office phone': { mr: 'आमदार कार्यालयाचा फोन', hi: 'विधायक कार्यालय का फ़ोन' },
  'Native name': { mr: 'मूळ नाव', hi: 'मूल नाम' },
  Script: { mr: 'लिपी', hi: 'लिपि' },
  English: { mr: 'इंग्रजी', hi: 'अंग्रेज़ी' },

  // Help texts
  'Capital letters and digits, e.g. DEP-WATER. Cannot be changed later.': {
    mr: 'कॅपिटल अक्षरे व अंक, उदा. DEP-WATER. नंतर बदलता येत नाही.',
    hi: 'कैपिटल अक्षर और अंक, जैसे DEP-WATER। बाद में बदला नहीं जा सकता।',
  },
  'Citizens call this number for follow-ups.': {
    mr: 'पाठपुराव्यासाठी नागरिक या क्रमांकावर फोन करतात.',
    hi: 'फ़ॉलो-अप के लिए नागरिक इस नंबर पर फ़ोन करते हैं।',
  },
  'Comma-separated words in English, Marathi or Hindi that suggest this category, e.g. water, पाणी, टँकर':
    {
      mr: 'हा प्रकार सुचवणारे इंग्रजी, मराठी किंवा हिंदी शब्द, स्वल्पविरामाने वेगळे, उदा. water, पाणी, टँकर',
      hi: 'इस श्रेणी का संकेत देने वाले अंग्रेज़ी, मराठी या हिंदी शब्द, अल्पविराम से अलग, जैसे water, पाणी, टँकर',
    },
  'Election Commission part number for booths, e.g. AC-217/PS-001': {
    mr: 'मतदान केंद्रांसाठी निवडणूक आयोगाचा भाग क्रमांक, उदा. AC-217/PS-001',
    hi: 'मतदान केंद्रों के लिए चुनाव आयोग का भाग क्रमांक, जैसे AC-217/PS-001',
  },
  'Leave empty for town (Prabhag) workers.': {
    mr: 'शहरातील (प्रभाग) कार्यकर्त्यांसाठी रिकामे ठेवा.',
    hi: 'शहर (प्रभाग) के कार्यकर्ताओं के लिए खाली छोड़ें।',
  },
  'No-follow-up rule only.': {
    mr: 'फक्त पाठपुरावा-नसलेल्या नियमासाठी.',
    hi: 'केवल बिना-फ़ॉलो-अप नियम के लिए।',
  },
  'Only for department users.': {
    mr: 'फक्त विभागीय वापरकर्त्यांसाठी.',
    hi: 'केवल विभाग के उपयोगकर्ताओं के लिए।',
  },
  'Polling booths only; other levels add up their booths.': {
    mr: 'फक्त मतदान केंद्रांसाठी; इतर स्तर त्यांच्या केंद्रांची बेरीज दाखवतात.',
    hi: 'केवल मतदान केंद्रों के लिए; अन्य स्तर अपने केंद्रों का जोड़ दिखाते हैं।',
  },
  'Puts the ward on the ward map, e.g. 19.5712 (decimal degrees).': {
    mr: 'प्रभाग नकाशावर प्रभाग दाखवतो, उदा. 19.5712 (दशांश अंश).',
    hi: 'वार्ड को वार्ड मानचित्र पर दिखाता है, जैसे 19.5712 (दशमलव अंश)।',
  },
  'Rising rules only. 50 = this period has 50% more complaints than the one before.': {
    mr: 'फक्त वाढीच्या नियमांसाठी. 50 = या कालावधीत आधीपेक्षा 50% जास्त तक्रारी.',
    hi: 'केवल वृद्धि नियमों के लिए। 50 = इस अवधि में पिछली से 50% अधिक शिकायतें।',
  },
  'Rising rules only. 7 = last 7 days against the 7 days before.': {
    mr: 'फक्त वाढीच्या नियमांसाठी. 7 = मागील 7 दिवस विरुद्ध त्याआधीचे 7 दिवस.',
    hi: 'केवल वृद्धि नियमों के लिए। 7 = पिछले 7 दिन बनाम उससे पहले के 7 दिन।',
  },
  'Rising rules only. Fewer complaints than this in the period never raise an alert.': {
    mr: 'फक्त वाढीच्या नियमांसाठी. कालावधीत यापेक्षा कमी तक्रारी असल्यास सूचना येत नाही.',
    hi: 'केवल वृद्धि नियमों के लिए। अवधि में इससे कम शिकायतों पर अलर्ट नहीं बनता।',
  },
  'Shown in the app and on printed acknowledgements.': {
    mr: 'ॲपमध्ये आणि छापील पोचपावतीवर दाखवले जाते.',
    hi: 'ऐप में और छपी पावती पर दिखाया जाता है।',
  },
  'They will only see complaints in this place and the villages under it. Leave empty for the whole constituency.':
    {
      mr: 'त्यांना फक्त या ठिकाणच्या व त्याखालील गावांच्या तक्रारी दिसतील. संपूर्ण मतदारसंघासाठी रिकामे ठेवा.',
      hi: 'उन्हें केवल इस जगह और इसके नीचे के गाँवों की शिकायतें दिखेंगी। पूरे क्षेत्र के लिए खाली छोड़ें।',
    },

  // Buttons and messages
  Add: { mr: 'जोडा', hi: 'जोड़ें' },
  Edit: { mr: 'संपादित करा', hi: 'संपादित करें' },
  Duplicate: { mr: 'प्रत बनवा', hi: 'प्रति बनाएँ' },
  Delete: { mr: 'हटवा', hi: 'हटाएँ' },
  Activate: { mr: 'सक्रिय करा', hi: 'सक्रिय करें' },
  Deactivate: { mr: 'निष्क्रिय करा', hi: 'निष्क्रिय करें' },
  Import: { mr: 'आयात', hi: 'आयात' },
  Export: { mr: 'निर्यात', hi: 'निर्यात' },
  'Exporting…': { mr: 'निर्यात होत आहे…', hi: 'निर्यात हो रहा है…' },
  Save: { mr: 'जतन करा', hi: 'सहेजें' },
  'Saving…': { mr: 'जतन होत आहे…', hi: 'सहेजा जा रहा है…' },
  Cancel: { mr: 'रद्द करा', hi: 'रद्द करें' },
  'Select…': { mr: 'निवडा…', hi: 'चुनें…' },
  'Search…': { mr: 'शोधा…', hi: 'खोजें…' },
  'Loading…': { mr: 'लोड होत आहे…', hi: 'लोड हो रहा है…' },
  Yes: { mr: 'होय', hi: 'हाँ' },
  'Read-only': { mr: 'फक्त वाचनीय', hi: 'केवल पढ़ने योग्य' },
  'Add subcategory': { mr: 'उप-प्रकार जोडा', hi: 'उप-श्रेणी जोड़ें' },
  'Set one-time password': { mr: 'एक-वेळ पासवर्ड द्या', hi: 'एक-बार का पासवर्ड दें' },
  'No matching records': { mr: 'जुळणाऱ्या नोंदी नाहीत', hi: 'मिलते-जुलते रिकॉर्ड नहीं' },
  'No results': { mr: 'परिणाम नाहीत', hi: 'कोई परिणाम नहीं' },
  'Try a different search or clear the filters.': {
    mr: 'दुसरा शोध वापरा किंवा फिल्टर काढा.',
    hi: 'दूसरी खोज आज़माएँ या फ़िल्टर हटाएँ।',
  },
  'Records you add will appear here.': {
    mr: 'तुम्ही जोडलेल्या नोंदी येथे दिसतील.',
    hi: 'आपके जोड़े गए रिकॉर्ड यहाँ दिखेंगे।',
  },
  Actions: { mr: 'क्रिया', hi: 'कार्रवाई' },
  Clear: { mr: 'निवड काढा', hi: 'चयन हटाएँ' },
  selected: { mr: 'निवडले', hi: 'चुने गए' },
  'No records yet': { mr: 'अजून नोंदी नाहीत', hi: 'अभी कोई रिकॉर्ड नहीं' },
  'Rows per page': { mr: 'प्रति पान ओळी', hi: 'प्रति पृष्ठ पंक्तियाँ' },
  'Delete record?': { mr: 'नोंद हटवायची?', hi: 'रिकॉर्ड हटाएँ?' },
  'Deactivate?': { mr: 'निष्क्रिय करायचे?', hi: 'निष्क्रिय करें?' },
  All: { mr: 'सर्व', hi: 'सभी' },
}

export function term(language: Language, english: string): string {
  if (language === 'en') return english
  return TERMS[english]?.[language] ?? english
}

/** `tt('Complaint categories')` → तक्रार प्रकार in Marathi; English, and unknown text, are returned as is. */
export function useTerm() {
  const { language } = useLanguage()
  return useCallback((english: string) => term(language, english), [language])
}
