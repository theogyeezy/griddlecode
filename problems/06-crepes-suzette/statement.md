Crêpes Suzette is tableside theater. The beurre Suzette: 170 g butter, 85 g
sugar cooked to a pale caramel, the juice and zest of three oranges, 60 ml
Grand Marnier, mounted into a glossy emulsion in the copper pan. Then the
gueridon cart rolls into the dining room and you flambé at the table,
because the guests did not dress up to watch nothing.

Physics is the enemy. A mounted beurre Suzette is an emulsion on borrowed
time: hold it too long over the burner and it breaks into a sad orange
slick. Tonight the cart visits the tables strictly in order, `tables[i]`
being the minutes of tableside service table `i` demands (crepe folding,
flaming, applause). You have `pans` copper pans of finished sauce. Each pan
must serve a consecutive run of tables and survive that entire run.

Return the minimum hold time your sauce must endure: the smallest possible
value of the largest per-pan total, over all ways to split the table
sequence into at most `pans` consecutive runs. If the number you return is
more than 8 minutes, mount the sauce with more cold butter and pray.

**Example 1:**

```text
Input: tables = [7, 2, 5, 10, 8], pans = 2
Output: 18
Explanation: Split [7,2,5] and [10,8]. The worst pan holds 18 minutes.
Every other split is crueler to the sauce.
```

**Example 2:**

```text
Input: tables = [3, 1, 2, 2, 1, 2], pans = 3
Output: 4
Explanation: [3,1], [2,2], [1,2] keeps every pan at 4 minutes. Under the
8-minute break point, service is saved.
```

**Constraints:**

- `1 <= tables.length <= 2000`
- `1 <= tables[i] <= 60`
- `1 <= pans <= tables.length`

<details>
<summary>Hint</summary>
Binary search the answer. For a candidate hold time, greedily pack tables
into a pan until the next table would exceed it; count pans used.
</details>

**Follow-up:** The maitre d' can reorder at most two adjacent tables. Does
that ever help, and can you prove when?
