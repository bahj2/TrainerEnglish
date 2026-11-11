FORMATS = {
    "ielts": {
        "reading": "IELTS Academic Reading: one academic passage of 380-450 words with paragraphs labelled A, B, C... "
                   "Write 8 questions: 3 True/False/Not Given (type tfng), 3 multiple choice (type mcq, 4 options), "
                   "2 sentence completion with NO MORE THAN TWO WORDS from the passage (type gap).",
        "listening": "IELTS Listening Section 2 or 3: a monologue or a conversation of 230-300 words (speakers a and b). "
                     "Write 6 questions: 3 note/form completion with ONE WORD AND/OR A NUMBER (type gap) and 3 multiple choice (type mcq).",
        "writing": "IELTS Academic Writing Task 2: an opinion/discussion essay question. 40 minutes, at least 250 words.",
        "speaking": "IELTS Speaking: 2 Part 1 questions, 1 Part 2 cue card (with 'You should say' bullet points), 2 Part 3 questions.",
    },
    "toefl": {
        "reading": "TOEFL iBT 'Read an Academic Passage': one academic passage of 300-380 words. "
                   "Write 7 multiple-choice questions (type mcq, 4 options): main idea, detail, vocabulary in context, inference, rhetorical purpose, negative factual, and one more detail.",
        "listening": "TOEFL iBT 'Listen to an Academic Talk' or campus conversation of 230-300 words (speakers a and b; for a talk use only speaker a). "
                     "Write 6 multiple-choice questions (type mcq, 4 options): gist, detail, function, attitude, inference, detail.",
        "writing": "TOEFL iBT 'Write for an Academic Discussion': a professor's question plus two short student posts with different views; "
                   "the candidate writes a contribution of at least 100 words in 10 minutes.",
        "speaking": "TOEFL iBT Speaking 'Take an Interview': 4 interview questions on a campus or social topic, each answered in 45 seconds.",
    },
    "duolingo": {
        "reading": "Duolingo English Test 'Interactive Reading': one passage of 220-300 words. Write 6 questions: "
                   "2 'select the best word' for a gap (type mcq, 4 options), 2 'select the main idea / best title' (type mcq), "
                   "2 'complete the sentence with a word from the passage' (type gap, one word).",
        "listening": "Duolingo English Test 'Interactive Listening': an everyday or campus conversation of 180-250 words (speakers a and b). "
                     "Write 6 questions: 4 multiple choice (type mcq, 4 options) and 2 short completion (type gap, one word).",
        "writing": "Duolingo English Test 'Writing Sample': one prompt; the candidate writes for 5 minutes, at least 50 words (aim for 120+).",
        "speaking": "Duolingo English Test 'Listen, Then Speak' and 'Speaking Sample': 3 prompts, 30-90 seconds each.",
    },
}

WRITING_CRITERIA = {
    "ielts": ["Task Response", "Coherence & Cohesion", "Lexical Resource", "Grammatical Range & Accuracy"],
    "toefl": ["Relevance & Contribution", "Development & Elaboration", "Language Use"],
    "duolingo": ["Content", "Coherence", "Vocabulary", "Grammar"],
}
