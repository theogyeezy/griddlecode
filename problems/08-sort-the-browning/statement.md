The pastry chef bought a colorimeter. Now every pancake that comes off the
griddle gets its bottom scanned and logged as an L* lightness value, 0
(carbon) to 100 (raw batter), because "golden brown" was apparently too
much ambiguity for this kitchen. Front of house wants the morning's run
binned into blonde, golden, and dark stacks, and you want to go home.

Run 1D k-means, exactly as specified. Given integer `lightness[]` readings,
initial `centroids[]`, and `iterations`, repeat exactly `iterations` times:

1. **Assign:** each reading goes to the nearest centroid by absolute
   distance. Ties go to the lower centroid index.
2. **Update:** each centroid becomes the arithmetic mean of its assigned
   readings. A centroid with no assigned readings keeps its current value.

Iteration k assigns using the centroids produced by iteration k-1. Return
the assignments array from the final iteration's assignment step (the last
update's centroids are computed but never used for another assignment).

**Example 1:**

```text
Input: lightness = [80, 78, 55, 30, 82, 52], centroids = [80, 50, 30], iterations = 1
Output: [0, 0, 1, 2, 0, 1]
Explanation: 80, 78, 82 sit nearest 80; 55 and 52 nearest 50; 30 exactly on 30.
```

**Example 2:**

```text
Input: lightness = [65], centroids = [60, 70], iterations = 1
Output: [0]
Explanation: 65 is 5 from both centroids. Ties go to the lower index.
```

**Constraints:**

- `1 <= lightness.length <= 500`, `0 <= lightness[i] <= 100` (integers)
- `2 <= centroids.length <= 5` (floats)
- `1 <= iterations <= 50`

<details>
<summary>Hint</summary>
Two arrays per iteration: sums and counts per centroid. Watch the empty
cluster rule and the tie rule; both are tested.
</details>

**Follow-up:** Your sous-chef suggests k-means++ initialization. Why would
that break this judge, and what would you have to fix in the problem to
allow it?
