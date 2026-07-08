The runner tripped. The tower of pancakes for table six survived, but it
landed shuffled, and at this restaurant a stack is plated strictly smallest
on top to largest on bottom, edges aligned, like tree rings.

You hold one offset spatula. The only legal move is to slide it under the
top `j` pancakes and flip that entire block over in place. That is a prefix
reversal, the same move Bill Gates and Christos Papadimitriou once proved
bounds for in a real published paper, because computer science has always
been at least ten percent breakfast.

`diameters[i]` is the diameter of the pancake at depth `i` from the top.
All diameters are distinct. Return any sequence of flip sizes that leaves
the stack sorted smallest to largest from the top, using at most
`2 * diameters.length` flips. A flip of size `j` reverses the first `j`
entries.

This problem is scored by a judge that replays your flips. Any valid
sequence within the budget is Accepted; you do not need to match the sample
output.

**Example 1:**

```text
Input: diameters = [3, 1, 2]
Output: [3, 2]
Explanation: Flip 3: [3,1,2] becomes [2,1,3]. Flip 2: [2,1,3] becomes
[1,2,3]. Sorted, two flips, budget was six. Other answers are Accepted too.
```

**Example 2:**

```text
Input: diameters = [1, 2, 3, 4]
Output: []
Explanation: The runner tripped considerately. Touch nothing.
```

**Constraints:**

- `1 <= diameters.length <= 500`
- `1 <= diameters[i] <= 10^4`, all distinct
- Your sequence length must be at most `2 * diameters.length`; each flip size `j` must satisfy `1 <= j <= diameters.length`.

<details>
<summary>Hint</summary>
Settle the largest unsorted pancake each round: one flip brings it to the
top, a second flip sends it to the bottom of the unsorted region. Two flips
per pancake stays inside the budget.
</details>

**Follow-up:** The minimum number of flips for a worst-case stack (the
"pancake number") is still an open research problem. Sleep well.
