def min_hold_time(tables: list[int], pans: int) -> int:
    def feasible(limit: int) -> bool:
        used = 1
        current = 0
        for t in tables:
            if current + t > limit:
                used += 1
                current = t
                if used > pans:
                    return False
            else:
                current += t
        return True

    lo, hi = max(tables), sum(tables)
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
