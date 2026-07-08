def max_batches(recipe: dict[str, int], pantry: dict[str, int]) -> int:
    batches = None
    for ingredient, grams in recipe.items():
        have = pantry.get(ingredient, 0)
        can_make = have // grams
        batches = can_make if batches is None else min(batches, can_make)
    return batches if batches is not None else 0
