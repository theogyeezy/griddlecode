def burner_curve(samples: list[list[float]], learning_rate: float, iterations: int) -> list[float]:
    n = len(samples)
    w = 0.0
    b = 0.0
    for _ in range(iterations):
        dw = 0.0
        db = 0.0
        for x, y in samples:
            err = w * x + b - y
            dw += err * x
            db += err
        dw *= 2 / n
        db *= 2 / n
        w -= learning_rate * dw
        b -= learning_rate * db
    return [w, b]
