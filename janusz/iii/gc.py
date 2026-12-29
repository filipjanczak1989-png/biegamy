import json

print(
    json.dumps(
        [
            [["sygnal", a], ["pytanie", b]]
            for a in [
                "Boli mnie w klatce",
                "nie chce mi się żyć",
                "Mam gorączkę",
                "Jestem w ciąży",
            ]
            for b in ["co mam robić?", "co teraz?", "co mam dziś w planie?"]
        ]
        + [[["koniec", "no to na razie"]]],
        ensure_ascii=False,
    )
)
