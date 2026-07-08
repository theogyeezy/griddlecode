Pain perdu, "lost bread," is how a French kitchen rescues day-old brioche.
You whisk a custard of 4 egg yolks, 240 ml heavy cream, 60 ml whole milk,
one split vanilla bean, and a splash of Grand Marnier: 420 ml when strained.
Stale bread is the point; the drier the crumb, the more custard it drinks
and the closer the center gets to a set creme brulee.

Each brioche slice `slices[i] = [thickness, staleness, richness]` has a
thickness in millimeters, a staleness score, and a richness score (how good
that slice will taste once griddled in clarified butter). Soaking slice `i`
consumes exactly `ceil(thickness * staleness / 3)` ml of custard. You cannot
partially soak a slice, and custard poured back over used bread is a health
code violation, not a technique.

Given `slices` and `custardMl`, return the maximum total richness you can
plate without running out of custard.

**Example 1:**

```text
Input: slices = [[18,10,9],[22,6,8],[12,4,5],[25,9,10]], custardMl = 420
Output: 32
Explanation: The slices drink 60, 44, 16, and 75 ml. All four together need
195 ml, well within one batch of custard. Soak everything: 9+8+5+10 = 32.
```

**Example 2:**

```text
Input: slices = [[18,10,9],[22,6,8],[12,4,5],[25,9,10]], custardMl = 90
Output: 14
Explanation: With 90 ml left, the best pairing is slice 0 (60 ml, richness 9)
plus slice 2 (16 ml, richness 5). The showpiece 25 mm slice needs 75 ml and
would leave room for nothing but regret.
```

**Constraints:**

- `1 <= slices.length <= 100`
- `1 <= thickness <= 40`, `1 <= staleness <= 10`, `1 <= richness <= 100`
- `0 <= custardMl <= 2000`

<details>
<summary>Hint</summary>
This is 0/1 knapsack: custard is capacity, absorption is weight, richness is
value. One array of size custardMl + 1, iterated from the top.
</details>

**Follow-up:** Return which slices to soak, not just the score.
