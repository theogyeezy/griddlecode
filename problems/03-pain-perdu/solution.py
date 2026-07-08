def max_richness(slices: list[list[int]], custard_ml: int) -> int:
    dp = [0] * (custard_ml + 1)
    for thickness, staleness, richness in slices:
        absorb = (thickness * staleness + 2) // 3
        for c in range(custard_ml, absorb - 1, -1):
            dp[c] = max(dp[c], dp[c - absorb] + richness)
    return dp[custard_ml]
