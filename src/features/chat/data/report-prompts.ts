import type { Language } from '@/lib/i18n'

/**
 * Ready-made report prompts for the assistant, in the user's language. A prompt goes into the message box (not
 * sent), so it can be changed first; text in [brackets] is a blank to fill, and is selected when inserted.
 * The assistant answers from the office's own figures (Politex-Backend app/services/office_facts.py), and the
 * answer's Export button adds the names and mobile numbers for the same list, period and village.
 */
export interface ReportPrompt {
  label: string
  prompt: string
}
export interface ReportGroup {
  title: string
  items: ReportPrompt[]
}

const EN: ReportGroup[] = [
  {
    title: 'Complaints',
    items: [
      {
        label: 'Resolved this month, village-wise',
        prompt:
          'Give me a report of the complaints we resolved this month, village-wise, with the total.',
      },
      {
        label: 'Received vs resolved, month by month',
        prompt:
          'Compare complaints received and resolved month by month for the last 12 months, in a table, and say whether the backlog is growing.',
      },
      {
        label: 'Pending and overdue by government office',
        prompt:
          'Which government offices have the most open and overdue complaints right now? Give a table and what to follow up first.',
      },
      {
        label: 'Issue-wise report',
        prompt:
          'Give an issue-wise report of complaints: received, resolved and still open, with the issues that need attention.',
      },
      {
        label: 'Resolved last month',
        prompt:
          'How many complaints did we resolve last month? Give a report by issue and by village.',
      },
    ],
  },
  {
    title: 'Villages',
    items: [
      {
        label: 'Full report for one village',
        prompt:
          'Give me a full report for [village name]: complaints received, resolved and pending, and people helped.',
      },
      {
        label: 'Villages with most pending complaints',
        prompt:
          'Which villages have the most pending and overdue complaints? List the top 10 with numbers.',
      },
    ],
  },
  {
    title: 'Work done and schemes',
    items: [
      {
        label: 'People helped this month',
        prompt: 'How many people did we help this month? Give a report by type of help.',
      },
      {
        label: 'Scheme work and beneficiaries',
        prompt:
          'List the scheme work done this year with the number of beneficiaries for each scheme.',
      },
    ],
  },
  {
    title: 'For the MLA',
    items: [
      {
        label: 'Monthly work report',
        prompt:
          "Prepare last month's work report for the MLA: complaints received and resolved, people helped, scheme work, and three highlights.",
      },
      {
        label: 'Weekly summary',
        prompt:
          "Give this week's summary for the MLA: complaints received and resolved, what is overdue, and the events coming up.",
      },
      {
        label: 'Financial year so far',
        prompt:
          'Give a report of the office work this financial year (from 1 April): complaints resolved, people helped and schemes, month by month.',
      },
    ],
  },
]

const MR: ReportGroup[] = [
  {
    title: 'तक्रारी',
    items: [
      {
        label: 'या महिन्यात सोडवलेल्या, गावनिहाय',
        prompt: 'या महिन्यात सोडवलेल्या तक्रारींचा गावनिहाय अहवाल एकूण संख्येसह द्या.',
      },
      {
        label: 'आलेल्या विरुद्ध सोडवलेल्या, महिनानिहाय',
        prompt:
          'मागील १२ महिन्यांत महिनानिहाय आलेल्या आणि सोडवलेल्या तक्रारींची तुलना तक्त्यात द्या, आणि प्रलंबित तक्रारी वाढत आहेत का ते सांगा.',
      },
      {
        label: 'शासकीय कार्यालयनिहाय प्रलंबित',
        prompt:
          'सध्या कोणत्या शासकीय कार्यालयांकडे सर्वाधिक प्रलंबित आणि मुदत संपलेल्या तक्रारी आहेत? तक्ता द्या आणि आधी कशाचा पाठपुरावा करावा ते सांगा.',
      },
      {
        label: 'विषयनिहाय अहवाल',
        prompt:
          'तक्रारींचा विषयनिहाय अहवाल द्या: आलेल्या, सोडवलेल्या आणि प्रलंबित, आणि कोणत्या विषयांकडे लक्ष द्यावे ते सांगा.',
      },
      {
        label: 'मागील महिन्यात सोडवलेल्या',
        prompt: 'मागील महिन्यात किती तक्रारी सोडवल्या? विषयनिहाय आणि गावनिहाय अहवाल द्या.',
      },
    ],
  },
  {
    title: 'गावे',
    items: [
      {
        label: 'एका गावाचा संपूर्ण अहवाल',
        prompt:
          '[गावाचे नाव] चा संपूर्ण अहवाल द्या: आलेल्या, सोडवलेल्या आणि प्रलंबित तक्रारी, आणि मदत केलेले लोक.',
      },
      {
        label: 'सर्वाधिक प्रलंबित तक्रारींची गावे',
        prompt: 'कोणत्या गावांमध्ये सर्वाधिक प्रलंबित आणि मुदत संपलेल्या तक्रारी आहेत? पहिली १० गावे संख्येसह द्या.',
      },
    ],
  },
  {
    title: 'केलेली कामे आणि योजना',
    items: [
      {
        label: 'या महिन्यात मदत केलेले लोक',
        prompt: 'या महिन्यात आपण किती लोकांना मदत केली? मदतीच्या प्रकारानुसार अहवाल द्या.',
      },
      {
        label: 'योजनांची कामे आणि लाभार्थी',
        prompt: 'या वर्षी झालेली योजनांची कामे प्रत्येक योजनेच्या लाभार्थी संख्येसह द्या.',
      },
    ],
  },
  {
    title: 'आमदारांसाठी',
    items: [
      {
        label: 'मासिक कार्य अहवाल',
        prompt:
          'आमदारांसाठी मागील महिन्याचा कार्य अहवाल तयार करा: आलेल्या आणि सोडवलेल्या तक्रारी, मदत केलेले लोक, योजनांची कामे आणि तीन ठळक मुद्दे.',
      },
      {
        label: 'साप्ताहिक आढावा',
        prompt:
          'आमदारांसाठी या आठवड्याचा आढावा द्या: आलेल्या आणि सोडवलेल्या तक्रारी, मुदत संपलेली कामे आणि येणारे कार्यक्रम.',
      },
      {
        label: 'चालू आर्थिक वर्ष',
        prompt:
          'या आर्थिक वर्षातील (१ एप्रिलपासून) कार्यालयाच्या कामाचा अहवाल द्या: सोडवलेल्या तक्रारी, मदत केलेले लोक आणि योजना, महिनानिहाय.',
      },
    ],
  },
]

const HI: ReportGroup[] = [
  {
    title: 'शिकायतें',
    items: [
      {
        label: 'इस महीने हल हुई, गाँव-वार',
        prompt: 'इस महीने हल हुई शिकायतों की गाँव-वार रिपोर्ट कुल संख्या के साथ दीजिए।',
      },
      {
        label: 'प्राप्त बनाम हल, महीने-वार',
        prompt:
          'पिछले 12 महीनों में महीने-वार प्राप्त और हल हुई शिकायतों की तुलना तालिका में दीजिए, और बताइए कि लंबित शिकायतें बढ़ रही हैं या नहीं।',
      },
      {
        label: 'सरकारी कार्यालय-वार लंबित',
        prompt:
          'अभी किन सरकारी कार्यालयों के पास सबसे अधिक लंबित और समय-सीमा पार शिकायतें हैं? तालिका दीजिए और पहले किसका फ़ॉलो-अप करना है बताइए।',
      },
      {
        label: 'विषय-वार रिपोर्ट',
        prompt:
          'शिकायतों की विषय-वार रिपोर्ट दीजिए: प्राप्त, हल और लंबित, और किन विषयों पर ध्यान देना है बताइए।',
      },
      {
        label: 'पिछले महीने हल हुई',
        prompt: 'पिछले महीने कितनी शिकायतें हल हुईं? विषय-वार और गाँव-वार रिपोर्ट दीजिए।',
      },
    ],
  },
  {
    title: 'गाँव',
    items: [
      {
        label: 'एक गाँव की पूरी रिपोर्ट',
        prompt:
          '[गाँव का नाम] की पूरी रिपोर्ट दीजिए: प्राप्त, हल और लंबित शिकायतें, और जिन लोगों की मदद की गई।',
      },
      {
        label: 'सबसे अधिक लंबित शिकायतों वाले गाँव',
        prompt: 'किन गाँवों में सबसे अधिक लंबित और समय-सीमा पार शिकायतें हैं? पहले 10 गाँव संख्या के साथ दीजिए।',
      },
    ],
  },
  {
    title: 'किए गए काम और योजनाएँ',
    items: [
      {
        label: 'इस महीने मदद पाए लोग',
        prompt: 'इस महीने हमने कितने लोगों की मदद की? मदद के प्रकार के अनुसार रिपोर्ट दीजिए।',
      },
      {
        label: 'योजना के काम और लाभार्थी',
        prompt: 'इस वर्ष हुए योजना के कामों की सूची हर योजना के लाभार्थियों की संख्या के साथ दीजिए।',
      },
    ],
  },
  {
    title: 'विधायक के लिए',
    items: [
      {
        label: 'मासिक कार्य रिपोर्ट',
        prompt:
          'विधायक के लिए पिछले महीने की कार्य रिपोर्ट तैयार कीजिए: प्राप्त और हल शिकायतें, मदद पाए लोग, योजना के काम और तीन मुख्य बातें।',
      },
      {
        label: 'साप्ताहिक सारांश',
        prompt:
          'विधायक के लिए इस सप्ताह का सारांश दीजिए: प्राप्त और हल शिकायतें, समय-सीमा पार काम और आने वाले कार्यक्रम।',
      },
      {
        label: 'चालू वित्तीय वर्ष',
        prompt:
          'इस वित्तीय वर्ष (1 अप्रैल से) के कार्यालय के काम की रिपोर्ट दीजिए: हल शिकायतें, मदद पाए लोग और योजनाएँ, महीने-वार।',
      },
    ],
  },
]

export const REPORT_PROMPTS: Record<Language, ReportGroup[]> = { en: EN, mr: MR, hi: HI }
