import heapq


def service_times(orders: list[list[int]], rings: int) -> list[int]:
    free = [0] * rings
    heapq.heapify(free)
    served = []
    for ticket in orders:
        done = 0
        for minutes in ticket:
            start = heapq.heappop(free)
            off = start + minutes
            heapq.heappush(free, off)
            done = max(done, off)
        served.append(done)
    return served
