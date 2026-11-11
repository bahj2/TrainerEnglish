// Bilingual (English + Khmer) study & exam guide content
const b = (en, km) => ({ en, km });

export const STUDY_PLAN = [
  b("Take one full mock test in Real exam mode first. Your weakest skill is where you start.", "ធ្វើ Full mock test ក្នុង Real exam mode មួយដងជាមុនសិន។ ជំនាញណាខ្សោយជាងគេ ចាប់ផ្ដើមពីជំនាញនោះ។"),
  b("Study a little every day (45–60 min) instead of a long session once a week. Your brain remembers better with repetition.", "រៀនបន្តិចៗរៀងរាល់ថ្ងៃ (៤៥–៦០ នាទី) ប្រសើរជាងរៀនយូរម្ដងក្នុងមួយសប្ដាហ៍។ ខួរក្បាលចាំបានល្អជាងតាមរយៈការធ្វើម្ដងហើយម្ដងទៀត។"),
  b("Daily routine: 10 min Review (saved words), 15 min Listening or Fast Speech, 15 min one skill in Training mode, 10 min speaking aloud.", "ទម្លាប់ប្រចាំថ្ងៃ៖ ១០ នាទី Review (ពាក្យដែលបានរក្សាទុក) ១៥ នាទី Listening ឬ Fast Speech ១៥ នាទី ហាត់ជំនាញមួយក្នុង Training mode និង ១០ នាទី និយាយឮៗ។"),
  b("Learn the technique first (Technique page, step by step), then practise it in Training mode with hints, and only then try Real exam mode.", "រៀនបច្ចេកទេសជាមុន (ទំព័រ Technique ម្ដងមួយជំហាន) បន្ទាប់មកហាត់ក្នុង Training mode ដែលមានគន្លឹះ ហើយចុងក្រោយទើបសាក Real exam mode។"),
  b("After every test, review each wrong answer: why was it wrong, and where was the answer in the text? This is where most progress happens.", "ក្រោយតេស្តនីមួយៗ ពិនិត្យចម្លើយខុសម្ដងមួយៗ៖ ហេតុអ្វីខុស ហើយចម្លើយនៅកន្លែងណាក្នុងអត្ថបទ? នេះជាកន្លែងដែលអ្នករីកចម្រើនច្រើនជាងគេ។"),
  b("Once a week, take one full mock test and check your History chart. If a score stops rising, change how you practise that skill.", "ម្ដងក្នុងមួយសប្ដាហ៍ ធ្វើ Full mock test មួយ ហើយមើលក្រាហ្វក្នុង History។ បើពិន្ទុឈប់ឡើង ត្រូវប្ដូររបៀបហាត់ជំនាញនោះ។"),
];

export const VOCAB = {
  answer: b(
    "Yes — you need to remember words, but not as long lists of single words. Learn words in chunks (collocations and phrases) with an example sentence, and review them with spaced repetition until you can use them when you speak and write.",
    "បាទ/ចាស — អ្នកត្រូវចាំពាក្យ ប៉ុន្តែមិនមែនចាំជាបញ្ជីពាក្យវែងៗដាច់ៗទេ។ ត្រូវរៀនពាក្យជាឃ្លា (collocation និង phrase) ជាមួយប្រយោគឧទាហរណ៍ ហើយរំលឹកវាដោយ spaced repetition រហូតដល់អ្នកអាចប្រើវាពេលនិយាយ និងសរសេរបាន។"
  ),
  dos: [
    b("Learn 8–12 new words a day and save them to Review. Old words first, then new ones.", "រៀនពាក្យថ្មី ៨–១២ ពាក្យក្នុងមួយថ្ងៃ ហើយរក្សាទុកក្នុង Review។ រំលឹកពាក្យចាស់មុន រួចទើបពាក្យថ្មី។"),
    b("Learn the chunk, not the word: not just 'impact', but 'have a significant impact on'.", "រៀនជាឃ្លា មិនមែនតែពាក្យ៖ មិនមែនគ្រាន់តែ 'impact' ទេ ប៉ុន្តែ 'have a significant impact on'។"),
    b("Listen to each word and repeat it aloud — if you cannot say it, you will not recognise it in Listening.", "ស្ដាប់ពាក្យនីមួយៗ ហើយនិយាយតាមឮៗ — បើអ្នកមិនអាចនិយាយវាបាន អ្នកក៏ស្ដាប់វាមិនស្គាល់ក្នុង Listening ដែរ។"),
    b("Learn synonyms (paraphrases). Reading and Listening questions almost never use the same words as the text.", "រៀនពាក្យមានន័យដូចគ្នា (paraphrase)។ សំណួរ Reading និង Listening ស្ទើរតែមិនដែលប្រើពាក្យដូចគ្នានឹងអត្ថបទទេ។"),
    b("Use every new word in one sentence about your own life. Personal sentences stay in memory.", "ប្រើពាក្យថ្មីនីមួយៗក្នុងប្រយោគមួយអំពីជីវិតរបស់អ្នកផ្ទាល់។ ប្រយោគផ្ទាល់ខ្លួនងាយចាំយូរ។"),
  ],
  donts: [
    b("Don't memorise long word lists without examples — you forget 80% within a week.", "កុំទន្ទេញបញ្ជីពាក្យវែងៗដោយគ្មានឧទាហរណ៍ — អ្នកនឹងភ្លេច ៨០% ក្នុងរយៈពេលមួយសប្ដាហ៍។"),
    b("Don't memorise whole essays or speaking answers. Examiners notice and give a lower score.", "កុំទន្ទេញអត្ថបទ essay ឬចម្លើយ Speaking ទាំងមូល។ អ្នកប្រឡងដឹង ហើយផ្ដល់ពិន្ទុទាប។"),
    b("Don't use a rare word if you are not sure of its meaning — a simple correct word scores better than a wrong advanced word.", "កុំប្រើពាក្យកម្រ បើអ្នកមិនប្រាកដអត្ថន័យ — ពាក្យសាមញ្ញត្រឹមត្រូវ បានពិន្ទុល្អជាងពាក្យខ្ពស់ៗដែលប្រើខុស។"),
  ],
};

export const SKILL_STEPS = {
  reading: [
    b("Read the title and skim the passage in 2 minutes: what is each paragraph about?", "អានចំណងជើង ហើយអានរំលងអត្ថបទក្នុង ២ នាទី៖ កថាខណ្ឌនីមួយៗនិយាយអំពីអ្វី?"),
    b("Read the question and underline the keywords (names, numbers, dates, unusual words).", "អានសំណួរ ហើយគូសបន្ទាត់ពាក្យគន្លឹះ (ឈ្មោះ លេខ កាលបរិច្ឆេទ ពាក្យប្លែកៗ)។"),
    b("Scan the passage for those keywords or their synonyms. Questions usually follow the order of the text.", "ស្វែងរកពាក្យគន្លឹះ ឬពាក្យមានន័យដូចក្នុងអត្ថបទ។ សំណួរភាគច្រើនរៀបតាមលំដាប់អត្ថបទ។"),
    b("Read the sentence before and after carefully — that is where the answer is.", "អានប្រយោគមុន និងក្រោយឲ្យបានល្អិតល្អន់ — ចម្លើយនៅទីនោះ។"),
    b("Stuck for more than 90 seconds? Guess, mark it, and move on. Never leave an answer blank.", "ជាប់លើសពី ៩០ វិនាទី? ទាយ ចំណាំទុក ហើយបន្តទៅមុខ។ កុំទុកចម្លើយទទេ។"),
  ],
  listening: [
    b("Before the audio starts, read the questions and predict the answer type (a number, a name, a place, a verb?).", "មុនពេលសំឡេងចាប់ផ្ដើម អានសំណួរ ហើយទាយប្រភេទចម្លើយ (លេខ ឈ្មោះ ទីកន្លែង កិរិយាសព្ទ?)។"),
    b("Listen for synonyms of the keywords, not the same words.", "ស្ដាប់រកពាក្យមានន័យដូចនឹងពាក្យគន្លឹះ មិនមែនពាក្យដដែលទេ។"),
    b("Watch out for distractors: speakers often say one answer and then correct it ('Actually, no, it's Tuesday').", "ប្រយ័ត្នអន្ទាក់៖ អ្នកនិយាយច្រើនតែនិយាយចម្លើយមួយ រួចកែវិញ ('Actually, no, it's Tuesday')។"),
    b("Write while you listen. If you miss one answer, forget it and focus on the next question.", "សរសេរពេលកំពុងស្ដាប់។ បើខកចម្លើយមួយ ភ្លេចវាចោល ហើយផ្ដោតលើសំណួរបន្ទាប់។"),
    b("At the end, check spelling, plurals (-s) and the word limit.", "នៅចុងក្រោយ ពិនិត្យអក្ខរាវិរុទ្ធ ពហុវចនៈ (-s) និងចំនួនពាក្យកំណត់។"),
  ],
  writing: [
    b("Spend 3–5 minutes planning: underline what the task asks, decide your opinion, write 2 main ideas.", "ចំណាយ ៣–៥ នាទីដើម្បីរៀបផែនការ៖ គូសបន្ទាត់អ្វីដែលលំហាត់សួរ សម្រេចមតិរបស់អ្នក សរសេរគំនិតសំខាន់ ២។"),
    b("Introduction: paraphrase the question + give your clear position.", "សេចក្ដីផ្ដើម៖ សរសេរសំណួរឡើងវិញដោយពាក្យផ្សេង + បង្ហាញជំហររបស់អ្នកឲ្យច្បាស់។"),
    b("Each body paragraph: one main idea → explain → give a specific example.", "កថាខណ្ឌនីមួយៗ៖ គំនិតសំខាន់មួយ → ពន្យល់ → ផ្ដល់ឧទាហរណ៍ជាក់លាក់។"),
    b("Conclusion: repeat your position in new words. No new ideas.", "សេចក្ដីសន្និដ្ឋាន៖ និយាយជំហររបស់អ្នកម្ដងទៀតដោយពាក្យថ្មី។ កុំដាក់គំនិតថ្មី។"),
    b("Keep the last 3 minutes to check grammar, articles (a/the), and the word count.", "ទុក ៣ នាទីចុងក្រោយដើម្បីពិនិត្យវេយ្យាករណ៍ articles (a/the) និងចំនួនពាក្យ។"),
  ],
};

export const SPEAK_PHRASES = [
  { group: "Starting an answer", km: "ចាប់ផ្ដើមចម្លើយ", items: ["Well, to be honest, …", "That's an interesting question. I'd say …", "Personally, I think …"] },
  { group: "Buying time to think", km: "ទិញពេលដើម្បីគិត", items: ["Let me think about that for a second.", "I've never really thought about it, but …", "That's a tricky one, …"] },
  { group: "Giving reasons & examples", km: "ផ្ដល់មូលហេតុ និងឧទាហរណ៍", items: ["The main reason is that …", "For instance, when I was at school, …", "A good example of this is …"] },
  { group: "Contrasting", km: "ប្រៀបធៀបផ្ទុយ", items: ["On the other hand, …", "Having said that, …", "It depends — in some cases …, but in others …"] },
  { group: "Correcting yourself", km: "កែខ្លួនឯង", items: ["What I mean is …", "Or rather, …", "Let me put it another way."] },
  { group: "Finishing", km: "បញ្ចប់", items: ["So overall, I'd say …", "That's why I think …", "So, yes, that's basically how I feel about it."] },
];

export const SPEAK_TYPES = {
  ielts: [
    {
      name: "Part 1 — short questions about you",
      steps: [b("Answer the question directly.", "ឆ្លើយសំណួរដោយផ្ទាល់។"), b("Give one reason.", "ផ្ដល់មូលហេតុមួយ។"), b("Add a short example or detail. (2–3 sentences total)", "បន្ថែមឧទាហរណ៍ ឬព័ត៌មានខ្លីមួយ។ (សរុប ២–៣ ប្រយោគ)")],
      example: "Do you like reading? — Yes, I really do, especially in the evenings. It helps me relax after work. At the moment I'm reading a novel by Haruki Murakami.",
    },
    {
      name: "Part 2 — the cue card (1 min prep, 2 min talk)",
      steps: [b("In the 1 minute: write 3–4 keywords for each bullet point, not sentences.", "ក្នុង ១ នាទី៖ សរសេរពាក្យគន្លឹះ ៣–៤ សម្រាប់ចំណុចនីមួយៗ មិនមែនប្រយោគទេ។"), b("Start: 'I'd like to talk about…'", "ចាប់ផ្ដើម៖ 'I'd like to talk about…'"), b("Follow the bullet points in order, using past tenses for stories.", "និយាយតាមចំណុចតាមលំដាប់ ប្រើកាលអតីតសម្រាប់រឿងរ៉ាវ។"), b("Spend the most time on the last point (how you felt / why). Keep talking until the examiner stops you.", "ចំណាយពេលច្រើនជាងគេលើចំណុចចុងក្រោយ (អារម្មណ៍ / ហេតុអ្វី)។ និយាយបន្តរហូតដល់អ្នកប្រឡងបញ្ឈប់។")],
      example: "Describe a place you visited. → Notes: Kampot · last April · with cousins · river, pepper farm · peaceful → felt calm.",
    },
    {
      name: "Part 3 — discussion (opinions about society)",
      steps: [b("Give your opinion clearly.", "ផ្ដល់មតិរបស់អ្នកឲ្យច្បាស់។"), b("Explain why, with a general reason (about people or society, not only you).", "ពន្យល់ហេតុអ្វី ដោយមូលហេតុទូទៅ (អំពីមនុស្ស ឬសង្គម មិនមែនតែខ្លួនអ្នក)។"), b("Give an example, then show the other side ('Having said that…').", "ផ្ដល់ឧទាហរណ៍ រួចបង្ហាញម្ខាងទៀត ('Having said that…')។"), b("Finish with a short conclusion. (4–6 sentences)", "បញ្ចប់ដោយសេចក្ដីសន្និដ្ឋានខ្លី។ (៤–៦ ប្រយោគ)")],
      example: "Should cities ban cars? — I think they should limit them, mainly because traffic pollution harms everyone's health. Paris, for instance… Having said that, …",
    },
  ],
  toefl: [
    {
      name: "Take an Interview (45 seconds each)",
      steps: [b("Say your answer in the first sentence.", "និយាយចម្លើយរបស់អ្នកក្នុងប្រយោគទីមួយ។"), b("Give reason 1 with a quick detail.", "ផ្ដល់មូលហេតុទី ១ ជាមួយព័ត៌មានខ្លី។"), b("Give reason 2 or a personal example.", "ផ្ដល់មូលហេតុទី ២ ឬឧទាហរណ៍ផ្ទាល់ខ្លួន។"), b("One-line conclusion if time allows.", "សេចក្ដីសន្និដ្ឋានមួយប្រយោគ បើមានពេល។")],
      example: "Do you prefer studying alone or in groups? — I prefer studying alone. First, I can go at my own speed… Second, … So for me, alone works best.",
    },
    {
      name: "Listen and Repeat",
      steps: [b("Listen to the whole sentence; notice the stressed words.", "ស្ដាប់ប្រយោគទាំងមូល ចំណាំពាក្យដែលសង្កត់សំឡេង។"), b("Repeat with the same rhythm, linking words together.", "និយាយតាមដោយចង្វាក់ដូចគ្នា ភ្ជាប់ពាក្យជាមួយគ្នា។"), b("If you forget a word, keep going — don't stop.", "បើភ្លេចពាក្យមួយ បន្តទៅមុខ — កុំឈប់។")],
      example: "Practise in Fast Speech and Accent Lab to copy native rhythm.",
    },
  ],
  duolingo: [
    {
      name: "Read, Then Speak / Listen, Then Speak (30–90 seconds)",
      steps: [b("Use the prep time to note: main answer + 2 reasons + 1 example.", "ប្រើពេលត្រៀមដើម្បីកត់៖ ចម្លើយសំខាន់ + មូលហេតុ ២ + ឧទាហរណ៍ ១។"), b("Answer every part of the prompt (it often has 2–3 small questions).", "ឆ្លើយគ្រប់ផ្នែកនៃសំណួរ (ជាញឹកញាប់មានសំណួរតូចៗ ២–៣)។"), b("Speak for the full time — longer, fluent answers score higher.", "និយាយពេញពេលកំណត់ — ចម្លើយវែង និងរលូន បានពិន្ទុខ្ពស់ជាង។")],
      example: "Talk about a skill you want to learn. → coding · get a better job · built a small website last year · plan: online course.",
    },
    {
      name: "Speaking Sample (1–3 minutes)",
      steps: [b("Introduce your topic in one sentence.", "ណែនាំប្រធានបទក្នុងមួយប្រយោគ។"), b("Develop 2 points with examples, using linking phrases.", "ពង្រីកចំណុច ២ ជាមួយឧទាហរណ៍ ដោយប្រើឃ្លាភ្ជាប់។"), b("Conclude and restate your opinion.", "សន្និដ្ឋាន ហើយនិយាយមតិឡើងវិញ។")],
      example: "Use 'First of all… / Another reason is… / So overall…' to stay organised.",
    },
  ],
};

export const SPEAK_MISTAKES = [
  b("Answering with one word ('Yes.' / 'No.'). Always extend with a reason.", "ឆ្លើយតែមួយពាក្យ ('Yes.' / 'No.')។ ត្រូវពង្រីកដោយមូលហេតុជានិច្ច។"),
  b("Long silences. Use a 'buying time' phrase instead of stopping.", "ស្ងាត់យូរ។ ប្រើឃ្លា 'ទិញពេល' ជំនួសការឈប់។"),
  b("Speaking too fast to sound fluent. Clear and steady is better than fast.", "និយាយលឿនពេកដើម្បីឲ្យស្ដាប់ទៅរលូន។ ច្បាស់ និងស្មើៗ ល្អជាងលឿន។"),
  b("Dropping final sounds (-s, -ed, -t). Khmer speakers often drop them — they change the meaning and the grammar score.", "បាត់សំឡេងចុង (-s, -ed, -t)។ អ្នកនិយាយខ្មែរច្រើនតែបាត់វា — វាប្ដូរអត្ថន័យ និងពិន្ទុវេយ្យាករណ៍។"),
  b("Using memorised answers that don't fit the question. Examiners lower the score.", "ប្រើចម្លើយទន្ទេញដែលមិនត្រូវនឹងសំណួរ។ អ្នកប្រឡងនឹងបន្ថយពិន្ទុ។"),
  b("Using only the present tense. Show past, future and conditionals ('If I had more time, I would…').", "ប្រើតែកាលបច្ចុប្បន្ន។ បង្ហាញកាលអតីត អនាគត និងប្រយោគលក្ខខណ្ឌ ('If I had more time, I would…')។"),
  b("Worrying about accent. You don't need a British or American accent — you need clear sounds and natural stress.", "បារម្ភពីសំនៀង។ អ្នកមិនចាំបាច់មានសំនៀងអង់គ្លេស ឬអាមេរិកទេ — អ្នកត្រូវការសំឡេងច្បាស់ និងការសង្កត់ធម្មជាតិ។"),
];

export const EXAM_DAY = [
  b("Sleep well the night before. Don't learn new material on the last day — just review.", "គេងឲ្យបានល្អនៅយប់មុន។ កុំរៀនមេរៀនថ្មីនៅថ្ងៃចុងក្រោយ — គ្រាន់តែរំលឹក។"),
  b("Arrive early (or for Duolingo, test your mic, camera and a quiet room 30 min before).", "ទៅដល់មុនម៉ោង (ឬសម្រាប់ Duolingo សាកមីក្រូហ្វូន កាមេរ៉ា និងបន្ទប់ស្ងាត់ ៣០ នាទីមុន)។"),
  b("Watch the clock in every section. Move on from a hard question — easy marks are worth the same.", "មើលនាឡិកាក្នុងគ្រប់ផ្នែក។ រំលងសំណួរពិបាក — ពិន្ទុងាយៗមានតម្លៃដូចគ្នា។"),
  b("Never leave a blank answer — there is no penalty for guessing.", "កុំទុកចម្លើយទទេ — គ្មានការដកពិន្ទុសម្រាប់ការទាយទេ។"),
  b("If one section goes badly, forget it. Each section is scored separately.", "បើផ្នែកមួយធ្វើមិនល្អ ភ្លេចវាចោល។ ផ្នែកនីមួយៗដាក់ពិន្ទុដាច់ដោយឡែក។"),
];
