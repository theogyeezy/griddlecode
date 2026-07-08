Japanese soufflé pancakes do not forgive. You whip an aged-egg-white
meringue to stiff peaks, fold it into the yolk base in three additions, and
pipe the batter into buttered ring molds on a griddle barely holding 150 C.
Lid on. Steam does the rest. Take the lid off early and they fall like a
bad alibi.

Your griddle fits `rings` molds at once. The brunch tickets are in
`orders`, where `orders[i]` lists the cook time in minutes of each pancake
on ticket `i`. Times differ because the meringue deflates as the batter
sits: pancakes piped later need longer under the lid.

Service rules, non-negotiable:

- All tickets are on the rail at time 0.
- Pancakes must be started in global FIFO order: every pancake of ticket 0
  in listed order, then ticket 1, and so on.
- A pancake starts the instant a ring frees up and occupies it for exactly
  its listed minutes.
- Ticket `i` goes to the pass when its last pancake comes off.

Return an array where entry `i` is the minute ticket `i` is served.

**Example 1:**

```text
Input: orders = [[6, 6, 7], [6]], rings = 2
Output: [13, 12]
Explanation: Ticket 0's first two pancakes cook 0 to 6 on both rings. Its
third waits, cooks 6 to 13. Ticket 1's pancake takes the other ring at
minute 6 and is done at 12. Table two eats first. Awkward.
```

**Example 2:**

```text
Input: orders = [[3], [4], [5]], rings = 3
Output: [3, 4, 5]
Explanation: Three rings, three pancakes, zero drama.
```

**Constraints:**

- `1 <= orders.length <= 200`
- `1 <= orders[i].length <= 50`
- `1 <= orders[i][j] <= 30`
- `1 <= rings <= 50`

<details>
<summary>Hint</summary>
Keep a min-heap of ring free-up times, seeded with `rings` zeros. Pop for
each pancake in global order, push back start plus cook time.
</details>

**Follow-up:** What changes if a ticket may only start once all its molds
can be piped within the same five-minute window?
