The new carbon-steel griddle arrived with a burner dial that reads 0.0 to
1.0 and a manual that lies. Real kitchens calibrate: you clamp a
thermocouple to the steel, log the surface temperature at a handful of dial
settings, and fit the line yourself. Breakfast does not forgive a griddle
that says 0.6 and means 235 C.

Fit `temp = w * dial + b` to your log by batch gradient descent, exactly as
specified. Given `samples[i] = [dial, tempC]`, a `learningRate`, and an
iteration count, start from `w = 0, b = 0` and repeat exactly `iterations`
times, with `n = samples.length`, accumulating in sample order:

```text
err_i = (w * dial_i + b) - temp_i
dw = (2 / n) * sum(err_i * dial_i)
db = (2 / n) * sum(err_i)
w = w - learningRate * dw
b = b - learningRate * db
```

Both gradients use the w and b from before the update. Return `[w, b]`
after the final iteration. Answers are accepted within an absolute
tolerance of 1e-6 per component.

**Example 1:**

```text
Input: samples = [[0, 150], [1, 250]], learningRate = 0.1, iterations = 1
Output: [25.0, 40.0]
Explanation: errors are -150 and -250, so dw = (2/2) * (-150*0 + -250*1)
= -250 and db = (2/2) * (-400) = -400. One step: w = 25, b = 40.
```

**Example 2:**

```text
Input: samples = [[0, 150], [1, 250]], learningRate = 0.1, iterations = 2
Output: [43.5, 69.5]
Explanation: after the first step (w=25, b=40), errors are -110 and -185;
dw = -185, db = -295; w = 25 + 18.5 = 43.5, b = 40 + 29.5 = 69.5.
```

**Constraints:**

- `1 <= samples.length <= 100`
- `0 <= dial <= 1` (the dial is normalized; that is why your learning rates behave)
- `0 <= tempC <= 400`
- `learningRate` is one of 0.01, 0.05, 0.1
- `1 <= iterations <= 1000`

<details>
<summary>Hint</summary>
Two nested loops and four running numbers. Keep the update order exactly as
written; both gradients are computed before either parameter moves.
</details>

**Follow-up:** The manual claims the response is linear. Griddles near max
output are not. What would you fit instead, and could this judge still
check it?
