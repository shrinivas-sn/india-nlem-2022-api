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
];
