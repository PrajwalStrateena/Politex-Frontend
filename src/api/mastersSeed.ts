import type { GeoLevel, LocalName, MasterRecord } from './mastersApi'

/**
 * Mock seed for ONE constituency deployment: 217 – Sangamner (Ahilyanagar
 * district, Shirdi Lok Sabha). The product is sold to one MLA at a time, so
 * every master here is scoped to that constituency.
 *
 * SAMPLE DATA: village and place names are real Sangamner-area names, but how
 * they are grouped into ZP gats, PS gans and Gram Panchayats, the booth list,
 * voter counts, codes (LGD, EC), phone numbers and people are illustrative.
 * Load the official lists (EC Form 20 / part list, LGD directory) through each
 * master's CSV import, or replace this file, for a real deployment.
 */

// ---------------------------------------------------------------------------
// Constituency profile — the one thing that changes per customer
// ---------------------------------------------------------------------------

export const CONSTITUENCY = {
  acNumber: 217,
  code: 'AC-217',
  name: { en: 'Sangamner', hi: 'संगमनेर', mr: 'संगमनेर' },
  district: { en: 'Ahilyanagar', hi: 'अहिल्यानगर', mr: 'अहिल्यानगर' },
  lokSabha: 'Shirdi',
  state: 'Maharashtra',
  reservation: 'General',
}

/** Rural: Constituency > ZP gat > PS gan > Gram Panchayat > Village > Booth. Urban: Constituency > Municipal Council > Prabhag > Booth. */
export const GEO_LEVELS: Record<GeoLevel, { label: string; children: GeoLevel[] }> = {
  constituency: { label: 'Assembly constituency', children: ['zp_group', 'ulb'] },
  zp_group: { label: 'ZP gat', children: ['ps_gan'] },
  ps_gan: { label: 'PS gan', children: ['gp'] },
  gp: { label: 'Gram Panchayat', children: ['village'] },
  village: { label: 'Village', children: ['booth'] },
  ulb: { label: 'Municipal Council', children: ['prabhag'] },
  prabhag: { label: 'Prabhag', children: ['booth'] },
  booth: { label: 'Polling booth', children: [] },
}

const UPDATED_AT = '2026-12-01T09:30:00.000Z'

const name = (en: string, mr: string, hi = mr): LocalName => ({ en, hi, mr })
const slug = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function record(code: string, fields: Record<string, unknown>): MasterRecord {
  return { id: code, code, active: true, usageCount: 0, updatedAt: UPDATED_AT, ...fields }
}

// ---------------------------------------------------------------------------
// Geography (sample grouping — see note at the top)
// ---------------------------------------------------------------------------

type Village = [string, string]
/** ZP gat → PS gans → Gram Panchayats (first village is the GP seat) */
const rural: { gat: Village; gans: { gan: Village; gps: Village[][] }[] }[] = [
  {
    gat: ['Ashvi Bk', 'आश्वी बुद्रुक'],
    gans: [
      {
        gan: ['Ashvi Bk', 'आश्वी बुद्रुक'],
        gps: [
          [
            ['Ashvi Bk', 'आश्वी बुद्रुक'],
            ['Ashvi Kh', 'आश्वी खुर्द'],
          ],
          [
            ['Shibalapur', 'शिबलापूर'],
            ['Ojhar Kh', 'ओझर खुर्द'],
          ],
        ],
      },
      {
        gan: ['Pemgiri', 'पेमगिरी'],
        gps: [
          [
            ['Pemgiri', 'पेमगिरी'],
            ['Kolhewadi', 'कोल्हेवाडी'],
          ],
          [
            ['Nimgaon Jali', 'निमगाव जाळी'],
            ['Chikhali', 'चिखली'],
          ],
        ],
      },
    ],
  },
  {
    gat: ['Talegaon Dighe', 'तळेगाव दिघे'],
    gans: [
      {
        gan: ['Talegaon Dighe', 'तळेगाव दिघे'],
        gps: [
          [
            ['Talegaon Dighe', 'तळेगाव दिघे'],
            ['Kasara Dumala', 'कासारा दुमाला'],
          ],
          [
            ['Wadgaon Pan', 'वडगाव पान'],
            ['Kokangaon', 'कोकणगाव'],
          ],
        ],
      },
      {
        gan: ['Jorve', 'जोर्वे'],
        gps: [
          [
            ['Jorve', 'जोर्वे'],
            ['Rajapur', 'राजापूर'],
          ],
          [
            ['Nimon', 'निमोण'],
            ['Kauthe Kamleshwar', 'कौठे कमळेश्वर'],
          ],
        ],
      },
    ],
  },
  {
    gat: ['Ghulewadi', 'घुलेवाडी'],
    gans: [
      {
        gan: ['Ghulewadi', 'घुलेवाडी'],
        gps: [
          [
            ['Ghulewadi', 'घुलेवाडी'],
            ['Gunjalwadi', 'गुंजाळवाडी'],
          ],
          [
            ['Sangamner Kh', 'संगमनेर खुर्द'],
            ['Malunje', 'मालुंजे'],
          ],
        ],
      },
      {
        gan: ['Samnapur', 'समनापूर'],
        gps: [
          [
            ['Samnapur', 'समनापूर'],
            ['Chandanapuri', 'चंदनापुरी'],
          ],
          [
            ['Dhandarphal Bk', 'धांदरफळ बुद्रुक'],
            ['Pimparne', 'पिंपरणे'],
          ],
        ],
      },
    ],
  },
  {
    gat: ['Sakur', 'साकुर'],
    gans: [
      {
        gan: ['Sakur', 'साकुर'],
        gps: [
          [
            ['Sakur', 'साकुर'],
            ['Hiwargaon Pavsa', 'हिवरगाव पावसा'],
          ],
          [
            ['Bota', 'बोटा'],
            ['Mandve Bk', 'मांडवे बुद्रुक'],
          ],
        ],
      },
      {
        gan: ['Ghargaon', 'घारगाव'],
        gps: [
          [
            ['Ghargaon', 'घारगाव'],
            ['Akalapur', 'आकलापूर'],
          ],
          [
            ['Sarole Pathar', 'सारोळे पठार'],
            ['Dolasane', 'डोळासणे'],
          ],
        ],
      },
    ],
  },
]

const PRABHAGS = 6
const BOOTHS_PER_PRABHAG = 2

/** Deterministic sample voter count per booth (650–1,349) */
const voters = (n: number) => 650 + ((n * 7919) % 700)

function buildGeography(): MasterRecord[] {
  const rows: MasterRecord[] = []
  const geo = (
    code: string,
    level: GeoLevel,
    parentId: string | null,
    label: LocalName,
    extra: Record<string, unknown> = {},
  ) => rows.push(record(code, { name: label, level, parentId, ...extra }))

  geo(
    CONSTITUENCY.code,
    'constituency',
    null,
    name('217 – Sangamner Assembly Constituency', '२१७ – संगमनेर विधानसभा मतदारसंघ'),
    { ecCode: CONSTITUENCY.code },
  )

  let booth = 0
  const addBooth = (parentId: string, en: string, mr: string) => {
    booth++
    const no = String(booth).padStart(3, '0')
    geo(`BOOTH-${no}`, 'booth', parentId, name(`${no} – ${en}`, `${no} – ${mr}`), {
      ecCode: `${CONSTITUENCY.code}/PS-${no}`,
      voterCount: voters(booth),
    })
  }

  let lgd = 563400
  for (const { gat, gans } of rural) {
    const gatCode = `ZPG-${slug(gat[0])}`
    geo(gatCode, 'zp_group', CONSTITUENCY.code, name(`${gat[0]} ZP gat`, `${gat[1]} जि.प. गट`))
    for (const { gan, gps } of gans) {
      const ganCode = `PSG-${slug(gan[0])}`
      geo(ganCode, 'ps_gan', gatCode, name(`${gan[0]} PS gan`, `${gan[1]} पं.स. गण`))
      for (const villages of gps) {
        const [seatEn, seatMr] = villages[0]!
        const gpCode = `GP-${slug(seatEn)}`
        geo(gpCode, 'gp', ganCode, name(`${seatEn} Gram Panchayat`, `${seatMr} ग्रामपंचायत`), {
          lgdCode: String(++lgd),
        })
        for (const [en, mr] of villages) {
          const villageCode = `VIL-${slug(en)}`
          geo(villageCode, 'village', gpCode, name(en, mr), { lgdCode: String(++lgd) })
          addBooth(villageCode, `Z.P. Primary School, ${en}`, `जि.प. प्राथमिक शाळा, ${mr}`)
        }
      }
    }
  }

  geo(
    'ULB-SANGAMNER',
    'ulb',
    CONSTITUENCY.code,
    name('Sangamner Municipal Council', 'संगमनेर नगरपरिषद'),
    {
      lgdCode: '802254',
    },
  )
  for (let p = 1; p <= PRABHAGS; p++) {
    const prabhagCode = `PRB-${p}`
    geo(prabhagCode, 'prabhag', 'ULB-SANGAMNER', name(`Prabhag ${p}`, `प्रभाग ${p}`))
    for (let b = 1; b <= BOOTHS_PER_PRABHAG; b++) {
      const school = (p - 1) * BOOTHS_PER_PRABHAG + b
      addBooth(
        prabhagCode,
        `Nagar Parishad School No. ${school}, Prabhag ${p}`,
        `नगरपरिषद शाळा क्र. ${school}, प्रभाग ${p}`,
      )
    }
  }
  return rows
}

// ---------------------------------------------------------------------------
// Government offices the MLA's office follows up with
// ---------------------------------------------------------------------------

const departments: [string, LocalName, string][] = [
  [
    'DEP-TAHSIL',
    name('Tahsil Office, Sangamner', 'तहसील कार्यालय, संगमनेर', 'तहसील कार्यालय, संगमनेर'),
    'Tahsildar',
  ],
  [
    'DEP-PS',
    name('Panchayat Samiti, Sangamner', 'पंचायत समिती, संगमनेर', 'पंचायत समिति, संगमनेर'),
    'Block Development Officer',
  ],
  [
    'DEP-NP',
    name('Sangamner Municipal Council', 'संगमनेर नगरपरिषद', 'संगमनेर नगर परिषद'),
    'Chief Officer',
  ],
  [
    'DEP-MSEDCL',
    name('MSEDCL Sangamner Division', 'महावितरण, संगमनेर विभाग', 'महावितरण, संगमनेर विभाग'),
    'Executive Engineer',
  ],
  [
    'DEP-PWD',
    name(
      'Public Works Sub-division, Sangamner',
      'सार्वजनिक बांधकाम उपविभाग, संगमनेर',
      'लोक निर्माण उपविभाग, संगमनेर',
    ),
    'Deputy Engineer',
  ],
  [
    'DEP-ZP-WATER',
    name(
      'ZP Rural Water Supply, Sangamner',
      'जि.प. ग्रामीण पाणीपुरवठा उपविभाग, संगमनेर',
      'जि.प. ग्रामीण जल आपूर्ति, संगमनेर',
    ),
    'Deputy Engineer',
  ],
  [
    'DEP-HEALTH',
    name('Sub-District Hospital, Sangamner', 'उपजिल्हा रुग्णालय, संगमनेर', 'उप-जिला अस्पताल, संगमनेर'),
    'Medical Superintendent',
  ],
  [
    'DEP-IRRIGATION',
    name('Irrigation – Pravara Canals', 'जलसंपदा विभाग – प्रवरा कालवे', 'जल संसाधन विभाग – प्रवरा नहरें'),
    'Executive Engineer',
  ],
  [
    'DEP-AGRI',
    name('Taluka Agriculture Office', 'तालुका कृषी अधिकारी कार्यालय', 'तालुका कृषि अधिकारी कार्यालय'),
    'Taluka Agriculture Officer',
  ],
  [
    'DEP-SUPPLY',
    name('Supply (Ration) Office', 'पुरवठा विभाग, तहसील कार्यालय', 'आपूर्ति (राशन) कार्यालय'),
    'Supply Inspector',
  ],
  [
    'DEP-WCD',
    name(
      'Child Development Project Office (ICDS)',
      'एकात्मिक बाल विकास प्रकल्प कार्यालय',
      'एकीकृत बाल विकास परियोजना कार्यालय',
    ),
    'Child Development Project Officer',
  ],
  [
    'DEP-POLICE',
    name('Sangamner Police', 'संगमनेर पोलीस', 'संगमनेर पुलिस'),
    'Sub-Divisional Police Officer',
  ],
]

const priorities: [string, LocalName, number, number][] = [
  ['CRITICAL', name('Critical', 'अतितातडीचे', 'अति आवश्यक'), 1, 24],
  ['HIGH', name('High', 'उच्च', 'उच्च'), 2, 48],
  ['MEDIUM', name('Medium', 'मध्यम', 'मध्यम'), 3, 72],
  ['LOW', name('Low', 'कमी', 'कम'), 4, 120],
]

/** Flat list of complaint categories: [code, name, default department, default priority] */
const categories: [string, LocalName, string, string][] = [
  [
    'CAT-WATER',
    name('Drinking water / tanker', 'पिण्याचे पाणी / टँकर', 'पेयजल / टैंकर'),
    'DEP-ZP-WATER',
    'CRITICAL',
  ],
  [
    'CAT-PIPELINE',
    name('Pipeline leakage', 'जलवाहिनी गळती', 'पाइपलाइन रिसाव'),
    'DEP-ZP-WATER',
    'MEDIUM',
  ],
  [
    'CAT-JJM',
    name('Jal Jeevan Mission work pending', 'जल जीवन मिशन काम अपूर्ण', 'जल जीवन मिशन काम अधूरा'),
    'DEP-ZP-WATER',
    'MEDIUM',
  ],
  [
    'CAT-SATBARA',
    name('7/12 extract correction', 'सातबारा उतारा दुरुस्ती', '7/12 उतारा सुधार'),
    'DEP-TAHSIL',
    'MEDIUM',
  ],
  [
    'CAT-FERFAR',
    name('Mutation (ferfar) pending', 'फेरफार नोंद प्रलंबित', 'नामांतरण (फेरफार) लंबित'),
    'DEP-TAHSIL',
    'MEDIUM',
  ],
  [
    'CAT-CERTIFICATE',
    name('Income / caste certificate', 'उत्पन्न / जात दाखला', 'आय / जाति प्रमाणपत्र'),
    'DEP-TAHSIL',
    'HIGH',
  ],
  ['CAT-ROAD', name('Village road repair', 'गाव रस्ता दुरुस्ती', 'गांव सड़क मरम्मत'), 'DEP-PWD', 'MEDIUM'],
  [
    'CAT-CULVERT',
    name('Bridge / culvert damaged', 'पूल / मोरी नादुरुस्त', 'पुल / पुलिया क्षतिग्रस्त'),
    'DEP-PWD',
    'HIGH',
  ],
  [
    'CAT-TRANSFORMER',
    name('Transformer (DP) failed', 'रोहित्र (डीपी) नादुरुस्त', 'ट्रांसफार्मर खराब'),
    'DEP-MSEDCL',
    'CRITICAL',
  ],
  [
    'CAT-AGRI-PUMP',
    name('Farm pump supply hours', 'शेतीपंप वीजपुरवठा', 'कृषि पंप बिजली आपूर्ति'),
    'DEP-MSEDCL',
    'HIGH',
  ],
  [
    'CAT-LADKI-BAHIN',
    name('Ladki Bahin instalment', 'लाडकी बहीण हप्ता', 'लाडकी बहिण किस्त'),
    'DEP-WCD',
    'HIGH',
  ],
  ['CAT-RATION', name('Ration card', 'शिधापत्रिका', 'राशन कार्ड'), 'DEP-SUPPLY', 'MEDIUM'],
  [
    'CAT-CROP-INSURANCE',
    name('Crop insurance claim', 'पीक विमा दावा', 'फसल बीमा दावा'),
    'DEP-AGRI',
    'HIGH',
  ],
  [
    'CAT-CANAL',
    name('Canal water rotation', 'कालवा पाणी आवर्तन', 'नहर पानी रोटेशन'),
    'DEP-IRRIGATION',
    'HIGH',
  ],
  [
    'CAT-HEALTH',
    name('Hospital / health service', 'रुग्णालय / आरोग्य सेवा', 'अस्पताल / स्वास्थ्य सेवा'),
    'DEP-HEALTH',
    'HIGH',
  ],
  ['CAT-OTHER', name('Other', 'इतर', 'अन्य'), 'DEP-PS', 'LOW'],
]

/** Sample complaints: [category, department, priority, complaint] */
const complaints: [string, string, string, string][] = [
  [
    'CAT-WATER',
    'DEP-ZP-WATER',
    'CRITICAL',
    'आश्वी खुर्द येथे गेल्या दहा दिवसांपासून पिण्याचे पाणी नाही. तातडीने टँकर सुरू करावा.',
  ],
  [
    'CAT-TRANSFORMER',
    'DEP-MSEDCL',
    'CRITICAL',
    'Transformer near Jorve school burnt three days ago; about 40 farm pumps are without power.',
  ],
  [
    'CAT-FERFAR',
    'DEP-TAHSIL',
    'MEDIUM',
    'वडिलांच्या निधनानंतर वारस नोंदीचा फेरफार सहा महिन्यांपासून प्रलंबित आहे (गट नं. 214, समनापूर).',
  ],
  [
    'CAT-LADKI-BAHIN',
    'DEP-WCD',
    'HIGH',
    'लाडकी बहीण योजनेचा मागील महिन्याचा हप्ता खात्यात जमा झालेला नाही.',
  ],
  [
    'CAT-ROAD',
    'DEP-PWD',
    'MEDIUM',
    'Road from Sakur to Hiwargaon Pavsa washed out in the rains; the school bus cannot pass.',
  ],
  [
    'CAT-CANAL',
    'DEP-IRRIGATION',
    'HIGH',
    'प्रवरा कालव्याचे आवर्तन निमोण परिसरातील शेतांपर्यंत पोहोचलेले नाही.',
  ],
  [
    'CAT-RATION',
    'DEP-SUPPLY',
    'MEDIUM',
    'नवीन शिधापत्रिकेसाठी अर्ज करून तीन महिने झाले, अद्याप कार्ड मिळाले नाही.',
  ],
  [
    'CAT-CERTIFICATE',
    'DEP-TAHSIL',
    'HIGH',
    'Income certificate needed for a scholarship; the application has been pending at the Setu centre for 3 weeks.',
  ],
]

// ---------------------------------------------------------------------------
// MLA office: roles, staff, party cadre
// ---------------------------------------------------------------------------

export const PERMISSIONS = [
  'masters.manage',
  'grievances.view',
  'grievances.assign',
  'grievances.close',
  'cadre.manage',
  'reports.view',
  'pii.reveal',
]

/** MLA office contact used in the constituency profile */
const MLA_OFFICE_PHONE = '02425-22xxxx'

/** A fresh, mutable copy of every seed table, keyed by master */
export function createSeed(): Record<string, MasterRecord[]> {
  return {
    constituency: [
      record(CONSTITUENCY.code, {
        acNumber: CONSTITUENCY.acNumber,
        name: CONSTITUENCY.name,
        district: CONSTITUENCY.district.en,
        lokSabha: CONSTITUENCY.lokSabha,
        state: CONSTITUENCY.state,
        reservation: CONSTITUENCY.reservation,
        mlaName: 'To be set at onboarding',
        officeAddress: 'MLA Public Relations Office, Sangamner',
        officePhone: MLA_OFFICE_PHONE,
      }),
    ],

    geography: buildGeography(),

    department: departments.map(([code, label, headDesignation]) =>
      record(code, {
        name: label,
        headName: headDesignation,
        email: `${code.slice(4).toLowerCase()}@sangamner-demo.example.in`,
        phone: '02425-2xxxxx',
      }),
    ),

    priority: priorities.map(([code, label, level, slaHours]) =>
      record(code, { name: label, level, slaHours }),
    ),

    category: categories.map(([code, label, departmentId, priorityId]) =>
      record(code, { name: label, departmentId, priorityId }),
    ),

    complaint: complaints.map(([categoryId, departmentId, priorityId, description], i) => ({
      ...record(`CMP-${String(i + 1).padStart(4, '0')}`, {
        categoryId,
        departmentId,
        priorityId,
        description,
      }),
      updatedAt: `2026-12-${String(i + 3).padStart(2, '0')}T10:30:00.000Z`,
    })),

    status: (
      [
        ['NEW', name('New', 'नवीन', 'नया'), false],
        ['FORWARDED', name('Forwarded to department', 'विभागाकडे पाठवले', 'विभाग को भेजा'), false],
        [
          'FOLLOW_UP',
          name('Follow-up with officer', 'अधिकाऱ्यांकडे पाठपुरावा', 'अधिकारी से अनुवर्ती'),
          false,
        ],
        ['RESOLVED', name('Resolved', 'निराकरण झाले', 'हल किया गया'), false],
        [
          'CLOSED',
          name('Closed – citizen informed', 'बंद – नागरिकास कळवले', 'बंद – नागरिक को सूचित'),
          true,
        ],
        ['OUT_OF_SCOPE', name('Outside jurisdiction', 'कार्यक्षेत्राबाहेर', 'क्षेत्राधिकार से बाहर'), true],
      ] as const
    ).map(([code, label, isFinal], i) => record(code, { name: label, order: i + 1, isFinal })),

    language: (
      [
        ['MR', name('Marathi', 'मराठी', 'मराठी'), 'Devanagari', 'मराठी'],
        ['HI', name('Hindi', 'हिंदी', 'हिन्दी'), 'Devanagari', 'हिन्दी'],
        ['EN', name('English', 'इंग्रजी', 'अंग्रेज़ी'), 'Latin', 'English'],
      ] as const
    ).map(([code, label, script, nativeName]) => record(code, { name: label, script, nativeName })),

    role: (
      [
        ['MLA', 'MLA', PERMISSIONS],
        ['PA', 'Personal assistant', PERMISSIONS],
        [
          'OFFICE_HEAD',
          'Office coordinator',
          [
            'grievances.view',
            'grievances.assign',
            'grievances.close',
            'reports.view',
            'pii.reveal',
          ],
        ],
        ['OPERATOR', 'Data entry operator', ['grievances.view', 'grievances.assign']],
        ['FIELD', 'Field coordinator', ['grievances.view', 'cadre.manage']],
        ['VIEWER', 'Viewer', ['grievances.view', 'reports.view']],
      ] as const
    ).map(([code, label, permissions]) =>
      record(code, { name: label, permissions: [...permissions] }),
    ),

    user: (
      [
        ['USR-001', 'MLA (account)', 'MLA'],
        ['USR-002', 'Sandeep Navale', 'PA'],
        ['USR-003', 'Manisha Deshmukh', 'OFFICE_HEAD'],
        ['USR-004', 'Lata Kamble', 'OPERATOR'],
        ['USR-005', 'Ajay Gunjal', 'OPERATOR'],
        ['USR-006', 'Tushar Wakchaure', 'FIELD'],
        ['USR-007', 'Shalini Mohite', 'VIEWER'],
      ] as const
    ).map(([code, fullName, roleId], i) =>
      record(code, {
        name: fullName,
        email: `${code.toLowerCase()}@sangamner-demo.example.in`,
        mobile: `97${String(30112450 + i * 6151).slice(0, 8)}`,
        roleId,
      }),
    ),

    cadre: (
      [
        ['Dnyaneshwar Kale', 'ZP gat pramukh', 'ZPG-ASHVI-BK', '', '', ''],
        [
          'Sarika Wable',
          'Booth pramukh',
          'ZPG-ASHVI-BK',
          'PSG-ASHVI-BK',
          'GP-ASHVI-BK',
          'BOOTH-001',
        ],
        ['Yogesh Barne', 'PS gan pramukh', 'ZPG-TALEGAON-DIGHE', 'PSG-JORVE', '', ''],
        [
          'Rupali Hande',
          'Village pramukh',
          'ZPG-TALEGAON-DIGHE',
          'PSG-TALEGAON-DIGHE',
          'GP-WADGAON-PAN',
          '',
        ],
        ['Balasaheb Shirsat', 'ZP gat pramukh', 'ZPG-SAKUR', '', '', ''],
        ['Chhaya Darade', 'Booth pramukh', 'ZPG-SAKUR', 'PSG-GHARGAON', 'GP-GHARGAON', 'BOOTH-025'],
        ['Rameshwar Gite', 'Village pramukh', 'ZPG-GHULEWADI', 'PSG-SAMNAPUR', 'GP-SAMNAPUR', ''],
        [
          'Komal Sangle',
          'Booth pramukh',
          'ZPG-GHULEWADI',
          'PSG-GHULEWADI',
          'GP-GHULEWADI',
          'BOOTH-017',
        ],
        ['Hemant Zende', 'Prabhag pramukh', '', '', '', 'BOOTH-033'],
        ['Archana Ugale', 'Booth pramukh', '', '', '', 'BOOTH-036'],
      ] as const
    ).map(([fullName, designation, zpGroupId, psGanId, gpId, boothId], i) =>
      record(`CAD-${String(i + 1).padStart(3, '0')}`, {
        name: fullName,
        designation,
        zpGroupId: zpGroupId || undefined,
        psGanId: psGanId || undefined,
        gpId: gpId || undefined,
        boothId: boothId || undefined,
        mobile: `90${String(11223340 + i * 4517).slice(0, 8)}`,
        joinedOn: `2025-${String((i % 12) + 1).padStart(2, '0')}-15`,
      }),
    ),
  }
}
