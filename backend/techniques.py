def S(en, km):
    return {"en": en, "km": km}


TYPES = [
    {"id": "tfng", "exam": ["ielts"], "skill": "reading", "name": "True / False / Not Given", "steps": [
        S("Read the statement and underline the keywords (names, numbers, key verbs).", "អានឃ្លា ហើយគូសបន្ទាត់ពាក្យគន្លឹះ (ឈ្មោះ លេខ កិរិយាស័ព្ទសំខាន់)។"),
        S("Scan the passage for those keywords or their synonyms to find the matching sentence.", "ស្វែងរកពាក្យគន្លឹះ ឬពាក្យមានន័យដូចគ្នាក្នុងអត្ថបទ ដើម្បីរកឃ្លាដែលត្រូវគ្នា។"),
        S("Read that sentence slowly and compare the meaning, word by word.", "អានឃ្លានោះយឺតៗ ហើយប្រៀបធៀបអត្ថន័យម្តងមួយពាក្យ។"),
        S("Same meaning = True. Opposite = False. Not mentioned = Not Given.", "អត្ថន័យដូចគ្នា = True។ ផ្ទុយគ្នា = False។ មិនបាននិយាយ = Not Given។"),
    ]},
    {"id": "mcq", "exam": ["ielts", "toefl", "duolingo"], "skill": "reading", "name": "Multiple choice (reading)", "steps": [
        S("Read the question first, not the options, and find what it really asks.", "អានសំណួរមុន (មិនមែនជម្រើស) ហើយរកឲ្យឃើញថាវាសួរអ្វីពិតៗ។"),
        S("Find the part of the passage the question is about.", "រកផ្នែកនៃអត្ថបទដែលសំណួរនិយាយអំពី។"),
        S("Predict the answer in your own words before looking at the options.", "ទាយចម្លើយដោយពាក្យរបស់អ្នក មុនមើលជម្រើស។"),
        S("Eliminate options that are too extreme, not mentioned, or only half true.", "លុបជម្រើសដែលខ្លាំងពេក មិនបាននិយាយ ឬត្រូវតែពាក់កណ្តាល។"),
    ]},
    {"id": "gap", "exam": ["ielts", "duolingo"], "skill": "reading", "name": "Sentence / gap completion", "steps": [
        S("Check the word limit (e.g. NO MORE THAN TWO WORDS).", "ពិនិត្យចំនួនពាក្យកំណត់ (ឧ. មិនលើសពីពីរពាក្យ)។"),
        S("Predict the type of word: noun, verb, number, adjective.", "ទាយប្រភេទពាក្យ៖ នាម កិរិយាស័ព្ទ លេខ ឬគុណនាម។"),
        S("Scan for the paraphrased sentence in the passage.", "ស្វែងរកឃ្លាដែលនិយាយដដែល ដោយប្រើពាក្យផ្សេង ក្នុងអត្ថបទ។"),
        S("Copy the exact word(s) from the text and check grammar and spelling.", "ចម្លងពាក្យពិតប្រាកដពីអត្ថបទ ហើយពិនិត្យវេយ្យាករណ៍ និងអក្ខរាវិរុទ្ធ។"),
    ]},
    {"id": "notes", "exam": ["ielts", "duolingo"], "skill": "listening", "name": "Note / form completion (listening)", "steps": [
        S("Before listening, read the notes and predict each answer type (name, number, date).", "មុនស្តាប់ អានកំណត់ត្រា ហើយទាយប្រភេទចម្លើយ (ឈ្មោះ លេខ កាលបរិច្ឆេទ)។"),
        S("Listen for the words just before the gap — they signal the answer is coming.", "ស្តាប់ពាក្យមុនចន្លោះ ព្រោះវាប្រាប់ថាចម្លើយជិតមកដល់។"),
        S("Watch for corrections: the speaker often changes the first answer ('no, actually…').", "ប្រយ័ត្នការកែប្រែ៖ អ្នកនិយាយច្រើនតែប្តូរចម្លើយទីមួយ ('no, actually…')។"),
        S("Check spelling, plurals and the word limit.", "ពិនិត្យអក្ខរាវិរុទ្ធ ពហុវចនៈ និងចំនួនពាក្យកំណត់។"),
    ]},
    {"id": "lmcq", "exam": ["ielts", "toefl", "duolingo"], "skill": "listening", "name": "Multiple choice (listening)", "steps": [
        S("Read the question and options before the audio and underline differences between options.", "អានសំណួរ និងជម្រើសមុនស្តាប់ ហើយគូសចំណុចខុសគ្នារវាងជម្រើស។"),
        S("Expect distractors: all options are often mentioned, but only one answers the question.", "រំពឹងថាមានជម្រើសបោក៖ ជម្រើសទាំងអស់អាចត្រូវបាននិយាយ ប៉ុន្តែមានតែមួយដែលឆ្លើយសំណួរ។"),
        S("Listen for the speaker's final decision or opinion, not the first idea.", "ស្តាប់ការសម្រេចចិត្ត ឬមតិចុងក្រោយ មិនមែនគំនិតដំបូងទេ។"),
        S("Choose, then move on immediately to the next question.", "ជ្រើសរើស ហើយបន្តទៅសំណួរបន្ទាប់ភ្លាម។"),
    ]},
    {"id": "essay", "exam": ["ielts"], "skill": "writing", "name": "IELTS Task 2 essay", "steps": [
        S("Identify the question type (opinion, discuss both views, problem–solution) and every part of the task.", "កំណត់ប្រភេទសំណួរ (មតិ ពិភាក្សាទស្សនៈទាំងពីរ បញ្ហា–ដំណោះស្រាយ) និងគ្រប់ផ្នែកនៃកិច្ចការ។"),
        S("Write a clear thesis statement that answers the question directly.", "សរសេរឃ្លាគោលគំនិត (thesis) ច្បាស់លាស់ ដែលឆ្លើយសំណួរដោយផ្ទាល់។"),
        S("Plan two body paragraphs: one main idea each + explanation + example.", "រៀបចំកថាខណ្ឌពីរ៖ គំនិតមួយ + ការពន្យល់ + ឧទាហរណ៍ សម្រាប់នីមួយៗ។"),
        S("Link ideas with clear connectors and finish with a conclusion that repeats your view.", "ភ្ជាប់គំនិតដោយពាក្យភ្ជាប់ច្បាស់ៗ ហើយបញ្ចប់ដោយសេចក្តីសន្និដ្ឋានដែលបញ្ជាក់មតិរបស់អ្នកម្តងទៀត។"),
    ]},
    {"id": "discussion", "exam": ["toefl", "duolingo"], "skill": "writing", "name": "Academic discussion / writing sample", "steps": [
        S("Read the question and find exactly what you must give: an opinion, a reason, an example.", "អានសំណួរ ហើយរកថាអ្នកត្រូវផ្តល់អ្វី៖ មតិ មូលហេតុ ឧទាហរណ៍។"),
        S("State your position in the first sentence.", "បញ្ជាក់ជំហររបស់អ្នកក្នុងឃ្លាទីមួយ។"),
        S("Add a NEW reason (not the same as other students) with a specific example.", "បន្ថែមមូលហេតុថ្មី (មិនដូចសិស្សផ្សេង) ជាមួយឧទាហរណ៍ជាក់លាក់។"),
        S("Close with one sentence that links back to the question.", "បញ្ចប់ដោយឃ្លាមួយដែលភ្ជាប់ទៅសំណួរវិញ។"),
    ]},
    {"id": "longturn", "exam": ["ielts", "toefl", "duolingo"], "skill": "speaking", "name": "Long answer (Part 2 / interview)", "steps": [
        S("Use preparation time to write 3-4 keywords, not full sentences.", "ប្រើពេលត្រៀម សរសេរពាក្យគន្លឹះ ៣–៤ មិនមែនឃ្លាពេញទេ។"),
        S("Start with a direct answer, then give a reason.", "ចាប់ផ្តើមដោយចម្លើយផ្ទាល់ រួចផ្តល់មូលហេតុ។"),
        S("Extend with a personal example or story (when, where, what happened).", "ពង្រីកដោយឧទាហរណ៍ ឬរឿងផ្ទាល់ខ្លួន (ពេលណា កន្លែងណា មានអ្វីកើតឡើង)។"),
        S("Finish with how you feel or what you learned; keep talking until the time is up.", "បញ្ចប់ដោយអារម្មណ៍ ឬអ្វីដែលអ្នកបានរៀន ហើយបន្តនិយាយរហូតដល់អស់ពេល។"),
    ]},
]
TYPE_MAP = {t["id"]: t for t in TYPES}
