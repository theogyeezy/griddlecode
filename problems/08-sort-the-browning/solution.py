def sort_the_browning(lightness: list[int], centroids: list[float], iterations: int) -> list[int]:
    centers = list(centroids)
    assignments: list[int] = []
    for _ in range(iterations):
        assignments = []
        for v in lightness:
            best = 0
            for c in range(1, len(centers)):
                if abs(v - centers[c]) < abs(v - centers[best]):
                    best = c
            assignments.append(best)
        sums = [0.0] * len(centers)
        counts = [0] * len(centers)
        for i, c in enumerate(assignments):
            sums[c] += lightness[i]
            counts[c] += 1
        for c in range(len(centers)):
            if counts[c] > 0:
                centers[c] = sums[c] / counts[c]
    return assignments
