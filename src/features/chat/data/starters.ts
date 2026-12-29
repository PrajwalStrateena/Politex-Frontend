import type { ChatMode } from '@/api/chatApi'
import type { Language } from '@/lib/i18n'

/** Example prompts shown on an empty conversation, per mode and language; {constituency} is filled from the
 * database. The English set mixes in Marathi on purpose: it shows the assistant answers in Marathi too. */
const EN: Record<ChatMode, string[]> = {
  assistant: [
    'लाडकी बहीण योजनेचा हप्ता मिळाला नाही तर नागरिकाने काय करावे?',
    'What documents are needed to correct a 7/12 extract, and which office handles it?',
    'रेशन कार्डमध्ये नवीन नाव कसे जोडायचे?',
    'Give me a report of the complaints we resolved this month, village-wise.',
  ],
  analysis: [
    "Analyse farmers' anger over irregular canal water rotation in {constituency}.",
    'जल जीवन मिशनची कामे रखडल्याचा मुद्दा: परिणाम आणि उपाय',
    'Analyse youth unemployment as an issue in {constituency} ahead of the ZP elections.',
    'शहरातील पाणीटंचाईवर विरोधक काय मुद्दे मांडतील आणि आपले उत्तर काय असावे?',
  ],
  narrative: [
    'Write a Marathi Facebook post announcing that a village road repair has been completed.',
    'Draft a two-minute Marathi opening speech for this Sunday’s Janata Darbar.',
    'Write a WhatsApp message inviting citizens to a free health camp on Sunday.',
    'Draft a short press note on the funds sanctioned for school buildings this year.',
  ],
}

const MR: Record<ChatMode, string[]> = {
  assistant: [
    'लाडकी बहीण योजनेचा हप्ता मिळाला नाही तर नागरिकाने काय करावे?',
    '७/१२ उताऱ्यातील चूक दुरुस्त करण्यासाठी कोणती कागदपत्रे लागतात आणि कोणते कार्यालय हे काम करते?',
    'रेशन कार्डमध्ये नवीन नाव कसे जोडायचे?',
    'या महिन्यात सोडवलेल्या तक्रारींचा गावनिहाय अहवाल द्या.',
  ],
  analysis: [
    '{constituency} मध्ये कालव्याच्या अनियमित आवर्तनामुळे शेतकऱ्यांच्या नाराजीचे विश्लेषण करा.',
    'जल जीवन मिशनची कामे रखडल्याचा मुद्दा: परिणाम आणि उपाय',
    'जिल्हा परिषद निवडणुकीपूर्वी {constituency} मधील तरुणांच्या बेरोजगारीच्या मुद्द्याचे विश्लेषण करा.',
    'शहरातील पाणीटंचाईवर विरोधक काय मुद्दे मांडतील आणि आपले उत्तर काय असावे?',
  ],
  narrative: [
    'गावातील रस्त्याचे दुरुस्तीचे काम पूर्ण झाल्याची फेसबुक पोस्ट लिहा.',
    'या रविवारच्या जनता दरबारासाठी दोन मिनिटांचे सुरुवातीचे भाषण तयार करा.',
    'रविवारच्या मोफत आरोग्य शिबिरासाठी नागरिकांना आमंत्रणाचा WhatsApp संदेश लिहा.',
    'या वर्षी शाळा इमारतींसाठी मंजूर झालेल्या निधीबद्दल छोटे प्रसिद्धीपत्रक तयार करा.',
  ],
}

const HI: Record<ChatMode, string[]> = {
  assistant: [
    'लाडकी बहीण योजना की किस्त नहीं मिली तो नागरिक क्या करे?',
    '7/12 उतारे में गलती सुधारने के लिए कौन से दस्तावेज़ चाहिए और कौन सा कार्यालय यह काम करता है?',
    'राशन कार्ड में नया नाम कैसे जोड़ें?',
    'इस महीने हल हुई शिकायतों की गाँव-वार रिपोर्ट दीजिए।',
  ],
  analysis: [
    '{constituency} में नहर के अनियमित पानी से किसानों की नाराज़गी का विश्लेषण कीजिए।',
    'जल जीवन मिशन के रुके हुए काम का मुद्दा: असर और उपाय',
    'जिला परिषद चुनाव से पहले {constituency} में युवाओं की बेरोज़गारी के मुद्दे का विश्लेषण कीजिए।',
    'शहर में पानी की कमी पर विपक्ष क्या मुद्दे उठाएगा और हमारा जवाब क्या हो?',
  ],
  narrative: [
    'गाँव की सड़क की मरम्मत पूरी होने की फ़ेसबुक पोस्ट लिखिए।',
    'इस रविवार के जनता दरबार के लिए दो मिनट का शुरुआती भाषण तैयार कीजिए।',
    'रविवार के मुफ़्त स्वास्थ्य शिविर के लिए नागरिकों को निमंत्रण का WhatsApp संदेश लिखिए।',
    'इस वर्ष स्कूल भवनों के लिए स्वीकृत निधि पर छोटा प्रेस नोट तैयार कीजिए।',
  ],
}

export const STARTERS: Record<Language, Record<ChatMode, string[]>> = { en: EN, mr: MR, hi: HI }

/** Mode labels used until /chat/config answers (or if the backend is down) */
export const MODE_FALLBACK: { id: ChatMode; label: string; description: string }[] = [
  {
    id: 'assistant',
    label: 'Assistant',
    description:
      'Schemes, procedures and the constituency, and reports on the office’s own work: complaints resolved, people helped.',
  },
  {
    id: 'analysis',
    label: 'Issue analysis',
    description:
      'Break a political question or issue into stakeholders, sentiment, risks and actions.',
  },
  {
    id: 'narrative',
    label: 'Narrative & messaging',
    description: 'Draft speeches, social posts, press notes and WhatsApp messages.',
  },
]
