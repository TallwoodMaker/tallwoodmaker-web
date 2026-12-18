/**
 * Slovak translation of /terms and /privacy, shown on /sk/terms and
 * /sk/privacy. The English texts live in the two page files; when one
 * of them changes, change the same section here.
 *
 * Preklad neprešiel právnikom.
 */
export type LegalSection = { heading: string; paragraphs: string[] };

export const LEGAL_SK = {
  lastUpdatedLabel: "Naposledy aktualizované",
  lastUpdated: "18. decembra 2026",
  translationNote: "Toto je slovenský preklad.",
  englishLink: "Anglické znenie",
};

const COMPANY =
  "TallWoodMaker s.r.o., so sídlom Karpatské námestie 10A, 831 06 Bratislava – mestská časť Rača, Slovenská republika, zapísaná v Obchodnom registri Mestského súdu Bratislava III, oddiel: Sro, vložka č. 123218/B, IČO: 51151201, DIČ: 2120609293";

const COMPANY_CONTACT =
  "TallWoodMaker s.r.o., Karpatské námestie 10A, 831 06 Bratislava – mestská časť Rača, Slovenská republika. IČO: 51151201, DIČ: 2120609293. Zapísaná v Obchodnom registri Mestského súdu Bratislava III, oddiel: Sro, vložka č. 123218/B. E-mail: tom@tallwoodmaker.com";

/** `presaleDelivery`: the promised date, already formatted in Slovak. */
export function termsSectionsSk(presaleDelivery: string): LegalSection[] {
  return [
    {
      heading: "1. Kto sme a súhlas s týmito podmienkami",
      paragraphs: [
        "Tieto obchodné podmienky (ďalej len „Podmienky“) upravujú používanie webovej stránky tallwoodmaker.com a všetkých produktov a služieb, ktoré sa na nej ponúkajú, vrátane internetového obchodu, členstva TallWoodMaker Premium a online kurzov (ďalej spolu len „Služby“). Služby prevádzkuje:",
        `${COMPANY} (ďalej len „TallWoodMaker“, „my“ alebo „náš“).`,
        "TallWoodMaker s.r.o. v súčasnosti nie je registrovaná ako platiteľ DPH v Slovenskej republike.",
        "Vytvorením účtu, odoslaním objednávky alebo iným používaním Služieb súhlasíte s tým, že ste týmito Podmienkami viazaní. Ak nesúhlasíte, Služby prosím nepoužívajte. Ak Služby používate v mene podnikateľa alebo firmy, potvrdzujete, že ste oprávnení ich týmito Podmienkami zaviazať.",
        "Tieto Podmienky sa vzťahujú na spotrebiteľov aj podnikateľov z celého sveta, ktorí na tallwoodmaker.com nakupujú alebo stránku používajú. Ak ste spotrebiteľ s bydliskom v Európskej únii, nič v týchto Podmienkach neobmedzuje ochranu, ktorú vám poskytujú kogentné predpisy na ochranu spotrebiteľa v krajine vášho bydliska.",
      ],
    },
    {
      heading: "2. Naše služby",
      paragraphs: [
        "tallwoodmaker.com v súčasnosti ponúka tieto druhy Služieb, z ktorých každý upravuje aj vlastný bod nižšie:",
        "1. Obchod (Shop) – jednorazové nákupy digitálnych produktov, ako sú e-knihy a okótované stavebné plány, dodávané elektronicky (bod 3).",
        "2. Premium – opakované platené členstvo s prístupom k obsahu len pre členov (bod 5).",
        "3. Kurzy – štruktúrovaný platený vzdelávací obsah, ponúkaný z času na čas (bod 6).",
        "4. Komunita (Community) – opakované platené členstvo s prístupom do členskej časti s príspevkami, videami, súbormi na stiahnutie a komentármi (bod 12).",
        "Jednotlivé produkty alebo funkcie v rámci Služieb môžeme kedykoľvek pridať, zmeniť alebo zrušiť. Ako postupujeme pri zmenách samotných Podmienok, vysvetľuje bod 11.",
      ],
    },
    {
      heading: "3. Digitálne produkty (Obchod)",
      paragraphs: [
        "3.1 Objednávka. Kúpou produktu v Obchode nám dávate návrh na uzavretie zmluvy, ktorý prijímame spracovaním platby cez nášho poskytovateľa platieb (Stripe) a sprístupnením produktu na stiahnutie. Zmluva je uzavretá potvrdením platby.",
        "3.2 Dodanie. Digitálne produkty sa dodávajú elektronicky – spravidla okamžitým odkazom na stiahnutie a/alebo e-mailom – bez fyzickej zásielky. Zodpovedáte za uvedenie platnej e-mailovej adresy a za uchovanie stiahnutých súborov.",
        "3.3 Udelená licencia. Po úspešnej platbe vám udeľujeme obmedzenú, osobnú, nevýhradnú a neprevoditeľnú licenciu používať zakúpenú e-knihu alebo plán na vlastné osobné alebo podnikateľské stolárske projekty, vrátane výroby a predaja fyzických výrobkov, ktoré podľa zakúpeného plánu vyrobíte. Táto licencia vám nedovoľuje samotný digitálny súbor (ani jeho podstatné časti) ďalej predávať, zdieľať, zverejňovať, šíriť ani inak sprístupňovať tretím osobám, či už za odplatu alebo bezplatne.",
        "3.4 Žiadne vrátenie peňazí po stiahnutí, s výhradou bodu 4. Keďže digitálne produkty sa dodávajú okamžite, v bode 4 nájdete, ako sa uplatňuje vaše zákonné právo na odstúpenie od zmluvy a ako sa ho možno vzdať.",
      ],
    },
    {
      heading: "4. Právo na odstúpenie od zmluvy",
      paragraphs: [
        "4.1 Vaše zákonné právo. Ak ste spotrebiteľ a zmluvu uzatvárate z Európskej únie, máte spravidla právo odstúpiť od zmluvy uzavretej na diaľku do 14 dní bez udania dôvodu podľa slovenského zákona č. 102/2014 Z. z. (ktorým sa vykonáva smernica EÚ 2011/83/EÚ).",
        "4.2 Digitálny obsah dodaný okamžite. Keďže produkty v Obchode sú digitálny obsah, ktorý sa nedodáva na hmotnom nosiči, toto právo na odstúpenie sa neuplatní od okamihu, keď sme produkt začali dodávať, ak ste s okamžitým dodaním vopred výslovne súhlasili a vzali ste na vedomie, že tým strácate právo na odstúpenie od zmluvy. Pri platbe vás pred odomknutím stiahnutia požiadame o potvrdenie vyhlásenia v tomto zmysle (napríklad: „Žiadam o okamžitý prístup k tomuto digitálnemu obsahu a beriem na vedomie, že začatím dodania strácam právo na odstúpenie od zmluvy“). Ak tento súhlas nedáte, nemôžeme vám produkt dodať okamžite.",
        "4.3 Ak súhlas nebol daný. V zriedkavom prípade, keď digitálny produkt nie je dodaný okamžite, môžete od zmluvy odstúpiť do 14 dní od objednávky e-mailom na tom@tallwoodmaker.com a peniaze vám vrátime pôvodným spôsobom platby.",
        "4.4 Zákazníci mimo EÚ. Ak zmluvu neuzatvárate ako spotrebiteľ z Európskej únie, zákonné právo na odstúpenie sa na vás nemusí vzťahovať a nákupy digitálnych produktov sú po dodaní konečné, okrem prípadov, keď kogentné právo vašej krajiny vyžaduje inak.",
      ],
    },
    {
      heading: "5. TallWoodMaker Premium (predplatné)",
      paragraphs: [
        "5.1 Čo to je. TallWoodMaker Premium je opakované platené členstvo, ktoré vám dáva prístup k obsahu len pre členov na tallwoodmaker.com počas trvania aktívneho predplatného, za cenu uvedenú na stránke predplatného v čase registrácie.",
        "5.2 Platby. Premium sa účtuje automaticky vopred a opakovane (v súčasnosti mesačne) na platobnú metódu, ktorú zadáte, cez Stripe, až kým predplatné nezrušíte. Na úvodné obdobie môžeme ponúknuť akciovú alebo zvýhodnenú cenu; po jeho skončení platí štandardná cena.",
        "5.3 Zrušenie. Predplatné môžete kedykoľvek zrušiť vo svojom účte. Zrušenie nadobúda účinnosť na konci zúčtovacieho obdobia, ktoré ste už zaplatili; dovtedy vám prístup zostáva a potom vám už nič neúčtujeme. Za nevyužitú časť zúčtovacieho obdobia, ktoré sa rozhodnete zrušiť v jeho priebehu, pomernú časť nevraciame, okrem prípadov podľa bodu 5.4.",
        "5.4 Právo na odstúpenie pri predplatnom. Ako spotrebiteľ uzatvárajúci zmluvu z EÚ môžete od svojho prvého predplatného Premium odstúpiť do 14 dní od registrácie. Ak nás požiadate o okamžitý prístup a vezmete na vedomie, že vás to môže niečo stáť, a potom pred uplynutím 14 dní odstúpite, dlhujete nám pomernú sumu za dni prístupu, ktoré sme vám už poskytli, vypočítanú z plnej ceny predplatného; zvyšok, ak nejaký je, vám vrátime. Ak váš súhlas s okamžitým prístupom nemáme, prístup sa odloží do uplynutia 14-dňovej lehoty.",
        "5.5 Zmeny a pozastavenie. Prístup môžeme pozastaviť alebo ukončiť, ak platba zlyhá a v primeranom čase sa nevyrieši, alebo ak podstatne porušíte tieto Podmienky (pozri bod 8). Každé zvýšenie ceny vám v primeranom predstihu oznámime skôr, než sa na vás začne vzťahovať, a predplatné môžete zrušiť pred účinnosťou novej ceny.",
      ],
    },
    {
      heading: "6. Online kurzy",
      paragraphs: [
        "6.1 Kurzy všeobecne. Z času na čas môžeme ponúkať platené online kurzy. Ak pri konkrétnom kurze nie je uvedené inak, kurzy sa podľa týchto Podmienok považujú za digitálny obsah alebo digitálne služby: bod 3 (licencia), bod 4 (právo na odstúpenie pri jednorazovom nákupe kurzu) a bod 5.4 (právo na odstúpenie pri kurze predávanom formou predplatného) sa na kurzy vzťahujú rovnako ako na produkty v Obchode, respektíve na Premium. Konkrétna cena, forma a dĺžka prístupu ku kurzu sú opísané na objednávkovej stránke daného kurzu a tento opis je súčasťou vašej zmluvy s nami o tomto kurze.",
        `6.2 Predpredaj kurzu „AI for Woodworkers“ (zakladajúci členovia). Kurz „AI for Woodworkers“ môžeme predávať v predpredaji, skôr než je hotový. Ak ho kúpite v predpredaji, zaplatíte jednorazovú cenu uvedenú na objednávkovej stránke a prístup k celému kurzu dostanete najneskôr ${presaleDelivery}. V čase platby sa nič nedodáva, preto vás nežiadame, aby ste sa vzdali práva na odstúpenie od zmluvy, a bod 4.2 sa na tento nákup nevzťahuje. Ak prístup ku kurzu nedostanete do ${presaleDelivery}, vrátime vám celú zaplatenú cenu. O vrátenie celej ceny môžete bez udania dôvodu požiadať aj do 14 dní odo dňa, keď prístup dostanete. O vrátenie peňazí požiadajte e-mailom na tom@tallwoodmaker.com; peniaze vraciame pôvodným spôsobom platby. Vaše zákonné práva spotrebiteľa tým nie sú dotknuté.`,
      ],
    },
    {
      heading: "7. Ceny, platba a dane",
      paragraphs: [
        "7.1 Ceny. Všetky ceny na tallwoodmaker.com sú uvedené v eurách (EUR). TallWoodMaker s.r.o. v súčasnosti nie je registrovaná ako platiteľ DPH, preto sú uvedené ceny konečné a neobsahujú rozpis DPH. To sa môže zmeniť, ak si náš obrat v budúcnosti vyžiada registráciu pre DPH alebo do režimu One Stop Shop (OSS); v takom prípade ceny a faktúry primerane upravíme a tento bod zmeníme.",
        "7.2 Spracovanie platieb. Všetky platby bezpečne spracúva Stripe, nezávislý poskytovateľ platobných služieb. Úplné údaje o vašej karte neuchovávame. Na platobný proces sa vzťahujú vlastné podmienky a zásady ochrany súkromia spoločnosti Stripe.",
        "7.3 Mena a poplatky. Ak vaša platobná metóda účtuje v inej mene, vaša banka alebo vydavateľ karty môže uplatniť prepočítacie kurzy a poplatky, ktoré nemôžeme ovplyvniť.",
      ],
    },
    {
      heading: "8. Duševné vlastníctvo a prípustné používanie",
      paragraphs: [
        "8.1 Vlastníctvo. Všetok obsah na tallwoodmaker.com – vrátane videí, článkov, plánov, e-kníh, fotografií, grafiky a samotného dizajnu stránky – patrí spoločnosti TallWoodMaker s.r.o. alebo ho používa na základe licencie a je chránený autorským právom a ďalšími predpismi o duševnom vlastníctve. Okrem obmedzenej licencie udelenej v bode 3.3 (Obchod) a prístupu poskytnutého podľa bodu 5 (Premium) na vás neprechádzajú žiadne práva.",
        "8.2 Účty. Ak si vytvoríte účet (napríklad na prístup k Premium), zodpovedáte za utajenie svojich prihlasovacích údajov a za všetku aktivitu vo svojom účte. Účet Premium je určený na vaše osobné použitie a nesmiete ho zdieľať s nikým iným ani ho na nikoho previesť.",
        "8.3 Prípustné používanie. Pri používaní Služieb sa zaväzujete, že nebudete: (a) kopírovať, hromadne sťahovať, zrkadliť ani ďalej šíriť obsah stránky nad rámec udelenej licencie; (b) obchádzať obmedzenia prístupu alebo platby; (c) nahrávať ani prenášať nezákonný, práva porušujúci alebo škodlivý obsah v komentároch či interaktívnych funkciách; (d) pokúšať sa narušiť Služby alebo naše systémy či získať do nich neoprávnený prístup; ani (e) používať Služby na akýkoľvek nezákonný účel. Používateľom, ktorí tento bod porušia, môžeme prístup pozastaviť alebo ukončiť.",
      ],
    },
    {
      heading: "9. Vylúčenie záruk a obmedzenie zodpovednosti",
      paragraphs: [
        "9.1 Vzdelávací obsah, použitie na vlastné riziko. Videá, plány, e-knihy a kurzy sa poskytujú na všeobecné vzdelávacie a informačné účely o práci s drevom. Práca s drevom zahŕňa používanie elektrického náradia a strojov a je s ňou spojené riziko zranenia alebo škody na majetku. Výlučne vy zodpovedáte za dodržiavanie zásad bezpečnosti, pokynov výrobcov vášho náradia a miestnych stavebných, elektrotechnických a bezpečnostných predpisov. TallWoodMaker nezodpovedá za zranenie, stratu ani škodu, ktoré vzniknú použitím obsahu alebo plánov poskytnutých cez Služby alebo spoľahnutím sa na ne.",
        "9.2 Bez záruky. Služby a všetok obsah sa poskytujú „tak, ako sú“ a „podľa dostupnosti“, bez akýchkoľvek výslovných či mlčky predpokladaných záruk, vrátane záruk presnosti, vhodnosti na konkrétny účel alebo toho, že plán bude vhodný pre váš konkrétny materiál, náradie alebo úroveň zručností, okrem prípadov, keď takúto záruku nemožno podľa kogentného práva vylúčiť.",
        "9.3 Obmedzenie zodpovednosti. V najväčšom rozsahu, aký dovoľuje právo, je celková zodpovednosť TallWoodMaker voči vám za akýkoľvek nárok vyplývajúci z týchto Podmienok alebo zo Služieb obmedzená na sumu, ktorú ste nám zaplatili za 12 mesiacov pred vznikom nároku, a nezodpovedáme za nepriame, náhodné ani následné škody. Nič v tomto bode 9 neobmedzuje zodpovednosť, ktorú podľa kogentného práva nemožno obmedziť ani vylúčiť, vrátane zodpovednosti za smrť alebo ujmu na zdraví spôsobenú našou nedbanlivosťou, za podvod, ani zákonné práva spotrebiteľa, ktorých sa nemožno vzdať.",
      ],
    },
    {
      heading: "10. Rozhodné právo a riešenie sporov",
      paragraphs: [
        "10.1 Rozhodné právo. Tieto Podmienky a každá zmluva uzavretá na ich základe sa spravujú právom Slovenskej republiky, bez ohľadu na kolízne normy. Ak ste spotrebiteľ s obvyklým pobytom v inom členskom štáte EÚ, táto voľba práva vás nezbavuje ochrany, ktorú vám poskytujú kogentné ustanovenia o ochrane spotrebiteľa práva krajiny vášho bydliska.",
        "10.2 Reklamácie a sťažnosti. Ak niečo nie je v poriadku s vašou objednávkou alebo prístupom k Premium, najprv nás prosím kontaktujte na tom@tallwoodmaker.com, aby sme to mohli vyriešiť priamo.",
        "10.3 Mimosúdne riešenie sporov. Ak ste spotrebiteľ a sťažnosť sa nám nepodarí vyriešiť priamo, môžete sa obrátiť na Slovenskú obchodnú inšpekciu (SOI, www.soi.sk), orgán príslušný na mimosúdne riešenie spotrebiteľských sporov v Slovenskej republike. Bývalá „platforma RSO“ Európskej komisie na riešenie sporov online bola zrušená 20. júla 2025; spotrebitelia z iných krajín EÚ nájdu svoj vnútroštátny orgán alternatívneho riešenia sporov (ARS) na portáli Európskej komisie Consumer Redress in the EU na adrese consumer-redress.ec.europa.eu.",
        "10.4 Súdy. S výhradou bodov 10.1 a 10.3 možno každý spor, ktorý sa nevyrieši mimosúdne, predložiť príslušným súdom Slovenskej republiky; tým nie je dotknuté vaše právo ako spotrebiteľa začať konanie na súdoch krajiny vášho bydliska.",
      ],
    },
    {
      heading: "11. Zmeny týchto podmienok a kontakt",
      paragraphs: [
        "11.1 Zmeny. Tieto Podmienky môžeme z času na čas aktualizovať, napríklad pri zmenách našich Služieb alebo právnych predpisov. Aktualizované Podmienky zverejníme na tejto stránke s novým dátumom poslednej aktualizácie. Pri podstatných zmenách, ktoré sa týkajú aktívneho predplatného Premium (napríklad zvýšenie ceny), vás navyše vopred upozorníme e-mailom a predplatné môžete zrušiť pred účinnosťou zmeny, ako je opísané v bode 5.5. Ďalším používaním Služieb po účinnosti zmeny aktualizované Podmienky prijímate.",
        "11.2 Kontakt.",
        COMPANY_CONTACT,
      ],
    },
    {
      heading: "12. TallWoodMaker Community (členstvo v komunite)",
      paragraphs: [
        "12.1 Čo to je. TallWoodMaker Community je platená členská časť s príspevkami, videami, súbormi na stiahnutie a komentármi. Členstvo je mesačné predplatné účtované vopred cez Stripe. Obnovuje sa každý mesiac, kým ho nezrušíte.",
        "12.2 Cena. Zakladajúci členovia (prvých 100 platiacich členov) platia 6 € mesačne po celý čas, kým ich členstvo trvá bez prerušenia. Ak zakladajúce členstvo zanikne (zrušením, neúspešnou platbou, ktorá sa nevyrieši, alebo zablokovaním), zakladajúca cena sa pri neskoršom členstve neobnoví. Bežná cena je 9 € mesačne. Ceny sú vrátane DPH, ak sa uplatňuje.",
        "12.3 Zrušenie. Členstvo môžete kedykoľvek zrušiť vo svojom profile cez „Spravovať členstvo“. Po zrušení vám prístup zostáva do konca mesiaca, ktorý ste zaplatili. Už uhradené platby sa nevracajú, okrem prípadov, keď vám na to dáva právo zákon.",
        "12.4 Okamžitý prístup a právo na odstúpenie. Prístup sa začína hneď po zaplatení. Zaškrtnutím políčka pri platbe žiadate o okamžitý prístup a beriete na vedomie, že začatím prístupu strácate 14-dňové právo na odstúpenie od zmluvy.",
        "12.5 Váš obsah. Práva na všetko, čo zverejníte (texty, fotografie, výkresy, súbory), zostávajú vám. Zverejňujete len obsah, ktorý je váš alebo ktorý máte právo zdieľať a ktorý neobsahuje osobné údaje iných ľudí bez ich súhlasu.",
        "12.6 Licencia na prevádzku komunity. Zverejnením udeľujete TallWoodMaker nevýhradnú, bezodplatnú licenciu, obmedzenú na prevádzku komunity, na ukladanie, zobrazovanie, zmenu veľkosti a preklad vášho obsahu pre členov, a to po dobu, kým obsah v komunite zostáva. S vaším osobitným súhlasom, alebo ak je príspevok označený ako verejne zobrazovaný a súhlasili ste s tým, môže byť príspevok zobrazený na verejnej stránke komunity.",
        "12.7 Zmazanie obsahu a účtu. Ktorýkoľvek svoj príspevok a komentár môžete kedykoľvek zmazať. Účet môžete zmazať vo svojom profile; tým sa odstráni váš profil, príspevky, komentáre, výsledky, tipy a fotografie a ukončí sa vaše členstvo. Kópie v zálohách sa odstránia, keď tieto zálohy vypršia.",
        "12.8 Pravidlá, moderovanie a blokovanie. Pravidlá komunity sú súčasťou týchto Podmienok. Členovia môžu nahlásiť ktorýkoľvek príspevok alebo komentár. Obsah, ktorý porušuje pravidlá alebo zákon, môžeme skryť alebo zmazať a člena, ktorý ich porušuje závažne alebo opakovane, môžeme zablokovať. Zablokovaním členstvo zaniká; aktuálny zaplatený mesiac sa nevracia.",
        "12.9 Dôvody a námietky. Ak je váš obsah skrytý alebo zmazaný, alebo ste zablokovaní, môžete si vyžiadať dôvod a podať námietku e-mailom na tom@tallwoodmaker.com.",
        "12.10 Rady nie sú záruka. Príspevky, videá, odpovede a cenové príklady v komunite, od Toma aj od členov, sú zdieľané skúsenosti, nie odborné poradenstvo pre vašu konkrétnu situáciu. Zodpovedáte za ich overenie a za vlastnú prácu, najmä pokiaľ ide o bezpečnosť, elektroinštaláciu, nosné časti a všetko, čo sa upevňuje na stenu. Cenové príklady opisujú jednu zákazku v jednej krajine a nie sú prísľubom príjmu.",
        "12.11 Automatický preklad. Príspevky a komentáre sa prekladajú automaticky, aby si ich členovia mohli prečítať vo svojom jazyku. Strojový preklad môže obsahovať chyby; pôvodný text je vždy dostupný a rozhodujúci je on.",
        "12.12 Videá. Videá v komunite sú určené len pre členov a nesmú sa sťahovať, nahrávať ani zdieľať mimo komunity.",
      ],
    },
  ];
}

export const PRIVACY_SECTIONS_SK: LegalSection[] = [
  {
    heading: "1. Kto sme",
    paragraphs: [
      `${COMPANY} (ďalej len „TallWoodMaker“, „my“ alebo „náš“), je prevádzkovateľom zodpovedným za osobné údaje opísané v týchto zásadách ochrany osobných údajov, ktoré získavame cez tallwoodmaker.com a služby Obchod, Premium a Kurzy opísané v našich obchodných podmienkach.`,
      "Kontakt vo veciach ochrany súkromia: tom@tallwoodmaker.com.",
    ],
  },
  {
    heading: "2. Aké osobné údaje získavame",
    paragraphs: [
      "Údaje o účte a prihlásení: vaša e-mailová adresa, ktorú používame na zaslanie prihlasovacieho odkazu a na priradenie vášho členstva Premium.",
      "Údaje o objednávkach a platbách: keď kúpite produkt alebo si predplatíte Premium, náš spracovateľ platieb Stripe v našom mene získava vaše meno, e-mailovú adresu, fakturačnú adresu a údaje o platobnej karte; my sami vidíme len vašu e-mailovú adresu, údaje o objednávke a stav predplatného – nikdy nie úplné číslo karty.",
      "Obsah, ktorý nám pošlete: ak použijete kontaktný formulár alebo nám napíšete e-mail, získavame meno, e-mailovú adresu a správu, ktoré uvediete, aby sme vám mohli odpovedať.",
      "Údaje z e-mailových zoznamov: ak sa prihlásite na bezplatné stiahnutie (napríklad štartovací zoznam) alebo na čakaciu listinu, získavame vašu e-mailovú adresu, jazyk stránky, ktorý formulár ste použili, a – len ak ste prijali analytické cookies – z ktorej sociálnej siete ste prišli. Ak zaškrtnete aj nepovinné políčko pre newsletter, zaznamenáme tento súhlas spolu s dátumom a presným znením, s ktorým ste súhlasili.",
      "Technické údaje a údaje o používaní: štandardné záznamy webového servera (napríklad IP adresa a typ prehliadača) a, len ak ste to povolili v lište cookies, analytické údaje o tom, ako stránku používate (bod 5).",
    ],
  },
  {
    heading: "3. Ako vaše údaje používame a na akom právnom základe",
    paragraphs: [
      "Vaše osobné údaje používame na: vytvorenie a správu vášho účtu a prístupu k Premium; spracovanie objednávok a platieb a dodanie digitálnych produktov; zasielanie transakčných e-mailov (napríklad prihlasovací odkaz, potvrdenie objednávky alebo odpoveď na vašu správu); zaslanie bezplatného súboru alebo informácií z čakacej listiny, o ktoré ste požiadali; zasielanie občasných e-mailov s tipmi a novými plánmi, len ak ste zaškrtli políčko pre newsletter; zabezpečenie našich systémov a predchádzanie podvodom; a, len s vaším súhlasom, meranie používania stránky a zobrazovanie relevantného marketingu.",
      "Naše právne základy podľa GDPR sú: plnenie zmluvy (článok 6 ods. 1 písm. b)) pri údajoch o účte, objednávkach a predplatnom; zákonná povinnosť (článok 6 ods. 1 písm. c)) pri údajoch, ktoré musíme uchovávať na účtovné a daňové účely; oprávnený záujem (článok 6 ods. 1 písm. f)) pri základných bezpečnostných záznamoch a predchádzaní podvodom; súhlas (článok 6 ods. 1 písm. a)) pri analytických a marketingových cookies, ktorý môžete kedykoľvek odvolať (bod 4); vaša žiadosť (článok 6 ods. 1 písm. b)) pri zaslaní bezplatného súboru alebo informácií z čakacej listiny, na ktoré ste sa prihlásili; a súhlas (článok 6 ods. 1 písm. a)) pri e-mailoch newslettera, ktorý môžete kedykoľvek odvolať odhlásením.",
    ],
  },
  {
    heading: "4. Cookies a sledovanie",
    paragraphs: [
      "Používame vlastný cookie súbor na zapamätanie vašej voľby cookies a, len ak to povolíte v lište cookies, Google Analytics (na pochopenie používania stránky) a Meta Pixel (na meranie a personalizáciu reklám). Nevyhnutné cookies od Supabase a Stripe vás udržiavajú prihláseného a chránia platbu pred podvodmi. Úplný a aktuálny zoznam všetkých cookies, ktoré používame, ich účel a dobu platnosti nájdete na samostatnej stránke Zásady používania cookies. Svoju voľbu môžete kedykoľvek zmeniť cez odkaz na nastavenia cookies v pätičke stránky.",
    ],
  },
  {
    heading: "5. S kým údaje zdieľame",
    paragraphs: [
      "Osobné údaje zdieľame len s poskytovateľmi služieb, ktorí ich potrebujú, aby nám pomohli prevádzkovať tallwoodmaker.com, a vaše osobné údaje nikdy nepredávame:",
      "Stripe, Inc. – spracúva vaše platobné a fakturačné údaje na dokončenie nákupov a predplatného.",
      "Supabase – hostí naše používateľské účty a prihlasovanie a databázu aplikácie, vrátane prihlásení do e-mailových zoznamov.",
      "Resend (Resend, Inc.) – odosiela naše e-maily, vrátane e-mailov s bezplatným súborom, z čakacej listiny a newslettera, a vedie zoznam odberateľov newslettera a stav ich odberu.",
      "Google Analytics (Google LLC) – len ak to povolíte, spracúva údaje o používaní, aby sme rozumeli, ako sa stránka používa.",
      "Meta Pixel (Meta Platforms, Inc.) – len ak to povolíte, spracúva údaje o používaní na meranie a personalizáciu reklám.",
      "Osobné údaje môžeme poskytnúť aj vtedy, keď to vyžaduje zákon, napríklad daňovým orgánom alebo orgánom činným v trestnom konaní.",
    ],
  },
  {
    heading: "6. Prenos údajov do tretích krajín",
    paragraphs: [
      "Niektorí naši poskytovatelia služieb (vrátane Stripe, Google a Resend) sídlia v Spojených štátoch alebo tam údaje prenášajú. Pri prenose osobných údajov mimo Európskeho hospodárskeho priestoru sa spoliehame na záruky, ktoré títo poskytovatelia ponúkajú svojim zákazníkom, ako sú štandardné zmluvné doložky EÚ alebo rovnocenný mechanizmus primeranosti uznaný podľa GDPR.",
    ],
  },
  {
    heading: "7. Doba uchovávania údajov",
    paragraphs: [
      "Údaje o účte uchovávame počas doby, kým je váš účet aktívny, a primeraný čas potom pre prípad, že sa vrátite. Záznamy o objednávkach, faktúrach a platbách uchovávame tak dlho, ako to vyžadujú slovenské účtovné a daňové predpisy (spravidla až 10 rokov). Správy z kontaktného formulára a e-mailovú korešpondenciu uchovávame len tak dlho, ako je potrebné na vybavenie vašej žiadosti, ak zákon nevyžaduje dlhšiu dobu. Prihlásenia do e-mailových zoznamov bez súhlasu s newsletterom uchovávame, kým vám nepošleme to, o čo ste požiadali, a 12 mesiacov potom (alebo 12 mesiacov od prihlásenia, ak sa nič neposlalo), potom sa automaticky zmažú. Odberateľov newslettera uchovávame, kým sa neodhlásia; potom sa automaticky odstráni všetko okrem vašej e-mailovej adresy a dátumu odhlásenia, aby sme vám omylom už nikdy nenapísali. Toto mazanie prebieha automaticky každý deň. Údaje z analytických a marketingových cookies sa uchovávajú počas dôb uvedených na stránke Zásady používania cookies a potom sa zmažú alebo anonymizujú.",
    ],
  },
  {
    heading: "8. Vaše práva podľa GDPR",
    paragraphs: [
      "Ak sa nachádzate v Európskom hospodárskom priestore, máte právo: požiadať o prístup k osobným údajom, ktoré o vás uchovávame; požiadať nás o opravu nepresných údajov; požiadať nás o vymazanie údajov (s výnimkou toho, čo musíme zo zákona uchovať, napríklad faktúr); požiadať o obmedzenie určitého spracúvania alebo proti nemu namietať; dostať svoje údaje v prenosnom formáte; a kedykoľvek odvolať súhlas s analytickými alebo marketingovými cookies, bez vplyvu na zákonnosť spracúvania pred jeho odvolaním.",
      "Odhlásenie z e-mailov: každý e-mail, ktorý posielame, má dole odkaz na odhlásenie a väčšina e-mailových aplikácií zobrazuje aj tlačidlo na odhlásenie. Stačí jedno kliknutie. Môžete tiež odpovedať na ktorýkoľvek náš e-mail alebo napísať na tom@tallwoodmaker.com a zo zoznamu vás vyradíme.",
      "Ak chcete niektoré z týchto práv uplatniť, napíšte nám na tom@tallwoodmaker.com. Ak s našou odpoveďou nie ste spokojní, máte právo podať sťažnosť na Úrad na ochranu osobných údajov Slovenskej republiky (www.dataprotection.gov.sk) alebo na dozorný orgán v krajine EÚ, kde máte bydlisko.",
    ],
  },
  {
    heading: "9. Deti",
    paragraphs: [
      "Naše Služby sú určené širokej dospelej verejnosti a nie sú určené deťom. Vedome nezískavame osobné údaje detí. Ak sa domnievate, že nám osobné údaje poskytlo dieťa, kontaktujte nás prosím na tom@tallwoodmaker.com a zmažeme ich.",
    ],
  },
  {
    heading: "10. Zmeny týchto zásad a kontakt",
    paragraphs: [
      "Tieto zásady ochrany osobných údajov môžeme z času na čas aktualizovať, napríklad pri novej funkcii alebo zmene právnych predpisov. Aktualizované zásady zverejníme na tejto stránke s novým dátumom poslednej aktualizácie; ak je zmena podstatná, vynaložíme aj primerané úsilie, aby sme vás na ňu upozornili (napríklad e-mailom registrovaným používateľom).",
      "Kontakt na prevádzkovateľa:",
      COMPANY_CONTACT,
    ],
  },
  {
    heading: "11. TallWoodMaker Community (komunita)",
    paragraphs: [
      "11.1 Čo spracúvame. Účet a členstvo: vaša e-mailová adresa, prihlasovací identifikátor, stav členstva, či ste zakladajúci člen, a identifikátory zákazníka a predplatného v Stripe. Údaje o karte spracúva Stripe; my ich nikdy nevidíme.",
      "Profil: meno, ktoré si zvolíte, a nepovinne vaša krajina a vaša miestnosť (Doma alebo Dielňa). Ostatní členovia ich vidia pri vašich príspevkoch.",
      "Obsah: vaše príspevky, komentáre, výsledky, cenové tipy, nahlásenia a fotografie a súbory, ktoré nahráte. Údaje o polohe sa z fotografií pri uložení odstraňujú. Cenový tip vidíte len vy; ostatní vidia tipy len ako anonymné súhrny.",
      "Právny základ: plnenie zmluvy o členstve (článok 6 ods. 1 písm. b) GDPR); náš oprávnený záujem na bezpečnosti komunity (moderovanie, nahlásenia, limity proti zneužitiu, článok 6 ods. 1 písm. f)); váš súhlas pri nepovinných e-mailoch o komentároch (článok 6 ods. 1 písm. a)), ktorý môžete odvolať vo svojom profile.",
      "11.2 Kto pre nás údaje spracúva. Stripe (platby), Supabase (databáza, prihlasovanie a úložisko súborov), Vercel (hosting), Resend (e-maily).",
      "Anthropic (automatický preklad): text príspevkov a komentárov sa na preklad odosiela do API spoločnosti Anthropic. Neposiela sa s ním meno, e-mailová adresa ani iné údaje o účte.",
      "Bunny.net / BunnyWay d.o.o., Slovinsko (hosting a prepis videí): hostí Tomove videá a vytvára ich prepis. Keď pozeráte video, Bunny spracúva vašu IP adresu a technické údaje potrebné na jeho doručenie.",
      "Ak poskytovateľ spracúva údaje mimo EÚ/EHP, prenos sa zakladá na rámci EU-US Data Privacy Framework alebo na štandardných zmluvných doložkách (pozri bod 6).",
      "11.3 Ako dlho údaje uchovávame. Váš obsah zostáva, kým ho nezmažete alebo kým nezmažete svoj účet. Zmazaním účtu sa odstráni váš profil, príspevky, komentáre, výsledky, tipy a fotografie. Záznamy o platbách a faktúrach sa uchovávajú počas doby, ktorú vyžadujú účtovné a daňové predpisy (pozri bod 7).",
      "11.4 E-maily. Po zaplatení dostanete uvítací e-mail a jeden e-mail, keď Tom odpovie na vašu žiadosť, pretože sú súčasťou služby. E-maily o komentároch k vašim príspevkom sú vypnuté, kým si ich nezapnete vo svojom profile.",
      "11.5 Vaše práva. Máte právo na prístup, opravu, vymazanie, obmedzenie spracúvania, prenosnosť a právo namietať, ako aj právo podať sťažnosť dozornému orgánu (pozri bod 8). Napíšte na tom@tallwoodmaker.com.",
    ],
  },
];
