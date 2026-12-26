/**
 * The three pages for professionals: overview, “Design and evidence”, “Research and collaboration”.
 * German and English are Marc's wording (26.12.2026); the other languages follow them. No text may claim an effect of the app,
 * and studies are only named on the research page of the website, see docs/research-evidence.md.
 */
import type { Language } from './bases';

type Section = [title: string, text: string];

export interface ProfessionalTexts {
  overview: {
    intro: string;
    approach: string;
    approachList: [string, string, string, string];
    foundation: string;
    foundationText: string;
    notEvaluated: string;
    complement: string;
  };
  design: {
    intro: string;
    /** Choices, personal content, modes, access, partners. */
    sections: [Section, Section, Section, Section, Section];
    references: Section;
    link: string;
  };
  exchange: {
    intro: string;
    interests: string;
    interestsList: [string, string, string, string];
    perspective: Section;
    contact: string;
    privacy: string;
  };
}

export const PROFESSIONAL_TEXTS: Record<Language, ProfessionalTexts> = {
  de: {
    overview: {
      intro: 'Tap for Words ist eine Kommunikationshilfe für Erwachsene mit Aphasie. Sie unterstützt die Verständigung im Alltag und lässt sich an persönliche Bedürfnisse anpassen.',
      approach: 'Unser Ansatz',
      approachList: ['Selbstbestimmung und Teilhabe', 'Kognitive und motorische Zugänglichkeit', 'Individuelle Anpassbarkeit', 'Einfache und verständliche Bedienung'],
      foundation: 'Wissenschaftliche Grundlage',
      foundationText: 'Die Gestaltung orientiert sich an Erkenntnissen der Aphasie-Forschung, der Unterstützten Kommunikation und der digitalen Barrierefreiheit.',
      notEvaluated: 'Eine wissenschaftliche Evaluation der App selbst steht noch aus.',
      complement: 'Die App ergänzt vorhandene Kommunikationsmöglichkeiten. Sie ersetzt keine Therapie oder individuell angepasste Kommunikationshilfe.',
    },
    design: {
      intro: 'Forschungserkenntnisse und etablierte Leitlinien informieren die Gestaltung von Tap for Words.',
      sections: [
        ['Überschaubare Auswahl', 'Wenige, anpassbare Kacheln und eine vorhersehbare Navigation sollen die Orientierung erleichtern.'],
        ['Persönliche Kommunikation', 'Eigene Bilder, Sätze und Sprachaufnahmen berücksichtigen individuelle Kommunikationsbedürfnisse.'],
        ['Mehrere Kommunikationswege', 'Bilder, Sprachausgabe, Schreiben und Zeichnen bieten unterschiedliche Möglichkeiten, sich mitzuteilen.'],
        ['Zugängliche Bedienung', 'Große Tippflächen und klare Bedienelemente berücksichtigen kognitive und motorische Einschränkungen.'],
        ['Gemeinsam kommunizieren', 'Die Aphasiekarte und persönliche Gesprächsinhalte beziehen auch das Gegenüber ein.'],
      ],
      references: ['Wissenschaftliche Referenzen', 'Forschung, fachliche Empfehlungen und Gestaltungsstandards sind in unserer wissenschaftlichen Dokumentation hinterlegt.'],
      link: 'Wissenschaftliche Dokumentation',
    },
    exchange: {
      intro: 'Wir freuen uns über den Austausch mit Menschen aus Aphasieforschung, Logopädie, Rehabilitation und Unterstützter Kommunikation.',
      interests: 'Was uns interessiert',
      interestsList: ['Verständlichkeit und selbstständige Nutzung', 'Individuelle Kommunikationsbedürfnisse', 'Erfahrungen aus dem Alltag', 'Möglichkeiten der wissenschaftlichen Evaluation'],
      perspective: ['Ihre Perspektive', 'Fachliche Rückmeldungen und Erfahrungen von Menschen mit Aphasie können dazu beitragen, Tap for Words weiterzuentwickeln.'],
      contact: 'Kontakt',
      privacy: 'Bitte übermitteln Sie keine personenbezogenen Patientendaten oder Gesundheitsinformationen.',
    },
  },
  en: {
    overview: {
      intro: 'Tap for Words is a communication aid for adults with aphasia. It supports everyday communication and can be adapted to individual needs.',
      approach: 'Our approach',
      approachList: ['Autonomy and participation', 'Cognitive and motor accessibility', 'Personalisation', 'Simple and understandable interaction'],
      foundation: 'Scientific foundation',
      foundationText: 'The design is informed by research on aphasia, augmentative and alternative communication (AAC) and digital accessibility.',
      notEvaluated: 'Scientific evaluation of the app itself is still pending.',
      complement: 'The app complements existing ways of communicating. It does not replace therapy or individually tailored communication aids.',
    },
    design: {
      intro: 'Research findings and established guidelines inform the design of Tap for Words.',
      sections: [
        ['Manageable choices', 'A limited, adjustable number of tiles and predictable navigation are intended to support orientation.'],
        ['Personal communication', 'Personal pictures, phrases and voice recordings reflect individual communication needs.'],
        ['Multiple communication modes', 'Pictures, speech output, writing and drawing provide different ways to communicate.'],
        ['Accessible interaction', 'Large touch targets and clear controls consider cognitive and motor impairments.'],
        ['Communication together', 'The aphasia identification card and personalised conversation content also involve communication partners.'],
      ],
      references: ['Scientific references', 'Research, professional guidance and design standards are documented in our scientific documentation.'],
      link: 'Scientific documentation',
    },
    exchange: {
      intro: 'We welcome dialogue with researchers, speech and language therapists, rehabilitation specialists and AAC professionals.',
      interests: 'What we are interested in',
      interestsList: ['Comprehensibility and independent use', 'Individual communication needs', 'Experiences from everyday life', 'Opportunities for scientific evaluation'],
      perspective: ['Your perspective', 'Professional feedback and the experiences of people with aphasia can help shape the further development of Tap for Words.'],
      contact: 'Contact',
      privacy: 'Please do not submit identifiable patient data or health information.',
    },
  },
  fr: {
    overview: {
      intro: 'Tap for Words est une aide à la communication pour les adultes avec aphasie. Elle facilite les échanges au quotidien et s’adapte aux besoins de chaque personne.',
      approach: 'Notre démarche',
      approachList: ['Autodétermination et participation', 'Accessibilité cognitive et motrice', 'Adaptation à chaque personne', 'Utilisation simple et compréhensible'],
      foundation: 'Fondement scientifique',
      foundationText: 'La conception s’appuie sur les connaissances issues de la recherche sur l’aphasie, de la communication alternative et améliorée (CAA) et de l’accessibilité numérique.',
      notEvaluated: 'L’application elle-même n’a pas encore fait l’objet d’une évaluation scientifique.',
      complement: 'L’application complète les moyens de communication existants. Elle ne remplace ni une thérapie ni une aide à la communication adaptée individuellement.',
    },
    design: {
      intro: 'Les résultats de la recherche et des recommandations reconnues éclairent la conception de Tap for Words.',
      sections: [
        ['Un choix limité', 'Des cases peu nombreuses et réglables ainsi qu’une navigation prévisible visent à faciliter l’orientation.'],
        ['Une communication personnelle', 'Les images, phrases et enregistrements personnels tiennent compte des besoins de communication de chacun.'],
        ['Plusieurs moyens de communiquer', 'Les images, la voix, l’écriture et le dessin offrent différentes façons de s’exprimer.'],
        ['Une utilisation accessible', 'De grandes zones tactiles et des commandes claires tiennent compte des difficultés cognitives et motrices.'],
        ['Communiquer ensemble', 'La carte d’aphasie et les contenus personnels associent aussi l’interlocuteur à la conversation.'],
      ],
      references: ['Références scientifiques', 'Les travaux de recherche, les recommandations professionnelles et les normes de conception figurent dans notre documentation scientifique.'],
      link: 'Documentation scientifique',
    },
    exchange: {
      intro: 'Nous échangeons volontiers avec les spécialistes de la recherche sur l’aphasie, de l’orthophonie, de la rééducation et de la CAA.',
      interests: 'Ce qui nous intéresse',
      interestsList: ['Compréhension et utilisation autonome', 'Besoins de communication individuels', 'Expériences du quotidien', 'Possibilités d’évaluation scientifique'],
      perspective: ['Votre regard', 'Les retours des professionnels et l’expérience des personnes aphasiques peuvent contribuer à faire évoluer Tap for Words.'],
      contact: 'Contact',
      privacy: 'Merci de ne transmettre aucune donnée permettant d’identifier un patient ni aucune information de santé.',
    },
  },
  it: {
    overview: {
      intro: 'Tap for Words è un aiuto per comunicare rivolto ad adulti con afasia. Sostiene la comunicazione di ogni giorno e si adatta alle esigenze personali.',
      approach: 'Il nostro approccio',
      approachList: ['Autodeterminazione e partecipazione', 'Accessibilità cognitiva e motoria', 'Adattamento alla persona', 'Uso semplice e comprensibile'],
      foundation: 'Base scientifica',
      foundationText: 'La progettazione si orienta alle conoscenze della ricerca sull’afasia, della Comunicazione Aumentativa Alternativa (CAA) e dell’accessibilità digitale.',
      notEvaluated: 'Una valutazione scientifica dell’app stessa non è ancora stata svolta.',
      complement: 'L’app integra i modi di comunicare già presenti. Non sostituisce la terapia né un ausilio di comunicazione adattato alla persona.',
    },
    design: {
      intro: 'I risultati della ricerca e linee guida riconosciute orientano la progettazione di Tap for Words.',
      sections: [
        ['Una scelta contenuta', 'Poche caselle, regolabili, e una navigazione prevedibile hanno lo scopo di facilitare l’orientamento.'],
        ['Comunicazione personale', 'Immagini, frasi e registrazioni proprie tengono conto delle esigenze di comunicazione individuali.'],
        ['Più modi di comunicare', 'Immagini, voce, scrittura e disegno offrono modi diversi di esprimersi.'],
        ['Uso accessibile', 'Ampie aree da toccare e comandi chiari tengono conto di difficoltà cognitive e motorie.'],
        ['Comunicare insieme', 'La scheda afasia e i contenuti personali coinvolgono anche l’interlocutore.'],
      ],
      references: ['Riferimenti scientifici', 'Ricerche, raccomandazioni professionali e standard di progettazione sono riportati nella nostra documentazione scientifica.'],
      link: 'Documentazione scientifica',
    },
    exchange: {
      intro: 'Siamo lieti di confrontarci con chi lavora nella ricerca sull’afasia, nella logopedia, nella riabilitazione e nella CAA.',
      interests: 'Che cosa ci interessa',
      interestsList: ['Comprensibilità e uso autonomo', 'Esigenze di comunicazione individuali', 'Esperienze della vita quotidiana', 'Possibilità di valutazione scientifica'],
      perspective: ['Il Suo punto di vista', 'I riscontri dei professionisti e le esperienze delle persone con afasia possono contribuire a sviluppare ulteriormente Tap for Words.'],
      contact: 'Contatto',
      privacy: 'La preghiamo di non inviare dati che identifichino i pazienti né informazioni sulla salute.',
    },
  },
  sv: {
    overview: {
      intro: 'Tap for Words är ett kommunikationsstöd för vuxna med afasi. Det stöder kommunikationen i vardagen och kan anpassas efter personliga behov.',
      approach: 'Vårt synsätt',
      approachList: ['Självbestämmande och delaktighet', 'Kognitiv och motorisk tillgänglighet', 'Individuell anpassning', 'Enkel och begriplig användning'],
      foundation: 'Vetenskaplig grund',
      foundationText: 'Utformningen vägleds av kunskap från afasiforskning, alternativ och kompletterande kommunikation (AKK) och digital tillgänglighet.',
      notEvaluated: 'Själva appen har ännu inte utvärderats vetenskapligt.',
      complement: 'Appen kompletterar befintliga sätt att kommunicera. Den ersätter inte behandling eller ett individuellt anpassat kommunikationshjälpmedel.',
    },
    design: {
      intro: 'Forskningsresultat och etablerade riktlinjer vägleder utformningen av Tap for Words.',
      sections: [
        ['Överskådliga val', 'Få rutor, vars antal kan ändras, och en förutsägbar navigering är tänkta att göra det lättare att orientera sig.'],
        ['Personlig kommunikation', 'Egna bilder, fraser och röstinspelningar tar hänsyn till individuella kommunikationsbehov.'],
        ['Flera sätt att kommunicera', 'Bilder, tal, skrift och teckning ger olika möjligheter att uttrycka sig.'],
        ['Tillgänglig användning', 'Stora tryckytor och tydliga knappar tar hänsyn till kognitiva och motoriska svårigheter.'],
        ['Kommunicera tillsammans', 'Afasikortet och personligt samtalsinnehåll involverar även samtalspartnern.'],
      ],
      references: ['Vetenskapliga referenser', 'Forskning, professionella rekommendationer och designstandarder finns i vår vetenskapliga dokumentation.'],
      link: 'Vetenskaplig dokumentation',
    },
    exchange: {
      intro: 'Vi välkomnar utbyte med personer inom afasiforskning, logopedi, rehabilitering och AKK.',
      interests: 'Det här intresserar oss',
      interestsList: ['Begriplighet och självständig användning', 'Individuella kommunikationsbehov', 'Erfarenheter från vardagen', 'Möjligheter till vetenskaplig utvärdering'],
      perspective: ['Ditt perspektiv', 'Professionella synpunkter och erfarenheter från personer med afasi kan bidra till att utveckla Tap for Words vidare.'],
      contact: 'Kontakt',
      privacy: 'Skicka inga uppgifter som kan identifiera patienter och ingen hälsoinformation.',
    },
  },
  es: {
    overview: {
      intro: 'Tap for Words es una ayuda para comunicarse dirigida a adultos con afasia. Apoya la comunicación cotidiana y se adapta a las necesidades personales.',
      approach: 'Nuestro enfoque',
      approachList: ['Autonomía y participación', 'Accesibilidad cognitiva y motora', 'Adaptación a cada persona', 'Uso sencillo y comprensible'],
      foundation: 'Base científica',
      foundationText: 'El diseño se orienta por los conocimientos de la investigación sobre la afasia, la comunicación aumentativa y alternativa (CAA) y la accesibilidad digital.',
      notEvaluated: 'La evaluación científica de la propia aplicación está aún pendiente.',
      complement: 'La aplicación complementa las formas de comunicación existentes. No sustituye la terapia ni una ayuda de comunicación adaptada a la persona.',
    },
    design: {
      intro: 'Los resultados de la investigación y las directrices reconocidas orientan el diseño de Tap for Words.',
      sections: [
        ['Opciones abarcables', 'Pocas casillas, de número ajustable, y una navegación previsible pretenden facilitar la orientación.'],
        ['Comunicación personal', 'Las imágenes, frases y grabaciones propias tienen en cuenta las necesidades de comunicación individuales.'],
        ['Varias formas de comunicarse', 'Las imágenes, la voz, la escritura y el dibujo ofrecen distintas maneras de expresarse.'],
        ['Uso accesible', 'Las zonas táctiles amplias y los controles claros tienen en cuenta las dificultades cognitivas y motoras.'],
        ['Comunicarse juntos', 'La tarjeta de afasia y los contenidos personales incluyen también al interlocutor.'],
      ],
      references: ['Referencias científicas', 'La investigación, las recomendaciones profesionales y los estándares de diseño figuran en nuestra documentación científica.'],
      link: 'Documentación científica',
    },
    exchange: {
      intro: 'Nos alegra intercambiar ideas con especialistas en investigación de la afasia, logopedia, rehabilitación y CAA.',
      interests: 'Qué nos interesa',
      interestsList: ['Comprensión y uso autónomo', 'Necesidades de comunicación individuales', 'Experiencias de la vida diaria', 'Posibilidades de evaluación científica'],
      perspective: ['Su perspectiva', 'Los comentarios profesionales y las experiencias de personas con afasia pueden contribuir a seguir desarrollando Tap for Words.'],
      contact: 'Contacto',
      privacy: 'Por favor, no envíe datos que identifiquen a pacientes ni información de salud.',
    },
  },
  pt: {
    overview: {
      intro: 'O Tap for Words é um recurso de comunicação para adultos com afasia. Ele apoia a comunicação no dia a dia e pode ser adaptado às necessidades de cada pessoa.',
      approach: 'Nossa abordagem',
      approachList: ['Autonomia e participação', 'Acessibilidade cognitiva e motora', 'Adaptação individual', 'Uso simples e compreensível'],
      foundation: 'Base científica',
      foundationText: 'O design se orienta por conhecimentos da pesquisa sobre afasia, da comunicação aumentativa e alternativa (CAA) e da acessibilidade digital.',
      notEvaluated: 'A avaliação científica do próprio aplicativo ainda está pendente.',
      complement: 'O aplicativo complementa as formas de comunicação existentes. Ele não substitui a terapia nem um recurso de comunicação adaptado à pessoa.',
    },
    design: {
      intro: 'Resultados de pesquisa e diretrizes reconhecidas orientam o design do Tap for Words.',
      sections: [
        ['Poucas opções por vez', 'Poucos blocos, em número ajustável, e uma navegação previsível buscam facilitar a orientação.'],
        ['Comunicação pessoal', 'Imagens, frases e gravações próprias levam em conta as necessidades individuais de comunicação.'],
        ['Várias formas de comunicação', 'Imagens, voz, escrita e desenho oferecem maneiras diferentes de se expressar.'],
        ['Uso acessível', 'Áreas de toque grandes e controles claros levam em conta dificuldades cognitivas e motoras.'],
        ['Comunicar em conjunto', 'O cartão de afasia e os conteúdos pessoais também envolvem o interlocutor.'],
      ],
      references: ['Referências científicas', 'Pesquisas, recomendações profissionais e padrões de design estão reunidos em nossa documentação científica.'],
      link: 'Documentação científica',
    },
    exchange: {
      intro: 'Gostamos de trocar ideias com quem atua em pesquisa sobre afasia, fonoaudiologia, reabilitação e CAA.',
      interests: 'O que nos interessa',
      interestsList: ['Compreensão e uso independente', 'Necessidades individuais de comunicação', 'Experiências do dia a dia', 'Possibilidades de avaliação científica'],
      perspective: ['Sua perspectiva', 'Comentários de profissionais e experiências de pessoas com afasia podem contribuir para continuar desenvolvendo o Tap for Words.'],
      contact: 'Contato',
      privacy: 'Por favor, não envie dados que identifiquem pacientes nem informações de saúde.',
    },
  },
  nl: {
    overview: {
      intro: 'Tap for Words is een communicatiehulp voor volwassenen met afasie. De app ondersteunt de dagelijkse communicatie en is aan te passen aan persoonlijke behoeften.',
      approach: 'Onze aanpak',
      approachList: ['Zelfbeschikking en participatie', 'Cognitieve en motorische toegankelijkheid', 'Individuele aanpassing', 'Eenvoudige en begrijpelijke bediening'],
      foundation: 'Wetenschappelijke basis',
      foundationText: 'Het ontwerp sluit aan bij inzichten uit afasieonderzoek, ondersteunde communicatie (OC) en digitale toegankelijkheid.',
      notEvaluated: 'De app zelf is nog niet wetenschappelijk geëvalueerd.',
      complement: 'De app vult bestaande manieren van communiceren aan. De app vervangt geen therapie of persoonlijk aangepast communicatiehulpmiddel.',
    },
    design: {
      intro: 'Onderzoeksresultaten en erkende richtlijnen geven richting aan het ontwerp van Tap for Words.',
      sections: [
        ['Overzichtelijke keuze', 'Weinig tegels, waarvan het aantal instelbaar is, en een voorspelbare navigatie zijn bedoeld om de oriëntatie te vergemakkelijken.'],
        ['Persoonlijke communicatie', 'Eigen afbeeldingen, zinnen en stemopnamen houden rekening met individuele communicatiebehoeften.'],
        ['Meerdere manieren van communiceren', 'Afbeeldingen, spraak, schrijven en tekenen bieden verschillende mogelijkheden om zich te uiten.'],
        ['Toegankelijke bediening', 'Grote tikvlakken en duidelijke knoppen houden rekening met cognitieve en motorische beperkingen.'],
        ['Samen communiceren', 'De afasiekaart en persoonlijke gespreksinhoud betrekken ook de gesprekspartner.'],
      ],
      references: ['Wetenschappelijke referenties', 'Onderzoek, professionele aanbevelingen en ontwerpstandaarden staan in onze wetenschappelijke documentatie.'],
      link: 'Wetenschappelijke documentatie',
    },
    exchange: {
      intro: 'Wij wisselen graag van gedachten met mensen uit afasieonderzoek, logopedie, revalidatie en OC.',
      interests: 'Wat ons interesseert',
      interestsList: ['Begrijpelijkheid en zelfstandig gebruik', 'Individuele communicatiebehoeften', 'Ervaringen uit het dagelijks leven', 'Mogelijkheden voor wetenschappelijke evaluatie'],
      perspective: ['Uw perspectief', 'Feedback van professionals en ervaringen van mensen met afasie kunnen bijdragen aan de verdere ontwikkeling van Tap for Words.'],
      contact: 'Contact',
      privacy: 'Stuur geen gegevens waarmee patiënten te herkennen zijn en geen gezondheidsinformatie.',
    },
  },
  pl: {
    overview: {
      intro: 'Tap for Words to pomoc w komunikacji dla dorosłych z afazją. Wspiera codzienne porozumiewanie się i można ją dostosować do osobistych potrzeb.',
      approach: 'Nasze podejście',
      approachList: ['Samostanowienie i uczestnictwo', 'Dostępność poznawcza i ruchowa', 'Dostosowanie do osoby', 'Prosta i zrozumiała obsługa'],
      foundation: 'Podstawa naukowa',
      foundationText: 'Projekt czerpie z wiedzy o afazji, komunikacji wspomagającej i alternatywnej (AAC) oraz dostępności cyfrowej.',
      notEvaluated: 'Sama aplikacja nie została jeszcze oceniona naukowo.',
      complement: 'Aplikacja uzupełnia dotychczasowe sposoby komunikacji. Nie zastępuje terapii ani indywidualnie dobranej pomocy komunikacyjnej.',
    },
    design: {
      intro: 'Wyniki badań i uznane wytyczne są wskazówką przy projektowaniu Tap for Words.',
      sections: [
        ['Przejrzysty wybór', 'Niewielka liczba kafelków, którą można zmienić, i przewidywalna nawigacja mają ułatwiać orientację.'],
        ['Osobista komunikacja', 'Własne obrazki, zdania i nagrania głosu uwzględniają indywidualne potrzeby komunikacyjne.'],
        ['Różne sposoby komunikacji', 'Obrazki, mowa, pisanie i rysowanie dają różne możliwości wyrażania siebie.'],
        ['Dostępna obsługa', 'Duże pola dotykowe i czytelne przyciski uwzględniają trudności poznawcze i ruchowe.'],
        ['Wspólna komunikacja', 'Karta afazji i osobiste treści rozmów angażują także rozmówcę.'],
      ],
      references: ['Źródła naukowe', 'Badania, zalecenia specjalistów i standardy projektowania zebraliśmy w naszej dokumentacji naukowej.'],
      link: 'Dokumentacja naukowa',
    },
    exchange: {
      intro: 'Chętnie wymieniamy się doświadczeniami z osobami zajmującymi się badaniami nad afazją, logopedią, rehabilitacją i AAC.',
      interests: 'Co nas interesuje',
      interestsList: ['Zrozumiałość i samodzielne korzystanie', 'Indywidualne potrzeby komunikacyjne', 'Doświadczenia z codziennego życia', 'Możliwości oceny naukowej'],
      perspective: ['Twoja perspektywa', 'Opinie specjalistów i doświadczenia osób z afazją mogą przyczynić się do dalszego rozwoju Tap for Words.'],
      contact: 'Kontakt',
      privacy: 'Prosimy nie przesyłać danych pozwalających rozpoznać pacjentów ani informacji o zdrowiu.',
    },
  },
  tr: {
    overview: {
      intro: 'Tap for Words, afazili yetişkinler için bir iletişim yardımcısıdır. Günlük iletişimi destekler ve kişisel ihtiyaçlara göre uyarlanabilir.',
      approach: 'Yaklaşımımız',
      approachList: ['Kendi kararını verme ve katılım', 'Bilişsel ve motor erişilebilirlik', 'Kişiye göre uyarlanabilirlik', 'Basit ve anlaşılır kullanım'],
      foundation: 'Bilimsel temel',
      foundationText: 'Tasarım; afazi araştırmaları, alternatif ve destekleyici iletişim (ADİ) ve dijital erişilebilirlik alanlarındaki bilgilerden yararlanır.',
      notEvaluated: 'Uygulamanın kendisi henüz bilimsel olarak değerlendirilmedi.',
      complement: 'Uygulama, var olan iletişim yollarını tamamlar. Terapinin ya da kişiye özel uyarlanmış bir iletişim yardımcısının yerini tutmaz.',
    },
    design: {
      intro: 'Araştırma bulguları ve kabul görmüş kılavuzlar Tap for Words’ün tasarımına yol gösterir.',
      sections: [
        ['Az ve öz seçenek', 'Sayısı ayarlanabilen az sayıda kutucuk ve öngörülebilir gezinme, yön bulmayı kolaylaştırmayı amaçlar.'],
        ['Kişisel iletişim', 'Kişinin kendi resimleri, cümleleri ve ses kayıtları bireysel iletişim ihtiyaçlarını dikkate alır.'],
        ['Birden fazla iletişim yolu', 'Resimler, sesli okuma, yazma ve çizim, kendini anlatmak için farklı yollar sunar.'],
        ['Erişilebilir kullanım', 'Büyük dokunma alanları ve açık düğmeler bilişsel ve motor güçlükleri dikkate alır.'],
        ['Birlikte iletişim', 'Afazi kartı ve kişisel konuşma içerikleri karşıdaki kişiyi de iletişime katar.'],
      ],
      references: ['Bilimsel kaynaklar', 'Araştırmalar, mesleki öneriler ve tasarım standartları bilimsel belgelerimizde yer alır.'],
      link: 'Bilimsel belgeler',
    },
    exchange: {
      intro: 'Afazi araştırmaları, dil ve konuşma terapisi, rehabilitasyon ve ADİ alanlarında çalışanlarla görüş alışverişinden memnuniyet duyarız.',
      interests: 'Neler ilgimizi çekiyor',
      interestsList: ['Anlaşılırlık ve bağımsız kullanım', 'Bireysel iletişim ihtiyaçları', 'Günlük hayattan deneyimler', 'Bilimsel değerlendirme olanakları'],
      perspective: ['Sizin bakış açınız', 'Uzmanların geri bildirimleri ve afazili kişilerin deneyimleri Tap for Words’ün gelişmesine katkı sağlayabilir.'],
      contact: 'İletişim',
      privacy: 'Lütfen hastaların kimliğini belli eden veriler ya da sağlık bilgileri göndermeyin.',
    },
  },
  uk: {
    overview: {
      intro: 'Tap for Words є засобом спілкування для дорослих з афазією. Він підтримує щоденне спілкування, і його можна пристосувати до особистих потреб.',
      approach: 'Наш підхід',
      approachList: ['Самостійність і участь', 'Когнітивна й моторна доступність', 'Пристосування до людини', 'Просте й зрозуміле користування'],
      foundation: 'Наукове підґрунтя',
      foundationText: 'Дизайн спирається на знання з досліджень афазії, альтернативної та додаткової комунікації (АДК) і цифрової доступності.',
      notEvaluated: 'Наукового оцінювання самого застосунку ще не було.',
      complement: 'Застосунок доповнює наявні способи спілкування. Він не замінює терапію чи індивідуально підібраний засіб спілкування.',
    },
    design: {
      intro: 'Результати досліджень і визнані настанови є орієнтиром для дизайну Tap for Words.',
      sections: [
        ['Невеликий вибір', 'Невелика кількість плиток, яку можна змінити, і передбачувана навігація мають полегшити орієнтування.'],
        ['Особисте спілкування', 'Власні зображення, речення й записи голосу враховують індивідуальні потреби у спілкуванні.'],
        ['Різні способи спілкування', 'Малюнки, озвучення, письмо й малювання дають різні можливості висловитися.'],
        ['Доступне користування', 'Великі ділянки для дотику й чіткі кнопки враховують когнітивні та моторні труднощі.'],
        ['Спілкуватися разом', 'Картка афазії та особистий зміст розмов залучають і співрозмовника.'],
      ],
      references: ['Наукові джерела', 'Дослідження, фахові рекомендації та стандарти дизайну зібрано в нашій науковій документації.'],
      link: 'Наукова документація',
    },
    exchange: {
      intro: 'Ми раді обміну думками з фахівцями з дослідження афазії, логопедії, реабілітації та АДК.',
      interests: 'Що нас цікавить',
      interestsList: ['Зрозумілість і самостійне користування', 'Індивідуальні потреби у спілкуванні', 'Досвід щоденного життя', 'Можливості наукового оцінювання'],
      perspective: ['Ваш погляд', 'Відгуки фахівців і досвід людей з афазією можуть допомогти розвивати Tap for Words далі.'],
      contact: 'Контакт',
      privacy: 'Будь ласка, не надсилайте даних, за якими можна впізнати пацієнтів, або відомостей про здоров’я.',
    },
  },
  ru: {
    overview: {
      intro: 'Tap for Words является средством общения для взрослых с афазией. Оно поддерживает повседневное общение, и его можно приспособить к личным потребностям.',
      approach: 'Наш подход',
      approachList: ['Самостоятельность и участие', 'Когнитивная и моторная доступность', 'Настройка под человека', 'Простое и понятное использование'],
      foundation: 'Научная основа',
      foundationText: 'Дизайн опирается на знания из исследований афазии, альтернативной и дополнительной коммуникации (АДК) и цифровой доступности.',
      notEvaluated: 'Научной оценки самого приложения ещё не было.',
      complement: 'Приложение дополняет имеющиеся способы общения. Оно не заменяет терапию или индивидуально подобранное средство общения.',
    },
    design: {
      intro: 'Результаты исследований и признанные рекомендации служат ориентиром для дизайна Tap for Words.',
      sections: [
        ['Небольшой выбор', 'Небольшое число плиток, которое можно изменить, и предсказуемая навигация призваны облегчить ориентацию.'],
        ['Личное общение', 'Свои изображения, предложения и записи голоса учитывают индивидуальные потребности в общении.'],
        ['Разные способы общения', 'Картинки, озвучивание, письмо и рисование дают разные возможности выразить себя.'],
        ['Доступное управление', 'Крупные области касания и чёткие кнопки учитывают когнитивные и моторные трудности.'],
        ['Общаться вместе', 'Карточка афазии и личное содержание разговоров вовлекают и собеседника.'],
      ],
      references: ['Научные источники', 'Исследования, профессиональные рекомендации и стандарты дизайна собраны в нашей научной документации.'],
      link: 'Научная документация',
    },
    exchange: {
      intro: 'Мы рады обмену мнениями со специалистами в области исследования афазии, логопедии, реабилитации и АДК.',
      interests: 'Что нас интересует',
      interestsList: ['Понятность и самостоятельное использование', 'Индивидуальные потребности в общении', 'Опыт повседневной жизни', 'Возможности научной оценки'],
      perspective: ['Ваш взгляд', 'Отзывы специалистов и опыт людей с афазией могут помочь дальнейшему развитию Tap for Words.'],
      contact: 'Контакт',
      privacy: 'Пожалуйста, не присылайте данные, по которым можно узнать пациентов, и сведения о здоровье.',
    },
  },
  zh: {
    overview: {
      intro: 'Tap for Words 是为成年失语症人士设计的沟通工具。它支持日常沟通，并可按个人需要调整。',
      approach: '我们的理念',
      approachList: ['自主与参与', '认知和动作上的无障碍', '可按个人调整', '简单易懂的操作'],
      foundation: '科学基础',
      foundationText: '设计参考了失语症研究、辅助沟通（AAC）和数字无障碍方面的知识。',
      notEvaluated: '这款应用本身尚未经过科学评估。',
      complement: '这款应用补充现有的沟通方式，不能代替治疗或为个人配置的沟通工具。',
    },
    design: {
      intro: '研究结果和公认的指南为 Tap for Words 的设计提供参考。',
      sections: [
        ['选项少而清楚', '图卡不多，数量可调，导航方式固定，目的是让人更容易找到方向。'],
        ['个人化的沟通', '自己的图片、句子和录音，照顾到每个人不同的沟通需要。'],
        ['多种沟通方式', '图片、朗读、书写和画画，提供了不同的表达方式。'],
        ['无障碍操作', '较大的点按区域和清楚的按钮，考虑到认知和动作上的困难。'],
        ['一起沟通', '失语症卡片和个人的谈话内容，也让对方参与进来。'],
      ],
      references: ['科学参考资料', '相关研究、专业建议和设计标准，都收录在我们的科学文档中。'],
      link: '科学文档',
    },
    exchange: {
      intro: '欢迎从事失语症研究、言语治疗、康复和辅助沟通工作的人士与我们交流。',
      interests: '我们关心的问题',
      interestsList: ['是否易懂、能否独立使用', '每个人的沟通需要', '日常生活中的经验', '进行科学评估的可能'],
      perspective: ['您的看法', '专业人员的反馈和失语症人士的经验，可以帮助 Tap for Words 继续改进。'],
      contact: '联系方式',
      privacy: '请不要提交可以识别患者身份的数据或健康信息。',
    },
  },
};
