import type { GeoLevel, LocalName, MasterRecord } from './mastersApi'

/**
 * Seed data for the mock Masters API. Place names are real Maharashtra
 * talukas and villages; every code (LGD, Census, EC), phone number and
 * e-mail address is synthetic.
 */

export const GEO_LEVELS: Record<GeoLevel, { label: string; children: GeoLevel[] }> = {
  state: { label: 'State', children: ['district'] },
  district: { label: 'District', children: ['taluka', 'ulb'] },
  taluka: { label: 'Taluka', children: ['gp'] },
  gp: { label: 'Gram Panchayat', children: ['village'] },
  village: { label: 'Village', children: [] },
  ulb: { label: 'Urban Local Body', children: ['prabhag'] },
  prabhag: { label: 'Prabhag', children: ['ward'] },
  ward: { label: 'Ward', children: ['booth'] },
  booth: { label: 'Booth', children: [] },
}

const UPDATED_AT = '2026-12-01T09:30:00.000Z'

/** Hindi spelling for the mock: Marathi text with ळ → ल is close enough for these names */
const hindi = (mr: string) => mr.replace(/ळ/g, 'ल')
const name = (en: string, mr: string, hi = hindi(mr)): LocalName => ({ en, hi, mr })
const slug = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function record(code: string, fields: Record<string, unknown>): MasterRecord {
  return { id: code, code, active: true, usageCount: 0, updatedAt: UPDATED_AT, ...fields }
}

// ---------------------------------------------------------------------------
// Geography
// ---------------------------------------------------------------------------

const talukaData: { district: string; en: string; mr: string; villages: [string, string][] }[] = [
  {
    district: 'DIST-PUNE',
    en: 'Haveli',
    mr: 'हवेली',
    villages: [
      ['Wagholi', 'वाघोली'],
      ['Lonikand', 'लोणीकंद'],
      ['Kesnand', 'केसनंद'],
      ['Uruli Kanchan', 'उरुळी कांचन'],
      ['Loni Kalbhor', 'लोणी काळभोर'],
      ['Manjari', 'मांजरी'],
      ['Khed Shivapur', 'खेड शिवापूर'],
    ],
  },
  {
    district: 'DIST-PUNE',
    en: 'Mulshi',
    mr: 'मुळशी',
    villages: [
      ['Paud', 'पौड'],
      ['Bhukum', 'भुकुम'],
      ['Lavale', 'लवळे'],
      ['Pirangut', 'पिरंगुट'],
      ['Ghotawade', 'घोटावडे'],
      ['Male', 'माले'],
      ['Mutha', 'मुठा'],
    ],
  },
  {
    district: 'DIST-PUNE',
    en: 'Maval',
    mr: 'मावळ',
    villages: [
      ['Kamshet', 'कामशेत'],
      ['Karla', 'कार्ला'],
      ['Takve', 'टाकवे'],
      ['Vadgaon', 'वडगाव'],
      ['Kusgaon', 'कुसगाव'],
      ['Pawananagar', 'पवनानगर'],
    ],
  },
  {
    district: 'DIST-NASHIK',
    en: 'Niphad',
    mr: 'निफाड',
    villages: [
      ['Ozar', 'ओझर'],
      ['Saykheda', 'सायखेडा'],
      ['Chandori', 'चांदोरी'],
      ['Pimpalgaon Baswant', 'पिंपळगाव बसवंत'],
      ['Lasalgaon', 'लासलगाव'],
      ['Vinchur', 'विंचूर'],
      ['Kherwadi', 'खेरवाडी'],
    ],
  },
  {
    district: 'DIST-NASHIK',
    en: 'Sinnar',
    mr: 'सिन्नर',
    villages: [
      ['Wavi', 'वावी'],
      ['Dapur', 'दापूर'],
      ['Gonde', 'गोंदे'],
      ['Nandur Shingote', 'नांदूर शिंगोटे'],
      ['Musalgaon', 'मुसळगाव'],
      ['Pandhurli', 'पांढुर्ली'],
      ['Sonambe', 'सोनांबे'],
    ],
  },
  {
    district: 'DIST-NASHIK',
    en: 'Igatpuri',
    mr: 'इगतपुरी',
    villages: [
      ['Ghoti', 'घोटी'],
      ['Bhavali', 'भावली'],
      ['Talegaon', 'तळेगाव'],
      ['Wadivarhe', 'वाडीवऱ्हे'],
      ['Mundhegaon', 'मुंढेगाव'],
      ['Dhamangaon', 'धामणगाव'],
    ],
  },
]

function geo(
  code: string,
  level: GeoLevel,
  parentId: string | null,
  label: LocalName,
  codes: { lgdCode?: string; censusCode?: string; ecCode?: string } = {},
) {
  return record(code, { name: label, level, parentId, ...codes })
}

function buildGeography(): MasterRecord[] {
  const rows: MasterRecord[] = [
    geo('MH', 'state', null, name('Maharashtra', 'महाराष्ट्र'), { lgdCode: '27', censusCode: '27' }),
    geo('DIST-PUNE', 'district', 'MH', name('Pune', 'पुणे'), { lgdCode: '9521', censusCode: '521' }),
    geo('DIST-NASHIK', 'district', 'MH', name('Nashik', 'नाशिक'), {
      lgdCode: '9516',
      censusCode: '516',
    }),
  ]

  let gpSeq = 0
  let villageSeq = 0
  talukaData.forEach((taluka, t) => {
    const talukaCode = `TAL-${slug(taluka.en)}`
    rows.push(
      geo(talukaCode, 'taluka', taluka.district, name(taluka.en, taluka.mr), {
        lgdCode: String(94100 + t),
        censusCode: String(4100 + t),
      }),
    )
    // Two gram panchayats per taluka, each seated in the first village of its half
    const half = Math.ceil(taluka.villages.length / 2)
    for (const group of [taluka.villages.slice(0, half), taluka.villages.slice(half)]) {
      const [seatEn, seatMr] = group[0]!
      const gpCode = `GP-${slug(seatEn)}`
      rows.push(
        geo(gpCode, 'gp', talukaCode, name(`${seatEn} Gram Panchayat`, `${seatMr} ग्रामपंचायत`), {
          lgdCode: String(270000 + ++gpSeq),
        }),
      )
      for (const [en, mr] of group) {
        villageSeq++
        rows.push(
          geo(`VIL-${slug(en)}`, 'village', gpCode, name(en, mr), {
            lgdCode: String(560000 + villageSeq),
            censusCode: String(554000 + villageSeq),
          }),
        )
      }
    }
  })

  rows.push(
    geo(
      'ULB-TALEGAON-DABHADE',
      'ulb',
      'DIST-PUNE',
      name('Talegaon Dabhade Municipal Council', 'तळेगाव दाभाडे नगरपरिषद'),
      { lgdCode: '802110' },
    ),
  )

  const wardLetters = [
    ['A', 'अ'],
    ['B', 'ब'],
    ['C', 'क'],
  ] as const
  const wards: string[] = []
  for (let p = 1; p <= 4; p++) {
    const prabhagCode = `PRB-${p}`
    rows.push(
      geo(prabhagCode, 'prabhag', 'ULB-TALEGAON-DABHADE', name(`Prabhag ${p}`, `प्रभाग ${p}`)),
    )
    for (const [en, mr] of wardLetters) {
      const wardCode = `WARD-${p}${en}`
      wards.push(wardCode)
      rows.push(geo(wardCode, 'ward', prabhagCode, name(`Ward ${p}${en}`, `वॉर्ड ${p}${mr}`)))
    }
  }

  // 30 booths over 12 wards: the first 6 wards get 3, the rest 2
  let booth = 101
  wards.forEach((wardCode, w) => {
    for (let b = 0; b < (w < 6 ? 3 : 2); b++, booth++) {
      const room = (booth % 4) + 1
      rows.push(
        geo(
          `BOOTH-${booth}`,
          'booth',
          wardCode,
          name(
            `Booth ${booth} – ZP School, Room ${room}`,
            `मतदान केंद्र ${booth} – जि.प. शाळा, खोली ${room}`,
          ),
          { ecCode: `AC-187/PS-${booth}` },
        ),
      )
    }
  })

  return rows
}

// ---------------------------------------------------------------------------
// Departments, officers, priorities, complaint categories
// ---------------------------------------------------------------------------

const departments: [string, LocalName, string][] = [
  [
    'DEP-WATER',
    name('Water Supply & Sanitation', 'पाणीपुरवठा व स्वच्छता विभाग', 'जल आपूर्ति एवं स्वच्छता विभाग'),
    'S. R. Kulkarni',
  ],
  ['DEP-PWD', name('Public Works', 'सार्वजनिक बांधकाम विभाग', 'लोक निर्माण विभाग'), 'A. B. Deshmukh'],
  [
    'DEP-HEALTH',
    name('Public Health', 'सार्वजनिक आरोग्य विभाग', 'जन स्वास्थ्य विभाग'),
    'Dr. M. K. Patil',
  ],
  [
    'DEP-POWER',
    name('Electricity (MSEDCL)', 'महावितरण (वीज)', 'बिजली विभाग (महावितरण)'),
    'R. S. Jadhav',
  ],
  ['DEP-REVENUE', name('Revenue', 'महसूल विभाग', 'राजस्व विभाग'), 'V. N. Shinde'],
  ['DEP-EDU', name('Education', 'शिक्षण विभाग', 'शिक्षा विभाग'), 'P. D. Gaikwad'],
  ['DEP-AGRI', name('Agriculture', 'कृषी विभाग', 'कृषि विभाग'), 'K. L. Pawar'],
  ['DEP-URBAN', name('Urban Development', 'नगरविकास विभाग', 'नगर विकास विभाग'), 'N. G. More'],
]

const officerNames = [
  'Anita Patil',
  'Rahul Deshmukh',
  'Sunita Kulkarni',
  'Vikas Jadhav',
  'Priya Shinde',
  'Sanjay Pawar',
  'Meera Gaikwad',
  'Arjun More',
  'Kavita Bhosale',
  'Nitin Chavan',
  'Swati Joshi',
  'Ganesh Kale',
  'Pooja Salunkhe',
  'Amol Thorat',
  'Rekha Sawant',
  'Mahesh Kadam',
  'Shweta Nikam',
  'Rohit Wagh',
  'Deepali Mane',
  'Sachin Shelke',
  'Asha Gholap',
  'Vinod Ingale',
  'Neha Bhagat',
  'Prakash Mhatre',
  'Jyoti Lokhande',
]
const designations = [
  'Executive Engineer',
  'Deputy Engineer',
  'Medical Officer',
  'Section Officer',
  'Junior Engineer',
  'Block Development Officer',
  'Tahsildar',
]

const priorities: [string, LocalName, number, number][] = [
  ['CRITICAL', name('Critical', 'अतितातडीचे', 'अति आवश्यक'), 1, 24],
  ['HIGH', name('High', 'उच्च', 'उच्च'), 2, 48],
  ['MEDIUM', name('Medium', 'मध्यम', 'मध्यम'), 3, 72],
  ['LOW', name('Low', 'कमी', 'कम'), 4, 120],
]

type Sub = [string, LocalName, string[], string, number]
const categories: { code: string; name: LocalName; department: string; subs: Sub[] }[] = [
  {
    code: 'CAT-WATER',
    name: name('Water supply', 'पाणीपुरवठा', 'जल आपूर्ति'),
    department: 'DEP-WATER',
    subs: [
      [
        'NO-SUPPLY',
        name('No water supply', 'पाणीपुरवठा बंद', 'पानी की आपूर्ति बंद'),
        ['no water', 'tap dry', 'पाणी नाही'],
        'HIGH',
        48,
      ],
      [
        'CONTAMINATED',
        name('Contaminated water', 'दूषित पाणी', 'दूषित पानी'),
        ['dirty water', 'smell', 'गढूळ पाणी'],
        'CRITICAL',
        24,
      ],
      [
        'LEAKAGE',
        name(
          'Pipeline leakage',
          'ग्रामीण पाणीपुरवठा योजनेच्या मुख्य जलवाहिनीला लागलेली गळती व त्यामुळे होणारा पाण्याचा अपव्यय',
          'पाइपलाइन रिसाव',
        ),
        ['leak', 'pipe burst', 'गळती'],
        'MEDIUM',
        72,
      ],
    ],
  },
  {
    code: 'CAT-ROADS',
    name: name('Roads', 'रस्ते', 'सड़कें'),
    department: 'DEP-PWD',
    subs: [
      ['POTHOLES', name('Potholes', 'खड्डे', 'गड्ढे'), ['pothole', 'खड्डा'], 'MEDIUM', 72],
      [
        'RAIN-DAMAGE',
        name('Road damaged by rain', 'पावसामुळे रस्ता खराब', 'बारिश से सड़क खराब'),
        ['washed away', 'landslide'],
        'HIGH',
        48,
      ],
      [
        'ENCROACHMENT',
        name('Encroachment on road', 'रस्त्यावर अतिक्रमण', 'सड़क पर अतिक्रमण'),
        ['encroachment', 'अतिक्रमण'],
        'LOW',
        120,
      ],
    ],
  },
  {
    code: 'CAT-SANITATION',
    name: name('Sanitation', 'स्वच्छता', 'स्वच्छता'),
    department: 'DEP-WATER',
    subs: [
      [
        'GARBAGE',
        name('Garbage not collected', 'कचरा उचलला नाही', 'कचरा नहीं उठाया गया'),
        ['garbage', 'waste', 'कचरा'],
        'MEDIUM',
        48,
      ],
      [
        'DRAINAGE',
        name('Blocked drainage', 'गटार तुंबले', 'नाली जाम'),
        ['gutter', 'drain', 'गटार'],
        'HIGH',
        48,
      ],
      [
        'TOILET',
        name('Public toilet unclean', 'सार्वजनिक शौचालय अस्वच्छ', 'सार्वजनिक शौचालय गंदा'),
        ['toilet', 'शौचालय'],
        'LOW',
        72,
      ],
    ],
  },
  {
    code: 'CAT-POWER',
    name: name('Electricity', 'वीज', 'बिजली'),
    department: 'DEP-POWER',
    subs: [
      [
        'STREETLIGHT',
        name('Streetlight not working', 'पथदिवा बंद', 'स्ट्रीट लाइट बंद'),
        ['streetlight', 'dark road'],
        'LOW',
        72,
      ],
      [
        'OUTAGE',
        name('Power outage', 'वीजपुरवठा खंडित', 'बिजली गुल'),
        ['no power', 'load shedding', 'लाईट गेली'],
        'HIGH',
        24,
      ],
      [
        'POLE',
        name('Dangerous electric pole', 'धोकादायक विजेचा खांब', 'खतरनाक बिजली का खंभा'),
        ['pole', 'live wire'],
        'CRITICAL',
        24,
      ],
    ],
  },
  {
    code: 'CAT-HEALTH',
    name: name('Health', 'आरोग्य', 'स्वास्थ्य'),
    department: 'DEP-HEALTH',
    subs: [
      [
        'DOCTOR-ABSENT',
        name('PHC doctor absent', 'प्राथमिक आरोग्य केंद्रात डॉक्टर अनुपस्थित', 'पीएचसी में डॉक्टर अनुपस्थित'),
        ['doctor', 'phc'],
        'HIGH',
        24,
      ],
      [
        'MEDICINE',
        name('Medicine shortage', 'औषधांचा तुटवडा', 'दवाइयों की कमी'),
        ['medicine', 'औषध'],
        'HIGH',
        48,
      ],
      [
        'MOSQUITO',
        name('Mosquito breeding', 'डासांची उत्पत्ती', 'मच्छरों का प्रजनन'),
        ['mosquito', 'dengue', 'डास'],
        'MEDIUM',
        72,
      ],
    ],
  },
]

// ---------------------------------------------------------------------------
// Lookups and administration
// ---------------------------------------------------------------------------

export const PERMISSIONS = [
  'masters.manage',
  'complaints.view',
  'complaints.assign',
  'complaints.resolve',
  'reports.view',
  'pii.reveal',
]

/** A fresh, mutable copy of every seed table, keyed by master */
export function createSeed(): Record<string, MasterRecord[]> {
  return {
    geography: buildGeography(),

    department: departments.map(([code, label, headName], i) =>
      record(code, {
        name: label,
        headName,
        email: `${code.slice(4).toLowerCase()}@zp-demo.example.in`,
        phone: `020-2612${String(4100 + i * 37).padStart(4, '0')}`,
      }),
    ),

    officer: officerNames.map((fullName, i) =>
      record(`OFF-${String(i + 1).padStart(3, '0')}`, {
        name: fullName,
        designation: designations[i % designations.length],
        departmentId: departments[i % departments.length]![0],
        districtId: i % 3 === 2 ? 'DIST-NASHIK' : 'DIST-PUNE',
        mobile: `98${String(22013210 + i * 7919).slice(0, 8)}`,
        email: `${fullName.toLowerCase().replace(' ', '.')}@zp-demo.example.in`,
        active: i % 9 !== 4,
      }),
    ),

    priority: priorities.map(([code, label, level, slaHours]) =>
      record(code, { name: label, level, slaHours }),
    ),

    category: categories.flatMap((parent) => [
      record(parent.code, {
        name: parent.name,
        parentId: null,
        keywords: [],
        departmentId: parent.department,
        priorityId: 'MEDIUM',
        slaHours: 72,
      }),
      ...parent.subs.map(([code, label, keywords, priorityId, slaHours]) =>
        record(`${parent.code}-${code}`, {
          name: label,
          parentId: parent.code,
          keywords,
          departmentId: parent.department,
          priorityId,
          slaHours,
        }),
      ),
    ]),

    status: (
      [
        ['NEW', name('New', 'नवीन', 'नया'), false],
        ['ASSIGNED', name('Assigned', 'नियुक्त', 'सौंपा गया'), false],
        ['IN_PROGRESS', name('In progress', 'प्रगतीपथावर', 'प्रगति पर'), false],
        ['ON_HOLD', name('On hold', 'स्थगित', 'रोका गया'), false],
        ['RESOLVED', name('Resolved', 'निराकरण झाले', 'हल किया गया'), false],
        ['CLOSED', name('Closed', 'बंद', 'बंद'), true],
        ['REJECTED', name('Rejected', 'नाकारले', 'अस्वीकृत'), true],
      ] as const
    ).map(([code, label, isFinal], i) => record(code, { name: label, order: i + 1, isFinal })),

    channel: (
      [
        ['CALL', name('Call centre', 'कॉल सेंटर', 'कॉल सेंटर')],
        ['WHATSAPP', name('WhatsApp', 'व्हॉट्सॲप', 'व्हाट्सऐप')],
        ['WEB', name('Web portal', 'वेब पोर्टल', 'वेब पोर्टल')],
        ['APP', name('Mobile app', 'मोबाइल ॲप', 'मोबाइल ऐप')],
        ['WALK_IN', name('Walk-in', 'प्रत्यक्ष भेट', 'व्यक्तिगत रूप से')],
        ['SOCIAL', name('Social media', 'समाजमाध्यम', 'सोशल मीडिया')],
      ] as const
    ).map(([code, label]) => record(code, { name: label })),

    language: (
      [
        ['EN', name('English', 'इंग्रजी', 'अंग्रेज़ी'), 'Latin', 'English'],
        ['HI', name('Hindi', 'हिंदी', 'हिन्दी'), 'Devanagari', 'हिन्दी'],
        ['MR', name('Marathi', 'मराठी', 'मराठी'), 'Devanagari', 'मराठी'],
      ] as const
    ).map(([code, label, script, nativeName]) => record(code, { name: label, script, nativeName })),

    role: (
      [
        ['ADMIN', 'Administrator', PERMISSIONS],
        [
          'SUPERVISOR',
          'Supervisor',
          ['complaints.view', 'complaints.assign', 'reports.view', 'pii.reveal'],
        ],
        ['OPERATOR', 'Call centre operator', ['complaints.view', 'complaints.assign']],
        ['VIEWER', 'Viewer', ['complaints.view', 'reports.view']],
      ] as const
    ).map(([code, label, permissions]) =>
      record(code, { name: label, permissions: [...permissions] }),
    ),

    user: (
      [
        ['USR-001', 'Kiran Desai', 'ADMIN', ''],
        ['USR-002', 'Manisha Pathak', 'SUPERVISOR', 'DEP-WATER'],
        ['USR-003', 'Suresh Naik', 'SUPERVISOR', 'DEP-PWD'],
        ['USR-004', 'Lata Kamble', 'OPERATOR', ''],
        ['USR-005', 'Ajay Rane', 'OPERATOR', ''],
        ['USR-006', 'Varsha Dhole', 'OPERATOR', ''],
        ['USR-007', 'Tushar Bhise', 'VIEWER', 'DEP-HEALTH'],
        ['USR-008', 'Shalini Mohite', 'VIEWER', ''],
      ] as const
    ).map(([code, fullName, roleId, departmentId], i) =>
      record(code, {
        name: fullName,
        email: `${fullName.toLowerCase().replace(' ', '.')}@ems-demo.example.in`,
        mobile: `97${String(30112450 + i * 6151).slice(0, 8)}`,
        roleId,
        departmentId: departmentId || undefined,
      }),
    ),

    cadre: (
      [
        ['Dnyaneshwar Kale', 'Taluka coordinator', 'DIST-PUNE', 'TAL-HAVELI'],
        ['Sarika Wable', 'Booth president', 'DIST-PUNE', 'TAL-HAVELI'],
        ['Yogesh Barne', 'Ward president', 'DIST-PUNE', 'TAL-MAVAL'],
        ['Rupali Hande', 'Volunteer', 'DIST-PUNE', 'TAL-MULSHI'],
        ['Balasaheb Shirsat', 'Taluka coordinator', 'DIST-NASHIK', 'TAL-NIPHAD'],
        ['Chhaya Darade', 'Booth president', 'DIST-NASHIK', 'TAL-SINNAR'],
        ['Rameshwar Gite', 'Volunteer', 'DIST-NASHIK', 'TAL-IGATPURI'],
        ['Komal Sangle', 'Volunteer', 'DIST-NASHIK', 'TAL-NIPHAD'],
        ['Hemant Zende', 'Ward president', 'DIST-PUNE', 'TAL-MAVAL'],
        ['Archana Ugale', 'Booth president', 'DIST-NASHIK', 'TAL-SINNAR'],
      ] as const
    ).map(([fullName, designation, districtId, talukaId], i) =>
      record(`CAD-${String(i + 1).padStart(3, '0')}`, {
        name: fullName,
        designation,
        districtId,
        talukaId,
        mobile: `90${String(11223340 + i * 4517).slice(0, 8)}`,
        joinedOn: `2025-${String((i % 12) + 1).padStart(2, '0')}-15`,
      }),
    ),

    scheme: (
      [
        [
          'SCH-JJM',
          name('Jal Jeevan Mission', 'जल जीवन मिशन', 'जल जीवन मिशन'),
          'DEP-WATER',
          '2019-08-15',
        ],
        [
          'SCH-PMAY-G',
          name(
            'PM Awas Yojana – Gramin',
            'प्रधानमंत्री आवास योजना – ग्रामीण',
            'प्रधानमंत्री आवास योजना – ग्रामीण',
          ),
          'DEP-REVENUE',
          '2016-04-01',
        ],
        [
          'SCH-MJPJAY',
          name(
            'Mahatma Jyotiba Phule Jan Arogya Yojana',
            'महात्मा ज्योतिबा फुले जन आरोग्य योजना',
            'महात्मा ज्योतिबा फुले जन आरोग्य योजना',
          ),
          'DEP-HEALTH',
          '2012-07-02',
        ],
        [
          'SCH-SBM-G',
          name(
            'Swachh Bharat Mission – Gramin',
            'स्वच्छ भारत मिशन – ग्रामीण',
            'स्वच्छ भारत मिशन – ग्रामीण',
          ),
          'DEP-WATER',
          '2014-10-02',
        ],
        [
          'SCH-MGSY',
          name(
            'Mukhyamantri Gram Sadak Yojana',
            'मुख्यमंत्री ग्राम सडक योजना',
            'मुख्यमंत्री ग्राम सड़क योजना',
          ),
          'DEP-PWD',
          '2015-04-01',
        ],
        [
          'SCH-SHETTALE',
          name('Magel Tyala Shettale', 'मागेल त्याला शेततळे', 'मांगे उसे खेत तालाब'),
          'DEP-AGRI',
          '2016-02-17',
        ],
      ] as const
    ).map(([code, label, departmentId, startDate]) =>
      record(code, { name: label, departmentId, startDate, description: '' }),
    ),

    holiday: (
      [
        ['HOL-2026-XMAS', 'Christmas', '2026-12-25', 'public'],
        ['HOL-2027-REPUBLIC', 'Republic Day', '2027-01-26', 'public'],
        ['HOL-2027-SHIVAJI', 'Chhatrapati Shivaji Maharaj Jayanti', '2027-02-19', 'public'],
        ['HOL-2027-AMBEDKAR', 'Dr. Babasaheb Ambedkar Jayanti', '2027-04-14', 'public'],
        ['HOL-2027-MAHARASHTRA', 'Maharashtra Day', '2027-05-01', 'public'],
        ['HOL-2027-INDEPENDENCE', 'Independence Day', '2027-08-15', 'public'],
        ['HOL-2027-GANDHI', 'Gandhi Jayanti', '2027-10-02', 'public'],
        ['HOL-2027-ZP-FOUNDATION', 'Zilla Parishad Foundation Day', '2027-05-01', 'local'],
      ] as const
    ).map(([code, label, date, type]) => record(code, { name: label, date, type })),

    template: (
      [
        [
          'TPL-ACK-SMS',
          'Complaint registered',
          'SMS',
          'EN',
          'Dear {citizen_name}, your complaint {ticket_no} about {category} is registered. Track it at {link}',
        ],
        [
          'TPL-ACK-WA-MR',
          'तक्रार नोंदणी',
          'WHATSAPP',
          'MR',
          'नमस्कार {citizen_name}, आपली तक्रार {ticket_no} ({category}) नोंदवली आहे. स्थिती पाहा: {link}',
        ],
        [
          'TPL-ASSIGNED',
          'Complaint assigned',
          'SMS',
          'EN',
          'Complaint {ticket_no} is assigned to {officer_name}, {department}. Expected by {due_date}.',
        ],
        [
          'TPL-RESOLVED-HI',
          'शिकायत हल',
          'SMS',
          'HI',
          'प्रिय {citizen_name}, आपकी शिकायत {ticket_no} की स्थिति: {status}',
        ],
        [
          'TPL-ESCALATION',
          'SLA breached',
          'EMAIL',
          'EN',
          'Complaint {ticket_no} in {department} has crossed its SLA ({due_date}). Please act today.',
        ],
      ] as const
    ).map(([code, label, channel, languageId, body]) =>
      record(code, { name: label, channel, languageId, body }),
    ),
  }
}
