SCENES = [
    {
        "id": "the-visit",
        "title": "The unexpected visit",
        "setting": "A friend shows up at the door with something you forgot.",
        "accent": "us",
        "lines": [
            {"speaker": "a", "name": "Maya", "text": "What are you doing here?"},
            {"speaker": "b", "name": "Josh", "text": "My mom wanted me to drop this off. She said you left it at our place last weekend."},
            {"speaker": "a", "name": "Maya", "text": "Oh, thanks. I've been looking for that everywhere."},
            {"speaker": "b", "name": "Josh", "text": "Yeah, well, I couldn't have come any earlier. Traffic was a nightmare."},
            {"speaker": "a", "name": "Maya", "text": "Do you want to come in for a bit, or have you got to get going?"},
            {"speaker": "b", "name": "Josh", "text": "I'd love to, but I'm supposed to meet my sister in about twenty minutes."},
            {"speaker": "a", "name": "Maya", "text": "No worries. Tell her I said hi, and let's get together sometime soon."},
        ],
    },
    {
        "id": "the-pitch",
        "title": "After the pitch meeting",
        "setting": "Two investors talk about a startup's proposal.",
        "accent": "us",
        "lines": [
            {"speaker": "a", "name": "Dana", "text": "So, what did you think of their proposal?"},
            {"speaker": "b", "name": "Marcus", "text": "Honestly? It was kind of vague. They kept talking about leverage, but I didn't hear a single concrete number."},
            {"speaker": "a", "name": "Dana", "text": "I know what you mean. The idea's viable, but they haven't got a contingency plan if the market turns."},
            {"speaker": "b", "name": "Marcus", "text": "Exactly. And if we're going to invest, I want to see how it's scalable beyond the first year."},
            {"speaker": "a", "name": "Dana", "text": "Should I ask them to send over a revised version by Friday?"},
            {"speaker": "b", "name": "Marcus", "text": "Yeah, let's do that. But tell them we're not going to wait around forever."},
        ],
    },
    {
        "id": "the-train",
        "title": "Late for the train",
        "setting": "Two flatmates in London rushing out of the door.",
        "accent": "uk",
        "lines": [
            {"speaker": "a", "name": "Ellie", "text": "Hurry up, we're going to miss the train!"},
            {"speaker": "b", "name": "Tom", "text": "I'm coming, I'm coming. I just can't find my phone anywhere."},
            {"speaker": "a", "name": "Ellie", "text": "It's in your hand. You've been holding it the whole time."},
            {"speaker": "b", "name": "Tom", "text": "Oh, for goodness' sake. Right, have we got the tickets?"},
            {"speaker": "a", "name": "Ellie", "text": "I've got them on my phone. Let's just go, or we'll have to wait another hour."},
            {"speaker": "b", "name": "Tom", "text": "Honestly, I don't know what I'd do without you."},
        ],
    },
    {
        "id": "the-debate",
        "title": "Arguing after class",
        "setting": "Two students disagree about a guest lecture.",
        "accent": "uk",
        "lines": [
            {"speaker": "a", "name": "Priya", "text": "I thought his argument was pretty compelling, to be honest."},
            {"speaker": "b", "name": "Sam", "text": "Really? I found it a bit dubious. He never actually substantiated any of his claims."},
            {"speaker": "a", "name": "Priya", "text": "Fair enough, but you've got to admit the basic premise made sense."},
            {"speaker": "b", "name": "Sam", "text": "I'll concede that the premise was plausible. It's the conclusions I couldn't get my head around."},
            {"speaker": "a", "name": "Priya", "text": "So what would it have taken to convince you?"},
            {"speaker": "b", "name": "Sam", "text": "Some empirical evidence, for a start. Not just rhetoric and a couple of nice anecdotes."},
        ],
    },
]

SCENE_MAP = {s["id"]: s for s in SCENES}
