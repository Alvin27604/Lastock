import { useState } from 'react'
import { Photo } from '../ui.jsx'
import { usePrefs } from '../../lib/prefs.jsx'

// Dish ids with a photo in public/img/dishes/<id>.jpg. Others show a mosaic of their ingredients.
const DISH_PHOTOS = new Set([])

export default function DishPhoto({ recipe, className = '' }) {
  const { lang, itemName } = usePrefs()
  const [failed, setFailed] = useState(false)
  if (DISH_PHOTOS.has(recipe.id) && !failed) {
    return (
      <div className={`relative overflow-hidden bg-track ${className}`}>
        <img src={`/img/dishes/${recipe.id}.jpg`} alt={recipe.name[lang]} loading="lazy" onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.04]" />
      </div>
    )
  }
  // Mosaic: the dish's surplus ingredients, so every card still has real food photography.
  const parts = recipe.uses.slice(0, 4)
  const layout = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-2 grid-rows-2', 4: 'grid-cols-2 grid-rows-2' }[parts.length]
  return (
    <div className={`relative grid gap-px overflow-hidden bg-line ${layout} ${className}`} role="img" aria-label={recipe.name[lang]}>
      {parts.map((u, i) => (
        <Photo key={u.item_id} itemId={u.item_id} name={itemName(u.item_id, u.item_id)}
          className={`h-full w-full ${parts.length === 3 && i === 0 ? 'row-span-2' : ''}`} />
      ))}
    </div>
  )
}
