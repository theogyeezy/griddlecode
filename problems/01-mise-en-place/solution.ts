export function maxBatches(
  recipe: Record<string, number>,
  pantry: Record<string, number>,
): number {
  let batches = Infinity
  for (const [ingredient, grams] of Object.entries(recipe)) {
    const onHand = pantry[ingredient] ?? 0
    batches = Math.min(batches, Math.floor(onHand / grams))
  }
  return Number.isFinite(batches) ? batches : 0
}
