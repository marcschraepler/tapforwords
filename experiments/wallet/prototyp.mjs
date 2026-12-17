// Isolierter Discovery-Prototyp mit erfundenen Daten: unsigniert, ohne Konto, nicht Teil der App.
// Aufruf: node experiments/wallet/prototyp.mjs
const karte = {
  titel: 'Ich habe eine Aphasie.',
  bitten: ['Bitte lassen Sie mir Zeit zum Antworten.', 'Bitte sprechen Sie langsam und deutlich.'],
  vertrauensperson: 'Beispiel Person, 0000 000000',
};
const seriennummer = 'PROTOTYP-0001';

/** Apple: Inhalt von pass.json. Zum Installieren fehlen Pass Type ID, Zertifikat, Manifest und Signatur. */
const apple = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.example.prototyp',
  teamIdentifier: 'EXAMPLE',
  serialNumber: seriennummer,
  organizationName: 'Prototyp',
  description: 'Aphasiekarte (Prototyp)',
  generic: {
    primaryFields: [{ key: 'titel', label: 'Aphasiekarte', value: karte.titel }],
    secondaryFields: karte.bitten.map((value, i) => ({ key: `bitte${i}`, label: 'Bitte', value })),
    backFields: [{ key: 'person', label: 'Vertrauensperson', value: karte.vertrauensperson }],
  },
};

const de = (value) => ({ defaultValue: { language: 'de', value } });

/** Google: Generic Object. Gesundheitsangaben brauchen laut Richtlinie eine Freigabe von Google. */
const google = {
  id: `0000000000000000000.${seriennummer}`,
  classId: '0000000000000000000.prototyp',
  cardTitle: de('Aphasiekarte'),
  header: de(karte.titel),
  textModulesData: [...karte.bitten.map((body, i) => ({ id: `bitte${i}`, header: 'Bitte', body })), { id: 'person', header: 'Vertrauensperson', body: karte.vertrauensperson }],
};

process.stdout.write(`${JSON.stringify({ apple, google }, null, 2)}\n`);
