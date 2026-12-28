import { DailyPack, DailyWord, DIFFICULTY_XP, WordDifficulty } from '../types/rpg';
import { VOCABULARY } from './vocabulary';

function makeWord(
  dayNumber: number,
  idx: number,
  data: Omit<DailyWord, 'id' | 'dayNumber' | 'xpValue'>,
): DailyWord {
  return {
    ...data,
    id: `day${dayNumber}-w${idx + 1}-${data.word.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
    dayNumber,
    xpValue: DIFFICULTY_XP[data.difficulty],
  };
}

// EXACT USER-REQUESTED DAY 1 WORDS
const DAY_1_WORDS: DailyWord[] = [
  makeWord(1, 0, {
    word: 'Abundant',
    ipa: '/əˈbʌn.dənt/',
    partOfSpeech: 'adjective',
    difficulty: 'easy',
    englishMeaning: 'Existing or available in very large quantities; plentiful.',
    uzbekMeaning: 'mo‘l-ko‘l, serob, ko‘p',
    uzbekExplanation: 'Biror narsa keragidan ham ortiq yoki juda ko‘p miqdorda mavjud bo‘lganda ishlatiladi.',
    pronunciationTipUz: 'Urg‘u ikkinchi bo‘g‘inga tushadi: ə-BUN-dənt ("a" harfi qisqa "ə" tovushida o‘qiladi).',
    synonyms: ['plentiful', 'ample', 'copious', 'profuse'],
    antonyms: ['scarce', 'sparse', 'insufficient'],
    collocations: ['abundant resources', 'abundant evidence', 'abundant supply'],
    exampleSentence: 'The valley provides abundant sunlight and fresh water for agriculture.',
    exampleUzbek: 'Vodiy qishloq xo‘jaligi uchun mo‘l quyosh nuri va toza suv beradi.',
    satPassage: 'Excavations along the ancient riverbank yielded abundant ceramic fragments, allowing historians to reconstruct trade routes with remarkable confidence.',
    satQuestion: 'In the passage, "abundant" most nearly means:',
    satCorrectMeaning: 'plentiful and widely available',
    satDistractors: ['rare and fragile', 'recently imported', 'deliberately hidden'],
  }),
  makeWord(1, 1, {
    word: 'Adversity',
    ipa: '/ədˈvɜːr.sə.ti/',
    partOfSpeech: 'noun',
    difficulty: 'intermediate',
    englishMeaning: 'Difficulties, misfortune, or serious hardship in life.',
    uzbekMeaning: 'qiyinchilik, mashaqqat, sinov',
    uzbekExplanation: 'Inson yoki jamiyat duch keladigan og‘ir sharoit, kulfat va sinovlarni bildiradi.',
    pronunciationTipUz: 'Urg‘u "-VER-" bo‘g‘inida: əd-VER-sə-ti.',
    synonyms: ['hardship', 'misfortune', 'affliction', 'trial'],
    antonyms: ['prosperity', 'fortune', 'comfort'],
    collocations: ['overcome adversity', 'face adversity', 'resilience in adversity'],
    exampleSentence: 'She showed remarkable courage while facing personal adversity.',
    exampleUzbek: 'U shaxsiy qiyinchiliklarga duch kelganda ajoyib jasorat ko‘rsatdi.',
    satPassage: 'Rather than retreating in the face of economic adversity, the cooperative restructured its operations to sustain local employment.',
    satQuestion: 'As used in the text, "adversity" most closely refers to:',
    satCorrectMeaning: 'serious hardship or misfortune',
    satDistractors: ['sudden expansion', 'routine scheduling', 'public celebration'],
  }),
  makeWord(1, 2, {
    word: 'Ambiguous',
    ipa: '/æmˈbɪɡ.ju.əs/',
    partOfSpeech: 'adjective',
    difficulty: 'advanced',
    englishMeaning: 'Open to more than one interpretation; not having one clear meaning.',
    uzbekMeaning: 'noaniq, ikki ma’noli, mujmal',
    uzbekExplanation: 'Bir gap yoki belgi bir necha xil tushunilishi mumkin bo‘lsa, u "ambiguous" bo‘ladi.',
    pronunciationTipUz: 'Urg‘u "BIG" bo‘g‘inida: æm-BIG-yu-əs.',
    synonyms: ['vague', 'unclear', 'equivocal', 'cryptic'],
    antonyms: ['explicit', 'clear', 'unambiguous'],
    collocations: ['ambiguous statement', 'ambiguous wording', 'remain ambiguous'],
    exampleSentence: 'The contract contained an ambiguous clause that confused both parties.',
    exampleUzbek: 'Shartnomada ikkala tomonni ham chalg‘itgan noaniq band bor edi.',
    satPassage: 'Because the committee’s final directive was deliberately ambiguous, regional directors interpreted the mandate in sharply contrasting ways.',
    satQuestion: 'In the context, "ambiguous" most nearly means:',
    satCorrectMeaning: 'open to multiple interpretations',
    satDistractors: ['legally binding', 'widely praised', 'briefly summarized'],
  }),
  makeWord(1, 3, {
    word: 'Benevolent',
    ipa: '/bəˈnev.əl.ənt/',
    partOfSpeech: 'adjective',
    difficulty: 'advanced',
    englishMeaning: 'Well-meaning, kind, and genuinely inclined to help others.',
    uzbekMeaning: 'saxiy, xayrixoh, mehribon',
    uzbekExplanation: 'Boshqalarga yaxshilik qilishni istaydigan, olijanob inson yoki tashkilotga nisbatan ishlatiladi.',
    pronunciationTipUz: 'Urg‘u "NEV" bo‘g‘inida: bə-NEV-ə-lənt ("bene-" = yaxshi).',
    synonyms: ['kind', 'charitable', 'compassionate', 'altruistic'],
    antonyms: ['malevolent', 'cruel', 'selfish'],
    collocations: ['benevolent leader', 'benevolent gesture', 'benevolent donor'],
    exampleSentence: 'A benevolent sponsor funded scholarships for twenty students.',
    exampleUzbek: 'Saxiy homiy yigirma nafar talaba uchun stipendiya moliyalashtirdi.',
    satPassage: 'Although the ruler was outwardly benevolent toward scholars, his patronage also served to consolidate political influence across the empire.',
    satQuestion: 'In the passage, "benevolent" most nearly means:',
    satCorrectMeaning: 'kind and generous',
    satDistractors: ['strict and impatient', 'distant and indifferent', 'suspicious and wary'],
  }),
  makeWord(1, 4, {
    word: 'Coherent',
    ipa: '/koʊˈhɪr.ənt/',
    partOfSpeech: 'adjective',
    difficulty: 'intermediate',
    englishMeaning: 'Logical, consistent, and clearly connected as a unified whole.',
    uzbekMeaning: 'izchil, mantiqiy, bir-biriga bog‘liq',
    uzbekExplanation: 'Fikrlar yoki dalillar tartibli, tushunarli va bir-birini to‘ldiradigan holatda bo‘lsa ishlatiladi.',
    pronunciationTipUz: 'Urg‘u "HIR" bo‘g‘inida: koʊ-HIR-ənt.',
    synonyms: ['logical', 'lucid', 'consistent', 'articulate'],
    antonyms: ['incoherent', 'disjointed', 'muddled'],
    collocations: ['coherent argument', 'coherent plan', 'coherent narrative'],
    exampleSentence: 'Her essay presented a coherent argument supported by historical data.',
    exampleUzbek: 'Uning inshosi tarixiy ma’lumotlar bilan asoslangan izchil dalilni taqdim etdi.',
    satPassage: 'By organizing scattered observations into a coherent framework, the physicist clarified a decade of contradictory measurements.',
    satQuestion: 'Here, "coherent" most nearly means:',
    satCorrectMeaning: 'logical and unified',
    satDistractors: ['overly complex', 'temporarily delayed', 'strictly optional'],
  }),
  makeWord(1, 5, {
    word: 'Detrimental',
    ipa: '/ˌdet.rəˈmen.təl/',
    partOfSpeech: 'adjective',
    difficulty: 'advanced',
    englishMeaning: 'Tending to cause harm, damage, or negative consequences.',
    uzbekMeaning: 'zararli, salbiy ta’sirli',
    uzbekExplanation: 'Sog‘liq, muhit yoki natijaga putur yetkazuvchi omillarni tasvirlashda keng qo‘llaniladi (SAT sevimli so‘zi!).',
    pronunciationTipUz: 'Urg‘u "MEN" bo‘g‘inida: det-rə-MEN-təl.',
    synonyms: ['harmful', 'damaging', 'adverse', 'deleterious'],
    antonyms: ['beneficial', 'helpful', 'advantageous'],
    collocations: ['detrimental effect', 'detrimental to health', 'detrimental impact'],
    exampleSentence: 'Chronic sleep deprivation is detrimental to academic focus.',
    exampleUzbek: 'Surunkali uyqusizlik o‘qishdagi diqqat-e’tiborga zararli ta’sir ko‘rsatadi.',
    satPassage: 'Longitudinal studies indicate that excessive urban light pollution can be detrimental to migratory birds navigating by starlight.',
    satQuestion: 'In the passage, "detrimental" most nearly means:',
    satCorrectMeaning: 'harmful or damaging',
    satDistractors: ['mildly amusing', 'largely irrelevant', 'deeply protective'],
  }),
  makeWord(1, 6, {
    word: 'Eliminate',
    ipa: '/ɪˈlɪm.ə.neɪt/',
    partOfSpeech: 'verb',
    difficulty: 'beginner',
    englishMeaning: 'Completely remove, get rid of, or exclude something.',
    uzbekMeaning: 'bartaraf etmoq, yo‘q qilmoq, chiqarib tashlamoq',
    uzbekExplanation: 'Xato, xavf yoki keraksiz variantlarni butunlay olib tashlashni bildiradi.',
    pronunciationTipUz: 'Urg‘u "LIM" bo‘g‘inida: i-LIM-ə-neyt.',
    synonyms: ['remove', 'eradicate', 'discard', 'abolish'],
    antonyms: ['retain', 'include', 'preserve'],
    collocations: ['eliminate errors', 'eliminate the risk', 'eliminate bias'],
    exampleSentence: 'Careful proofreading helped eliminate spelling mistakes from the report.',
    exampleUzbek: 'Sinchkov tekshiruv hisobotdagi imlo xatolarini bartaraf etishga yordam berdi.',
    satPassage: 'Double-blind trials are designed to eliminate observer bias so that experimental results reflect actual treatment effects.',
    satQuestion: 'In the text, "eliminate" most nearly means:',
    satCorrectMeaning: 'remove completely',
    satDistractors: ['exaggerate greatly', 'measure cautiously', 'record secretly'],
  }),
  makeWord(1, 7, {
    word: 'Explicit',
    ipa: '/ɪkˈsplɪs.ɪt/',
    partOfSpeech: 'adjective',
    difficulty: 'intermediate',
    englishMeaning: 'Stated clearly and in detail, leaving no room for confusion.',
    uzbekMeaning: 'aniq, ochiq-oydin, ravshan',
    uzbekExplanation: 'Hech qanday shubha yoki yashirin ma’no qoldirmasdan ochiq aytilgan qoida yoki fikr.',
    pronunciationTipUz: 'Urg‘u "SPLIS" bo‘g‘inida: ik-SPLIS-it ("ambiguous"ning aksi!).',
    synonyms: ['clear', 'direct', 'unambiguous', 'specific'],
    antonyms: ['implicit', 'ambiguous', 'vague'],
    collocations: ['explicit instructions', 'explicit consent', 'explicit statement'],
    exampleSentence: 'The teacher gave explicit instructions before the timed exam began.',
    exampleUzbek: 'O‘qituvchi vaqtli imtihon boshlanishidan oldin aniq ko‘rsatmalar berdi.',
    satPassage: 'Whereas earlier drafts only hinted at the deadline, the revised memorandum included explicit dates for every deliverable.',
    satQuestion: 'As used in the passage, "explicit" most nearly means:',
    satCorrectMeaning: 'clearly and directly stated',
    satDistractors: ['loosely implied', 'partially deleted', 'silently ignored'],
  }),
  makeWord(1, 8, {
    word: 'Feasible',
    ipa: '/ˈfiː.zə.bəl/',
    partOfSpeech: 'adjective',
    difficulty: 'easy',
    englishMeaning: 'Possible and practical to accomplish successfully.',
    uzbekMeaning: 'amalga oshirsa bo‘ladigan, imkoni bor',
    uzbekExplanation: 'Reja yoki g‘oya haqiqatda bajarish uchun qulay va real bo‘lsa, "feasible" deyiladi.',
    pronunciationTipUz: 'Urg‘u birinchi bo‘g‘inda: FIː-zə-bəl ("ea" uzun "i:" o‘qiladi).',
    synonyms: ['viable', 'practical', 'achievable', 'workable'],
    antonyms: ['impractical', 'unfeasible', 'impossible'],
    collocations: ['economically feasible', 'feasible solution', 'feasible plan'],
    exampleSentence: 'Engineers confirmed that solar power is a feasible option for the island.',
    exampleUzbek: 'Muhandislar quyosh energiyasi orol uchun amalga oshirsa bo‘ladigan variant ekanini tasdiqladilar.',
    satPassage: 'Although the prototype performed well in the lab, analysts questioned whether mass production would be financially feasible.',
    satQuestion: 'In the context, "feasible" most nearly means:',
    satCorrectMeaning: 'practical and achievable',
    satDistractors: ['extremely hazardous', 'purely decorative', 'widely unpopular'],
  }),
  makeWord(1, 9, {
    word: 'Inevitable',
    ipa: '/ɪnˈev.ɪ.tə.bəl/',
    partOfSpeech: 'adjective',
    difficulty: 'expert',
    englishMeaning: 'Certain to happen and impossible to avoid or prevent.',
    uzbekMeaning: 'muqarrar, qochib bo‘lmaydigan',
    uzbekExplanation: 'Qanday harakat qilinmasin, baribir sodir bo‘lishi aniq bo‘lgan voqeaga nisbatan ishlatiladi.',
    pronunciationTipUz: 'Urg‘u "EV" bo‘g‘inida: in-EV-i-tə-bəl.',
    synonyms: ['unavoidable', 'inescapable', 'certain', 'fated'],
    antonyms: ['avoidable', 'preventable', 'unlikely'],
    collocations: ['inevitable consequence', 'inevitable outcome', 'seem inevitable'],
    exampleSentence: 'With rapid urbanization, changes in public transit are inevitable.',
    exampleUzbek: 'Tezkor shaharsozlik sharoitida jamoat transportidagi o‘zgarishlar muqarrar.',
    satPassage: 'Once both sides rejected every compromise offered by the mediators, a prolonged diplomatic standoff appeared inevitable.',
    satQuestion: 'In the passage, "inevitable" most nearly means:',
    satCorrectMeaning: 'certain to happen',
    satDistractors: ['easily prevented', 'unexpectedly delayed', 'open to revision'],
  }),
];

// EXACT USER-REQUESTED DAY 2 WORDS
const DAY_2_WORDS: DailyWord[] = [
  makeWord(2, 0, {
    word: 'Distinct',
    ipa: '/dɪˈstɪŋkt/',
    partOfSpeech: 'adjective',
    difficulty: 'beginner',
    englishMeaning: 'Clearly separate, different, or easily recognizable.',
    uzbekMeaning: 'alohida, yaqqol farqlanadigan, aniq',
    uzbekExplanation: 'Ikki narsa bir-biridan yaqqol ajralib turganda yoki o‘ziga xos bo‘lganda ishlatiladi.',
    pronunciationTipUz: 'Urg‘u ikkinchi bo‘g‘inda: di-STINKT.',
    synonyms: ['separate', 'unique', 'distinguishable', 'clear'],
    antonyms: ['indistinct', 'similar', 'merged'],
    collocations: ['distinct advantage', 'distinct styles', 'distinct possibility'],
    exampleSentence: 'Each region has a distinct dialect and culinary tradition.',
    exampleUzbek: 'Har bir hududning o‘ziga xos shevasi va oshpazlik an’anasi bor.',
    satPassage: 'Biologists classified the birds into two distinct species after noting differences in both plumage and vocalization.',
    satQuestion: 'In the text, "distinct" most nearly means:',
    satCorrectMeaning: 'clearly separate and different',
    satDistractors: ['closely related', 'nearly invisible', 'temporarily absent'],
  }),
  makeWord(2, 1, {
    word: 'Imply',
    ipa: '/ɪmˈplaɪ/',
    partOfSpeech: 'verb',
    difficulty: 'easy',
    englishMeaning: 'Suggest or indicate something indirectly without stating it directly.',
    uzbekMeaning: 'ishora qilmoq, nazarda tutmoq',
    uzbekExplanation: 'Biror fikrni ochiq aytmasdan, so‘z ohangida yoki dalillar orqali anglatish ("infer" bilan farqli: muallif imply qiladi, o‘quvchi infer qiladi).',
    pronunciationTipUz: 'Urg‘u ikkinchi bo‘g‘inda: im-PLAY.',
    synonyms: ['suggest', 'insinuate', 'indicate', 'hint'],
    antonyms: ['state explicitly', 'declare', 'clarify'],
    collocations: ['strongly imply', 'imply a connection', 'seem to imply'],
    exampleSentence: 'Her calm tone seemed to imply that the crisis was already over.',
    exampleUzbek: 'Uning xotirjam ohangi inqiroz allaqachon tugaganiga ishora qilayotgandek edi.',
    satPassage: 'Although the author never condemns the policy outright, her skeptical examples imply strong reservations about its fairness.',
    satQuestion: 'In the passage, "imply" most nearly means:',
    satCorrectMeaning: 'suggest indirectly',
    satDistractors: ['prove mathematically', 'reject publicly', 'translate literally'],
  }),
  makeWord(2, 2, {
    word: 'Substantial',
    ipa: '/səbˈstæn.ʃəl/',
    partOfSpeech: 'adjective',
    difficulty: 'intermediate',
    englishMeaning: 'Of considerable importance, size, amount, or value.',
    uzbekMeaning: 'salmoqli, katta, sezilarli',
    uzbekExplanation: 'Kichik emas, balki sezilarli darajada katta miqdor, dalil yoki o‘zgarishni anglatadi.',
    pronunciationTipUz: 'Urg‘u "STAN" bo‘g‘inida: səb-STAN-shəl.',
    synonyms: ['significant', 'considerable', 'sizable', 'major'],
    antonyms: ['negligible', 'minor', 'trivial'],
    collocations: ['substantial progress', 'substantial evidence', 'substantial investment'],
    exampleSentence: 'The startup achieved substantial growth within its first year.',
    exampleUzbek: 'Startap birinchi yilning o‘zida salmoqli o‘sishga erishdi.',
    satPassage: 'Despite limited funding, the restoration team made substantial progress toward preserving the cathedral’s medieval frescoes.',
    satQuestion: 'As used in the text, "substantial" most nearly means:',
    satCorrectMeaning: 'considerable and significant',
    satDistractors: ['fragile and brief', 'barely noticeable', 'purely accidental'],
  }),
  makeWord(2, 3, {
    word: 'Contradict',
    ipa: '/ˌkɒn.trəˈdɪkt/',
    partOfSpeech: 'verb',
    difficulty: 'intermediate',
    englishMeaning: 'Assert the opposite of a statement or conflict with established facts.',
    uzbekMeaning: 'zid kelmoq, inkor etmoq',
    uzbekExplanation: 'Ikki fikr yoki dalil bir-biriga qarama-qarshi bo‘lganda "contradict" ishlatiladi.',
    pronunciationTipUz: 'Urg‘u oxirgi bo‘g‘inda: kon-trə-DIKT.',
    synonyms: ['refute', 'oppose', 'counter', 'conflict with'],
    antonyms: ['confirm', 'corroborate', 'validate'],
    collocations: ['contradict evidence', 'directly contradict', 'contradict each other'],
    exampleSentence: 'The new sensor readings directly contradict the earlier forecast.',
    exampleUzbek: 'Yangi datchik ko‘rsatkichlari oldingi prognozga bevosita zid keladi.',
    satPassage: 'Several eyewitness journals appear to contradict the official chronology published twenty years after the expedition.',
    satQuestion: 'In the context, "contradict" most nearly means:',
    satCorrectMeaning: 'conflict with or oppose',
    satDistractors: ['support eagerly', 'summarize briefly', 'imitate closely'],
  }),
  makeWord(2, 4, {
    word: 'Notion',
    ipa: '/ˈnoʊ.ʃən/',
    partOfSpeech: 'noun',
    difficulty: 'easy',
    englishMeaning: 'A conception, belief, or general idea about something.',
    uzbekMeaning: 'tushuncha, g‘oya, tasavvur',
    uzbekExplanation: 'Biror mavzu haqidagi umumiy qarash yoki fikrni ifodalaydi.',
    pronunciationTipUz: 'Urg‘u birinchi bo‘g‘inda: NOU-shən.',
    synonyms: ['idea', 'concept', 'belief', 'perception'],
    antonyms: ['ignorance', 'misconception', 'fact'],
    collocations: ['challenge the notion', 'common notion', 'notion that'],
    exampleSentence: 'The experiment challenged the notion that multitasking improves efficiency.',
    exampleUzbek: 'Tajriba bir vaqtda ko‘p ish qilish samaradorlikni oshiradi degan tushunchani shubha ostiga qo‘ydi.',
    satPassage: 'Recent archaeological findings overturn the long-standing notion that early coastal communities lived in complete isolation.',
    satQuestion: 'In the passage, "notion" most nearly means:',
    satCorrectMeaning: 'belief or concept',
    satDistractors: ['physical obstacle', 'written contract', 'financial penalty'],
  }),
  makeWord(2, 5, {
    word: 'Reluctant',
    ipa: '/rɪˈlʌk.tənt/',
    partOfSpeech: 'adjective',
    difficulty: 'advanced',
    englishMeaning: 'Unwilling and hesitant to do something.',
    uzbekMeaning: 'istamaydigan, ikkilanayotgan, tortinchoq',
    uzbekExplanation: 'Biror ishni xohlamasdan yoki ichida shubha bilan bajarishga undalganda ishlatiladi.',
    pronunciationTipUz: 'Urg‘u "LUK" bo‘g‘inida: ri-LUK-tənt.',
    synonyms: ['hesitant', 'unwilling', 'disinclined', 'loath'],
    antonyms: ['eager', 'willing', 'enthusiastic'],
    collocations: ['reluctant to admit', 'reluctant participant', 'remain reluctant'],
    exampleSentence: 'Many investors were reluctant to commit funds during the downturn.',
    exampleUzbek: 'Ko‘pchilik investorlar pasayish davrida mablag‘ kiritishni istashmadi.',
    satPassage: 'Even after reviewing the preliminary figures, the board remained reluctant to abandon its traditional distribution model.',
    satQuestion: 'In the passage, "reluctant" most nearly means:',
    satCorrectMeaning: 'hesitant and unwilling',
    satDistractors: ['deeply determined', 'cheerfully eager', 'completely unaware'],
  }),
  makeWord(2, 6, {
    word: 'Validate',
    ipa: '/ˈvæl.ɪ.deɪt/',
    partOfSpeech: 'verb',
    difficulty: 'advanced',
    englishMeaning: 'Check, confirm, or prove the accuracy and validity of something.',
    uzbekMeaning: 'tasdiqlamoq, asosliligini isbotlamoq',
    uzbekExplanation: 'Nazariya, gipoteza yoki hujjatning haqiqatan to‘g‘ri ekanini dalil bilan tasdiqlash.',
    pronunciationTipUz: 'Urg‘u birinchi bo‘g‘inda: VAL-i-deyt.',
    synonyms: ['confirm', 'verify', 'substantiate', 'corroborate'],
    antonyms: ['invalidate', 'disprove', 'refute'],
    collocations: ['validate a theory', 'validate findings', 'validate data'],
    exampleSentence: 'Independent laboratories repeated the test to validate the discovery.',
    exampleUzbek: 'Mustaqil laboratoriyalar kashfiyotni tasdiqlash uchun tajribani takrorlashdi.',
    satPassage: 'Before publishing the climate model, researchers compared its hindcasts against archival weather records to validate its accuracy.',
    satQuestion: 'Here, "validate" most nearly means:',
    satCorrectMeaning: 'confirm the accuracy of',
    satDistractors: ['delay publication of', 'question the motives of', 'obscure the details of'],
  }),
  makeWord(2, 7, {
    word: 'Assess',
    ipa: '/əˈses/',
    partOfSpeech: 'verb',
    difficulty: 'beginner',
    englishMeaning: 'Evaluate or estimate the nature, quality, or significance of something.',
    uzbekMeaning: 'baholamoq, tahlil qilib aniqlamoq',
    uzbekExplanation: 'Natija, xavf yoki sifatni sinchiklab ko‘rib chiqib xulosa chiqarish.',
    pronunciationTipUz: 'Urg‘u ikkinchi bo‘g‘inda: ə-SES.',
    synonyms: ['evaluate', 'appraise', 'gauge', 'judge'],
    antonyms: ['ignore', 'neglect', 'misjudge'],
    collocations: ['assess the impact', 'assess risk', 'assess performance'],
    exampleSentence: 'Experts gathered to assess the impact of the new policy.',
    exampleUzbek: 'Mutaxassislar yangi siyosatning ta’sirini baholash uchun yig‘ilishdi.',
    satPassage: 'To assess the effectiveness of urban tree canopies, planners measured afternoon street temperatures across twelve neighborhoods.',
    satQuestion: 'In the passage, "assess" most nearly means:',
    satCorrectMeaning: 'evaluate or measure',
    satDistractors: ['prevent abruptly', 'conceal permanently', 'celebrate publicly'],
  }),
  makeWord(2, 8, {
    word: 'Compelling',
    ipa: '/kəmˈpel.ɪŋ/',
    partOfSpeech: 'adjective',
    difficulty: 'expert',
    englishMeaning: 'Evoking strong interest, attention, or convincing proof.',
    uzbekMeaning: 'ishonarli, ta’sirchan, rad etib bo‘lmaydigan',
    uzbekExplanation: 'Dalil juda kuchli bo‘lsa yoki hikoya odamni o‘ziga rom etsa "compelling" deb ataladi.',
    pronunciationTipUz: 'Urg‘u "PEL" bo‘g‘inida: kəm-PEL-ing.',
    synonyms: ['persuasive', 'convincing', 'captivating', 'powerful'],
    antonyms: ['unconvincing', 'weak', 'mundane'],
    collocations: ['compelling evidence', 'compelling argument', 'compelling reason'],
    exampleSentence: 'The documentary offers compelling evidence about deep-sea ecosystems.',
    exampleUzbek: 'Hujjatli film chuqur dengiz ekotizimlari haqida ishonarli dalillarni taqdim etadi.',
    satPassage: 'Although several alternative theories survived scrutiny, the genetic evidence provided the most compelling explanation for the migration.',
    satQuestion: 'In the passage, "compelling" most nearly means:',
    satCorrectMeaning: 'strongly convincing',
    satDistractors: ['barely audible', 'highly repetitive', 'rarely mentioned'],
  }),
  makeWord(2, 9, {
    word: 'Convey',
    ipa: '/kənˈveɪ/',
    partOfSpeech: 'verb',
    difficulty: 'intermediate',
    englishMeaning: 'Communicate or express an idea, feeling, or message clearly.',
    uzbekMeaning: 'yetkazmoq, ifodalamoq, bildirmoq',
    uzbekExplanation: 'O‘z fikri, his-tuyg‘usi yoki muhim xabarni tinglovchi/o‘quvchiga tushunarli qilib yetkazish.',
    pronunciationTipUz: 'Urg‘u oxirgi bo‘g‘inda: kən-VEY.',
    synonyms: ['communicate', 'express', 'transmit', 'impart'],
    antonyms: ['withhold', 'conceal', 'suppress'],
    collocations: ['convey a message', 'convey emotion', 'convey meaning'],
    exampleSentence: 'Minimalist posters can convey complex ideas with just a few words.',
    exampleUzbek: 'Minimalistik plakatlar murakkab g‘oyalarni bor-yo‘g‘i bir nechta so‘z bilan ifodalay oladi.',
    satPassage: 'Through stark lighting and silence rather than dialogue, the director manages to convey the protagonist’s growing isolation.',
    satQuestion: 'In the context, "convey" most nearly means:',
    satCorrectMeaning: 'communicate or express',
    satDistractors: ['conceal entirely', 'interrupt sharply', 'dismiss casually'],
  }),
];

export const WORDS_PER_DAY = 15;

const DIFF_ROTATION: WordDifficulty[] = [
  'beginner',
  'easy',
  'intermediate',
  'advanced',
  'expert',
  'easy',
  'intermediate',
  'advanced',
  'intermediate',
  'expert',
  'easy',
  'intermediate',
  'advanced',
  'intermediate',
  'expert',
];

const DAY_THEMES = [
  { title: 'Core SAT Foundations', focusUz: 'Asosiy SAT mantiq, C1/C2 va tahlil so‘zlari' },
  { title: 'Evidence & Evaluation', focusUz: 'Dalil, baholash va fikr yetkazish so‘zlari' },
  { title: 'Rhetoric & Precision', focusUz: 'Aniq dalillash va akademik nutq' },
  { title: 'Science & Discovery', focusUz: 'Ilmiy matnlar va tadqiqot leksikasi' },
  { title: 'Society & Governance', focusUz: 'Jamiyat, tarix va siyosiy tahlil' },
  { title: 'Tone & Nuance', focusUz: 'Matn ohangi va nozik ma’no farqlari' },
  { title: 'Argument Mastery', focusUz: 'Bahs, isbotlash va qarshi dalillar' },
  { title: 'Literature & Style', focusUz: 'Badiiy adabiyot va obrazli ifodalar' },
  { title: 'Systems & Change', focusUz: 'Jarayon, o‘zgarish va sabab-oqibat' },
  { title: 'Grandmaster Lexicon', focusUz: 'Yuqori balli C2 / SAT so‘zlari' },
];

function convertVocabToDailyWord(
  v: (typeof VOCABULARY)[number],
  dayNumber: number,
  indexInDay: number,
  allAvailable: typeof VOCABULARY,
  globalOffset: number,
): DailyWord {
  const difficulty: WordDifficulty =
    v.level === 'C2'
      ? indexInDay % 3 === 0
        ? 'expert'
        : 'advanced'
      : DIFF_ROTATION[indexInDay % DIFF_ROTATION.length];

  // Deterministic distinct distractors drawn from neighboring vocabulary words
  const distractors: string[] = [];
  const totalLen = allAvailable.length;
  for (let step = 1; step <= 6 && distractors.length < 3; step++) {
    const candidate = allAvailable[(globalOffset + step * 7) % totalLen];
    if (candidate && candidate.id !== v.id) {
      const defShort = candidate.definition.slice(0, 66);
      if (!distractors.includes(defShort) && defShort !== v.definition.slice(0, 66)) {
        distractors.push(defShort);
      }
    }
  }
  while (distractors.length < 3) {
    distractors.push(['unrelated physical concept', 'temporary minor delay', 'accidental formal error'][distractors.length]);
  }

  return makeWord(dayNumber, indexInDay, {
    word: v.word.charAt(0).toUpperCase() + v.word.slice(1),
    ipa: v.ipa,
    partOfSpeech: v.partOfSpeech,
    difficulty,
    cefrLevel: v.level,
    englishMeaning: v.definition,
    uzbekMeaning: v.uzbek,
    uzbekExplanation: v.uzbekExplanation,
    pronunciationTipUz: `Talaffuz: ${v.ipa}. Avval UK/US audioni eshitib, urg‘uli bo‘g‘inga e’tibor bering.`,
    synonyms: v.synonyms.length ? v.synonyms : ['similar', 'related'],
    antonyms: v.antonyms.length ? v.antonyms : ['opposite'],
    collocations: v.collocations.length ? v.collocations : [`use ${v.word}`],
    exampleSentence: v.example,
    exampleUzbek: v.exampleUzbek,
    satPassage: v.example2 || v.example,
    satQuestion: `In this context, "${v.word}" most nearly means:`,
    satCorrectMeaning: v.definition.slice(0, 72),
    satDistractors: distractors,
  });
}

function buildAllDays(): DailyPack[] {
  // Tag custom Day 1 & Day 2 seed words with CEFR levels (C1/C2)
  const day1Base: DailyWord[] = DAY_1_WORDS.map((w) => ({
    ...w,
    cefrLevel: w.difficulty === 'expert' || w.difficulty === 'advanced' ? 'C2' : 'C1',
  }));
  const day2Base: DailyWord[] = DAY_2_WORDS.map((w) => ({
    ...w,
    cefrLevel: w.difficulty === 'expert' || w.difficulty === 'advanced' ? 'C2' : 'C1',
  }));

  // Exclude words already used in custom Day 1 & Day 2 seeds so every word is unique
  const used = new Set(
    [...day1Base, ...day2Base].map((w) => w.word.trim().toLowerCase()),
  );
  const available = VOCABULARY.filter((w) => !used.has(w.word.trim().toLowerCase()));

  // Top up Day 1 (+5) and Day 2 (+5) so EVERY day has 15 challenges!
  let cursor = 0;
  const day1Extra = available
    .slice(cursor, cursor + (WORDS_PER_DAY - day1Base.length))
    .map((v, i) => convertVocabToDailyWord(v, 1, day1Base.length + i, available, cursor + i));
  cursor += day1Extra.length;

  const day2Extra = available
    .slice(cursor, cursor + (WORDS_PER_DAY - day2Base.length))
    .map((v, i) => convertVocabToDailyWord(v, 2, day2Base.length + i, available, cursor + i));
  cursor += day2Extra.length;

  const packs: DailyPack[] = [
    {
      dayNumber: 1,
      title: DAY_THEMES[0].title,
      focusUz: DAY_THEMES[0].focusUz,
      words: [...day1Base, ...day1Extra],
    },
    {
      dayNumber: 2,
      title: DAY_THEMES[1].title,
      focusUz: DAY_THEMES[1].focusUz,
      words: [...day2Base, ...day2Extra],
    },
  ];

  // Pack ALL remaining C1 & C2 words into consecutive 15-word days
  let dayNum = 3;
  while (cursor < available.length) {
    const chunk = available.slice(cursor, cursor + WORDS_PER_DAY);
    const words = chunk.map((v, i) =>
      convertVocabToDailyWord(v, dayNum, i, available, cursor + i),
    );
    const c2Count = words.filter((w) => w.cefrLevel === 'C2').length;
    const categoryLabel = chunk[0]?.category || 'C1/C2 Vocabulary';
    const theme = DAY_THEMES[(dayNum - 1) % DAY_THEMES.length];

    packs.push({
      dayNumber: dayNum,
      title: dayNum <= DAY_THEMES.length ? theme.title : `${categoryLabel} · Pack ${dayNum}`,
      focusUz: `${c2Count > chunk.length / 2 ? 'C2 Proficiency' : 'C1 Advanced'} — ${words.length} ta kunlik challenge (${categoryLabel})`,
      words,
    });

    cursor += chunk.length;
    dayNum += 1;
  }

  return packs;
}

export const DAILY_CURRICULUM: DailyPack[] = buildAllDays();

export const TOTAL_DAYS = DAILY_CURRICULUM.length;

export const DAILY_PACK_BY_NUMBER: Record<number, DailyPack> = Object.fromEntries(
  DAILY_CURRICULUM.map((p) => [p.dayNumber, p]),
);

export const ALL_DAILY_WORDS: DailyWord[] = DAILY_CURRICULUM.flatMap((p) => p.words);

export const DAILY_WORD_STATS = {
  total: ALL_DAILY_WORDS.length,
  c1: ALL_DAILY_WORDS.filter((w) => w.cefrLevel === 'C1').length,
  c2: ALL_DAILY_WORDS.filter((w) => w.cefrLevel === 'C2').length,
  totalDays: TOTAL_DAYS,
  wordsPerDay: WORDS_PER_DAY,
};

export const DAILY_WORD_BY_ID: Record<string, DailyWord> = Object.fromEntries(
  ALL_DAILY_WORDS.map((w) => [w.id, w]),
);

export function getDayPack(dayNumber: number): DailyPack {
  return DAILY_PACK_BY_NUMBER[dayNumber] || DAILY_CURRICULUM[0];
}
