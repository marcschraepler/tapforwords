// Isolated discovery prototype with made-up data: unsigned, without an account, not part of the app.
// Usage: node experiments/wallet/prototype.mjs
const karte = {
  titel: 'Ich habe eine Aphasie.',
  bitten: ['Bitte lassen Sie mir Zeit zum Antworten.', 'Bitte sprechen Sie langsam und deutlich.'],
  vertrauensperson: 'Beispiel Person, 0000 000000',
};
const seriennummer = 'PROTOTYP-0001';

/** Apple: content of pass.json. Installation still needs pass type ID, certificate, manifest and signature. */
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

/** Google: Generic Object. According to the policy, health information needs approval from Google. */
const google = {
  id: `0000000000000000000.${seriennummer}`,
  classId: '0000000000000000000.prototyp',
  cardTitle: de('Aphasiekarte'),
  header: de(karte.titel),
  textModulesData: [...karte.bitten.map((body, i) => ({ id: `bitte${i}`, header: 'Bitte', body })), { id: 'person', header: 'Vertrauensperson', body: karte.vertrauensperson }],
};

process.stdout.write(`${JSON.stringify({ apple, google }, null, 2)}\n`);
