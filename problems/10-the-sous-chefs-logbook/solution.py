def audit_trace(tools: list[dict], trace: list[dict]) -> list[int]:
    by_name = {t["name"]: t["args"] for t in tools}
    for i, entry in enumerate(trace):
        prev = trace[i - 1] if i > 0 else None
        if entry["kind"] == "action":
            declared = by_name.get(entry.get("tool"))
            if declared is None:
                return [i, 1]
            if entry.get("args", []) != declared:
                return [i, 2]
            if prev is None or prev["kind"] != "thought":
                return [i, 3]
        elif entry["kind"] == "observation":
            if prev is None or prev["kind"] != "action":
                return [i, 4]
    return [-1, 0]
