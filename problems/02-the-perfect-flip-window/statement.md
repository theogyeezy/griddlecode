Even browning on a carbon-steel griddle lives in a narrow band. Below 190 C
the batter sets before it colors and you get pale, gummy pancakes. Above
205 C the milk solids in your browned butter scorch and every pancake after
that tastes bitter. Between the two, sugars caramelize, the crumb steams
open, and the edges lace.

Your probe thermometer logs the griddle surface every 30 seconds. Given the
readings `temps` and the inclusive band `[lo, hi]`, return the length of the
longest contiguous run of readings that stay in band. That run is your
service window: the stretch where every pancake that hit the steel came off
perfect.

**Example 1:**

```text
Input: temps = [188, 193, 196, 204, 205, 207, 201], lo = 190, hi = 205
Output: 4
Explanation: Readings 193, 196, 204, 205 stay in band. The 207 spike (someone
cranked the burner) ends the window.
```

**Example 2:**

```text
Input: temps = [212, 215, 178], lo = 190, hi = 205
Output: 0
Explanation: Scorched, scorched, stalled. No window at all.
```

**Constraints:**

- `1 <= temps.length <= 10^5`
- `0 <= temps[i] <= 400`
- `0 <= lo <= hi <= 400`

<details>
<summary>Hint</summary>
One pass. Track the length of the current in-band run and the best run seen.
</details>

**Follow-up:** Suppose you may ignore at most one out-of-band reading (a
draft from the pass-through window). Now what is the longest run?
