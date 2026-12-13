// Matches demo recipes against one store's marketplace listings. Kilograms only:
// no prices, allocations or money are computed here (those come from the API).
const down1 = (x) => Math.floor(x * 10 + 1e-9) / 10
const up1 = (x) => Math.ceil(x * 10 - 1e-9) / 10

// byItem: { item_id: listing } for the chosen store.
export function matchRecipe(recipe, byItem) {
  const ingredients = recipe.uses.map((u) => {
    const l = byItem[u.item_id] ?? null
    return {
      ...u, listing: l,
      servingsGuaranteed: l ? Math.floor(l.guaranteed_left_kg / u.kg + 1e-9) : 0,
      servingsExpected: l ? Math.floor(l.expected_surplus_kg / u.kg + 1e-9) : 0,
    }
  })
  const missing = ingredients.filter((i) => !i.listing)
  return {
    recipe, ingredients, missing,
    available: missing.length === 0,
    servingsGuaranteed: missing.length ? 0 : Math.min(...ingredients.map((i) => i.servingsGuaranteed)),
    servingsExpected: missing.length ? 0 : Math.min(...ingredients.map((i) => i.servingsExpected)),
  }
}

// Kilograms to reserve for n servings: guaranteed first, the rest as extra (up to the expected surplus).
export function planReservation(match, n) {
  return match.ingredients.filter((i) => i.listing).map((i) => {
    const need = up1(n * i.kg)
    const g = Math.min(need, down1(i.listing.guaranteed_left_kg))
    const e = Math.max(0, Math.min(up1(need - g), down1(i.listing.expected_surplus_kg - g)))
    return { ...i, need, guaranteed_kg: down1(g), extra_kg: down1(e), short: down1(g + e) + 1e-9 < need }
  })
}
