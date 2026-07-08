The overnight prep agent runs a ReAct loop: it thinks, it acts with a tool,
it reads the observation, and it writes every entry to a logbook. At 5 a.m.
the sous-chef reads that logbook with coffee and suspicion, because last
week the agent "observed" a walk-in inventory it never checked and the
kitchen ran out of buttermilk mid-service.

You are given the tool schemas the agent was allowed to use,
`tools[j] = { name, args }` (args is the ordered list of argument names),
and the logbook `trace[]`, where each entry is one of:

- `{ "kind": "thought", "text": ... }`
- `{ "kind": "action", "tool": ..., "args": [...] }` (argument names, in order)
- `{ "kind": "observation", "text": ... }`

Audit the trace. For each entry, in order, check these rules and report the
first entry that violates one, checking rules in this exact order within an
entry:

1. code 1: an action names a tool that is not in `tools`.
2. code 2: an action's `args` do not exactly match the tool's declared
   argument names, in order.
3. code 3: an action is not immediately preceded by a thought.
4. code 4: an observation is not immediately preceded by an action.

Thoughts are always legal. Return `[index, code]` for the first violation,
or `[-1, 0]` if the logbook is clean.

**Example 1:**

```text
Input: tools = [{ "name": "check_walkin", "args": ["item"] },
                { "name": "fire_griddle", "args": ["zone", "level"] },
                { "name": "taste", "args": ["dish"] }]
       trace = [{ "kind": "thought", "text": "low on buttermilk?" },
                { "kind": "action", "tool": "check_walkin", "args": ["item"] },
                { "kind": "observation", "text": "two quarts left" },
                { "kind": "thought", "text": "preheat before the rush" },
                { "kind": "action", "tool": "fire_griddle", "args": ["zone", "level"] },
                { "kind": "observation", "text": "zone 2 at 195C" }]
Output: [-1, 0]
Explanation: a clean night. It happens.
```

**Example 2:**

```text
Input: tools = (same as example 1)
       trace = [{ "kind": "thought", "text": "fancy" },
                { "kind": "action", "tool": "sear_scallops", "args": ["item"] }]
Output: [1, 1]
Explanation: this is a breakfast kitchen. There is no scallop tool.
```

**Constraints:**

- `1 <= tools.length <= 10`, `1 <= trace.length <= 200`
- Tool names in `tools` are unique.

<details>
<summary>Hint</summary>
One pass with a lookup map from tool name to its argument list. The rule
ORDER matters: an unknown tool at index 0 is code 1, not code 3, even
though both are violated.
</details>

**Follow-up:** Real trace validation also checks that the agent USED each
observation (no acting on data it never received). Sketch the rule and its
error code.
