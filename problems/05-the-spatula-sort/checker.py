def check(args, got):
    diameters = args[0]
    n = len(diameters)
    if not isinstance(got, list):
        return False, "Return a list of flip sizes."
    if len(got) > 2 * n:
        return False, f"Used {len(got)} flips; the budget is {2 * n}."
    stack = list(diameters)
    for j in got:
        if not isinstance(j, int) or j < 1 or j > n:
            return False, f"Illegal flip size {j}."
        stack[:j] = reversed(stack[:j])
    for i in range(1, n):
        if stack[i - 1] >= stack[i]:
            return False, f"Stack is not sorted after your flips: {stack}."
    return True, ""
