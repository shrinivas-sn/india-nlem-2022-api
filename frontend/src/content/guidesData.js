export const GUIDES = [
  {
    id: 'querying-pst-levels-and-therapeutic-sections',
    shortTitle: 'P/S/T Levels & Sections',
    title: 'Filtering Schedule I Medicines by P/S/T Healthcare Level and Section',
    date: '2026-12-06',
    readTime: '3 min read',
    summary:
      'Combine section, dosage, and level (P Primary, S Secondary, T Tertiary) filters on GET /v1/medicines with exact serial lookup.',
    sections: [
      {
        heading: 'Lookup by Schedule I serial or healthcare tier',
        paragraphs: [
          'Every medicine in NLEM 2022 carries a hierarchical Schedule I serial (e.g. 1.1.1 Halothane, 1.1.3 Ketamine, 25.1.5 Ringer lactate) plus P, S, and/or T healthcare levels.',
          'Call GET /v1/medicines/:serial for an exact item, or filter /v1/medicines with level=P, level=S, or level=T alongside section numbers (1..29) or dosage form substrings.',
        ],
        code: 'curl -s "https://india-nlem-2022-api.vercel.app/v1/medicines/1.1.3"',
        responseSnippet: {
          success: true,
          data: {
            serial: '1.1.3',
            name: 'Ketamine',
            levels: ['P', 'S', 'T'],
            dosage_forms: ['Injection 10 mg/mL', 'Injection 50 mg/mL'],
            section_no: '1',
            section_title: 'Medicines used in Anaesthesia',
          },
        },
      },
      {
        heading: 'Distinct from ceiling price lookups',
        paragraphs: [
          'This API intentionally indexes clinical Schedule I composition, P/S/T healthcare tiering, and approved dosage forms from Gazette S.O. 5249(E). It does not publish DPCO retail ceiling prices in Rupees.',
        ],
        code: 'curl -s "https://india-nlem-2022-api.vercel.app/v1/medicines?level=P&dosage=Injection&limit=5"',
      },
    ],
  },
  {
    id: 'why-a-medicine-appears-more-than-once-in-nlem-2022',
    shortTitle: 'Repeated Medicines',
    title: 'Why a Medicine Can Appear More Than Once in NLEM 2022',
    date: '2026-12-06',
    readTime: '3 min read',
    summary: 'NLEM 2022 lists some medicines under several sections. Use the serial as the key and group by name when you need one entry.',
    sections: [
      {
        heading: 'One name, several serials',
        paragraphs: [
          'Schedule I lists a medicine once for each use. Paracetamol has three entries: 2.1.5 with the analgesics, 5.2.3 with the antimigraine medicines, and 27.4 with the medicines for COVID-19 management. The dosage forms can differ between entries.',
        ],
        code: 'curl -s "https://india-nlem-2022-api.vercel.app/v1/medicines?q=paracetamol"',
        responseSnippet: {
          success: true,
          data: [
            {
              serial: '2.1.5',
              name: 'Paracetamol',
              section_no: '2',
            },
            {
              serial: '5.2.3',
              name: 'Paracetamol',
              section_no: '5',
            },
            {
              serial: '27.4',
              name: 'Paracetamol',
              section_no: '27',
            },
          ],
        },
      },
      {
        heading: 'Pick the right key',
        paragraphs: [
          'Store the serial, because it is unique. To build a list of distinct medicines, group the records by name and merge their dosage_forms.',
        ],
        code: 'curl -s "https://india-nlem-2022-api.vercel.app/v1/medicines/5.2.3"',
      },
    ],
  },
  {
    id: 'searching-nlem-2022-by-dosage-form-and-section',
    shortTitle: 'Dosage Forms & Sections',
    title: 'Searching NLEM 2022 by Dosage Form, Section and Subsection',
    date: '2026-12-06',
    readTime: '3 min read',
    summary: 'Find medicines by form, such as suppository or injection, and take section numbers and subsections from /v1/sections.',
    sections: [
      {
        heading: 'Search the dosage forms',
        paragraphs: [
          'The dosage filter matches any part of the listed forms and strengths, so dosage=suppository and dosage=500 mg both work. Combine it with level to see what is listed for primary (P), secondary (S) or tertiary (T) care.',
        ],
        code: 'curl -s "https://india-nlem-2022-api.vercel.app/v1/medicines?dosage=suppository"',
      },
      {
        heading: 'Filter by section',
        paragraphs: [
          'GET /v1/sections returns each section with its subsections and medicine_count. Send the number, as in section=6, or part of a title, as in section=migraine. Titles are matched against subsections too.',
          'A section that does not exist returns HTTP 404 with the valid section numbers.',
        ],
        code: 'curl -s "https://india-nlem-2022-api.vercel.app/v1/medicines?section=migraine"',
      },
    ],
  },
];
