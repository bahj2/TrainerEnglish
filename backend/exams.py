EXAMS = {
    "ielts": {"name": "IELTS", "targets": [6.0, 6.5, 7.0, 7.5, 8.0], "default": 7.0,
              "speak_scale": "IELTS speaking band 0-9 in 0.5 steps",
              "criteria": ["Fluency & Coherence", "Lexical Resource", "Grammatical Range & Accuracy", "Pronunciation"]},
    "toefl": {"name": "TOEFL iBT", "targets": [80, 90, 100, 110], "default": 100,
              "speak_scale": "TOEFL iBT total-score equivalent 0-120 (whole numbers)",
              "criteria": ["Delivery", "Language Use", "Topic Development"]},
    "duolingo": {"name": "Duolingo English Test", "targets": [105, 115, 125, 135], "default": 125,
                 "speak_scale": "Duolingo English Test score 10-160 in steps of 5",
                 "criteria": ["Fluency", "Vocabulary", "Grammar", "Content"]},
}

LEVEL_ABILITY = [50, 62, 75, 88]
LEVEL_NAMES = ["Foundation", "Upper", "Advanced", "Expert"]
LEVEL_TASKS = [2, 4, 6, 8]

_IELTS = [(97, 9.0), (92, 8.5), (86, 8.0), (79, 7.5), (72, 7.0), (64, 6.5), (55, 6.0), (45, 5.5), (35, 5.0), (25, 4.5), (15, 4.0), (0, 3.5)]


def to_score(exam: str, ability: float):
    if exam == "ielts":
        return next(b for a, b in _IELTS if ability >= a)
    if exam == "toefl":
        return int(round(min(120, 30 + ability * 0.9)))
    return int(min(160, 5 * round((60 + ability) / 5)))


def ability_for(exam: str, target: float) -> int:
    return next((a for a in range(0, 101) if to_score(exam, a) >= target), 100)


def T(i, exam, kind, part, prompt, seconds=45, prep=0):
    return {"id": i, "exam": exam, "kind": kind, "part": part, "prompt": prompt, "seconds": seconds, "prep": prep}


TASKS = [
    T("ielts-p1-home", "ielts", "open", "Part 1", "Let's talk about where you live. What do you like most about your hometown, and is there anything you would change?", 40),
    T("ielts-p1-free", "ielts", "open", "Part 1", "What do you usually do in your free time? Has that changed since you were a child?", 40),
    T("ielts-p2-person", "ielts", "open", "Part 2", "Describe a person who has influenced you. You should say: who this person is, how you know them, what they did, and explain why they influenced you.", 120, 60),
    T("ielts-p2-place", "ielts", "open", "Part 2", "Describe a place you visited that you would like to go back to. You should say: where it is, when you went there, what you did there, and explain why you want to return.", 120, 60),
    T("ielts-p3-tech", "ielts", "open", "Part 3", "Do you think technology has made people more or less sociable? Why?", 60),
    T("ielts-p3-edu", "ielts", "open", "Part 3", "Some people say university education should be free for everyone. To what extent do you agree?", 60),
    T("toefl-rep-1", "toefl", "repeat", "Listen and Repeat", "The library will be closed for renovations until next Monday.", 10),
    T("toefl-rep-2", "toefl", "repeat", "Listen and Repeat", "Please submit your assignment through the online portal before midnight.", 10),
    T("toefl-rep-3", "toefl", "repeat", "Listen and Repeat", "If you have questions about the schedule, talk to your academic advisor.", 10),
    T("toefl-int-1", "toefl", "open", "Take an Interview", "Do you prefer studying alone or in a group? Explain why, using specific examples.", 45),
    T("toefl-int-2", "toefl", "open", "Take an Interview", "Some people think online classes are as effective as in-person classes. What is your opinion?", 45),
    T("det-read-1", "duolingo", "repeat", "Read Aloud", "Although the results were promising, the researchers insisted that more evidence was needed.", 15),
    T("det-read-2", "duolingo", "repeat", "Read Aloud", "Public transport is one of the most effective ways to reduce urban pollution.", 15),
    T("det-lts-1", "duolingo", "open", "Listen, Then Speak", "Talk about a skill you would like to learn and explain why it matters to you.", 60, 20),
    T("det-lts-2", "duolingo", "open", "Listen, Then Speak", "Describe a time when you had to solve a difficult problem. What did you learn?", 60, 20),
    T("det-rts-1", "duolingo", "open", "Read, Then Speak", "Describe a goal you have for the next five years. Explain why it is important to you and how you plan to achieve it.", 90, 20),
]
TASK_MAP = {t["id"]: t for t in TASKS}
