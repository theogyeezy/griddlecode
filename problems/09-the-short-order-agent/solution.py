def short_order_agent(tickets: list[list[str]], tools: list[dict]) -> list[list[int]]:
    free_at = [0] * len(tools)
    trace: list[list[int]] = []
    for t, steps in enumerate(tickets):
        prev_finish = 0
        for s, step in enumerate(steps):
            chosen = -1
            for j, tool in enumerate(tools):
                if step not in tool["can"]:
                    continue
                if (
                    chosen == -1
                    or free_at[j] < free_at[chosen]
                    or (free_at[j] == free_at[chosen] and tool["minutes"] < tools[chosen]["minutes"])
                ):
                    chosen = j
            start = max(free_at[chosen], prev_finish)
            finish = start + tools[chosen]["minutes"]
            free_at[chosen] = finish
            prev_finish = finish
            trace.append([t, s, chosen, start])
    return trace
