Saturday, 6:40 a.m. The griddle is coming up to temperature and you are mixing
classic buttermilk pancakes, the diner standard done properly: browned butter
instead of melted, buttermilk with live cultures, and both leaveners so the
acid has something to fight.

One batch (serves four) requires, in grams:

| Ingredient | Grams per batch |
| --- | --- |
| AP flour | 240 |
| Cultured buttermilk | 480 |
| Egg (2 large) | 100 |
| Browned butter | 28 |
| Baking powder | 12 |
| Baking soda | 3 |
| Fine sea salt | 6 |
| Sugar | 25 |

You are given `recipe`, a map from ingredient name to grams required per
batch, and `pantry`, a map from ingredient name to grams you have on hand.
Return the maximum number of whole batches you can mix.

If any recipe ingredient is missing from the pantry, or you have less than
one batch's worth of it, the answer for that shortage wins. Partial batches
do not exist in a serious kitchen.

**Example 1:**

```text
Input: recipe = {"ap_flour": 240, "buttermilk": 480, "egg": 100, "brown_butter": 28, "baking_powder": 12, "baking_soda": 3, "salt": 6, "sugar": 25}
       pantry = {"ap_flour": 1000, "buttermilk": 1500, "egg": 450, "brown_butter": 90, "baking_powder": 40, "baking_soda": 11, "salt": 30, "sugar": 100}
Output: 3
Explanation: Buttermilk allows floor(1500 / 480) = 3 batches; nothing else is scarcer.
```

**Example 2:**

```text
Input: recipe = {"ap_flour": 240, "buttermilk": 480, "baking_soda": 3}
       pantry = {"ap_flour": 960, "buttermilk": 960}
Output: 0
Explanation: No baking soda, no lift, no pancakes.
```

**Constraints:**

- `1 <= recipe entries <= 20`
- `1 <= grams per batch <= 10^6`
- `0 <= grams on hand <= 10^9`
- Ingredient names are lowercase snake_case strings.
- The pantry may contain ingredients the recipe does not use.

<details>
<summary>Hint</summary>
The answer is a minimum over one number per recipe ingredient.
</details>

**Follow-up:** Could you support fractional-gram scales (say, saffron for a
tasting-menu pancake) without floating-point bugs?
