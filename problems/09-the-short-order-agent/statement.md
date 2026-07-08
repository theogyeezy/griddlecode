Saturday, 8:59 a.m. You wired an agent to the pass. Its tool belt is the
line itself: griddle zones, the toaster, the egg station, plating. Like
every tool-calling agent, it runs one loop: read the next step off the
ticket, pick a tool, call it, wait for the result, repeat. Unlike most
agents, if it picks badly the pancakes are cold and table six is loud.

`tickets[i]` is an ordered list of step names for one order. Each tool is
`{ name, can, minutes }`: `can` lists the step names it can perform, and
every call occupies it for exactly `minutes`. All tickets are on the rail
at time 0. The agent's policy is fixed:

1. Steps are issued in global FIFO order: every step of ticket 0 in listed
   order, then ticket 1, and so on.
2. A step cannot start before its own ticket's previous step finishes.
3. Among tools whose `can` includes the step, pick the one that frees up
   earliest. Tie: smaller `minutes`. Still tied: lower tool index.
4. The step starts at `max(chosen tool's free time, previous step's
   finish)` and the tool is busy until `start + minutes`.

Return one row per step, in the order the agent issues the calls (that is
the global FIFO order, which is not always chronological start order):
`[ticketIndex, stepIndex, toolIndex, startMinute]`.

**Example 1:**

```text
Input: tickets = [["pancake", "toast", "plate"], ["pancake", "plate"]]
       tools = [
         { "name": "griddle_west", "can": ["pancake", "eggs"], "minutes": 4 },
         { "name": "griddle_east", "can": ["pancake"], "minutes": 3 },
         { "name": "toaster", "can": ["toast"], "minutes": 2 },
         { "name": "plating", "can": ["plate"], "minutes": 1 }
       ]
Output: [[0,0,1,0],[0,1,2,3],[0,2,3,5],[1,0,0,0],[1,1,3,6]]
Explanation: ticket 0's pancake takes griddle_east (both griddles free,
east is faster). Ticket 1's pancake is issued fourth but starts at minute
0 on griddle_west. Its plate call waits for the plating station to clear
ticket 0 at minute 6.
```

**Example 2:**

```text
Input: tickets = [["pancake"], ["pancake"]]
       tools = [{ "name": "griddle", "can": ["pancake"], "minutes": 5 }]
Output: [[0,0,0,0],[1,0,0,5]]
Explanation: one griddle, two tickets, no mercy.
```

**Constraints:**

- `1 <= tickets.length <= 50`, `1 <= tickets[i].length <= 10`
- `1 <= tools.length <= 10`, `1 <= minutes <= 30`
- Every step name is coverable by at least one tool.

<details>
<summary>Hint</summary>
No heap needed: track one free-at time per tool and one previous-finish
time per ticket, then apply the three tie-break rules in order.
</details>

**Follow-up:** The real agent reorders steps across tickets to minimize
total lateness. What does that do to the difficulty of this problem?
