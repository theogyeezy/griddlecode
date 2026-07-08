def spatula_sort(diameters: list[int]) -> list[int]:
    stack = list(diameters)
    flips = []

    def flip(j: int) -> None:
        stack[:j] = reversed(stack[:j])
        flips.append(j)

    for m in range(len(stack), 1, -1):
        max_idx = max(range(m), key=lambda i: stack[i])
        if max_idx == m - 1:
            continue
        if max_idx > 0:
            flip(max_idx + 1)
        flip(m)
    return flips
