def longest_flip_window(temps: list[int], lo: int, hi: int) -> int:
    best = 0
    run = 0
    for t in temps:
        run = run + 1 if lo <= t <= hi else 0
        best = max(best, run)
    return best
