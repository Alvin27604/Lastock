// Interactive supplier map for the marketplace. One pill marker per store, showing the
// guaranteed kilograms still free there. Display only: every number comes from the listings.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Minus, Plus, Search } from 'lucide-react'
import { usePrefs } from '../../lib/prefs.jsx'
import SupplierPreview from './SupplierPreview.jsx'

const OSAKA = [34.705, 135.505]
// Standard OpenStreetMap tiles (no key). Tinted per theme in index.css (.lt-tiles).
// Fine for a demo; production traffic needs its own tile provider per the OSM tile usage policy.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

function pinIcon(supplier, state) {
  const kgText = `${supplier.guaranteed_kg.toFixed(1)} kg`
  return L.divIcon({
    className: 'lt-pin-wrap',
    html: `<span class="lt-pin lt-pin--${state}">${kgText}</span>`,
    iconSize: [84, 36],
    iconAnchor: [42, 18],
  })
}

const originIcon = L.divIcon({ className: 'lt-pin-wrap', html: '<span class="lt-origin"></span>', iconSize: [22, 22], iconAnchor: [11, 11] })

// Fits the map to the suppliers (and the search circle) whenever fitKey changes,
// and reports moves the user made so "Search this area" can appear.
function MapBehaviour({ points, origin, radiusKm, fitKey, recenterTick, onUserMove, mapRef }) {
  const map = useMap()
  const auto = useRef(false)
  useEffect(() => { mapRef.current = map }, [map, mapRef])

  const fit = () => {
    auto.current = true
    if (origin && radiusKm) {
      map.fitBounds(L.latLng(origin.lat, origin.lng).toBounds(radiusKm * 2000), { padding: [40, 40] })
    } else if (points.length > 1) {
      map.fitBounds(points.map((p) => [p.lat, p.lng]), { padding: [70, 70], maxZoom: 14 })
    } else if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 14)
    } else if (origin) {
      map.setView([origin.lat, origin.lng], 13)
    }
    setTimeout(() => { auto.current = false }, 400)
  }
  // Refit only when the result set changes (fitKey) or Recenter is pressed.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [fitKey, recenterTick])

  useMapEvents({
    dragstart: () => onUserMove(),
    zoomstart: () => { if (!auto.current) onUserMove() },
  })
  return null
}

// Keeps the clicked pin in the upper part of the map, clear of the preview card.
function PanToPreview({ supplier }) {
  const map = useMap()
  useEffect(() => {
    if (!supplier) return
    const h = map.getSize().y
    const pin = map.project([supplier.lat, supplier.lng])
    map.panTo(map.unproject(pin.add([0, Math.round(h * 0.28)])), { animate: true, duration: 0.25 })
  }, [map, supplier])
  return null
}

export default function MarketMap({ suppliers, selectedId, hoveredId, previewId, onSelect, onHover, onClosePreview,
  onViewSurplus, origin, radiusKm, onSearchArea, areaActive, fitKey, raised = false, className = '' }) {
  const { t } = usePrefs()
  const mapRef = useRef(null)
  const [moved, setMoved] = useState(false)
  const [recenterTick, setRecenterTick] = useState(0)
  const [tileError, setTileError] = useState(false)

  const preview = useMemo(() => suppliers.find((s) => s.store_id === previewId), [suppliers, previewId])
  const center = useMemo(() => (suppliers[0] ? [suppliers[0].lat, suppliers[0].lng] : OSAKA), [suppliers])

  const searchArea = () => {
    const b = mapRef.current.getBounds()
    onSearchArea({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() })
    setMoved(false)
  }

  return (
    <div className={`relative isolate overflow-hidden bg-track ${className}`}>
      <MapContainer center={center} zoom={12} zoomControl={false} attributionControl className="h-full w-full"
        scrollWheelZoom minZoom={9} maxZoom={18}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} className="lt-tiles" maxZoom={19}
          eventHandlers={{ tileerror: () => setTileError(true) }} />
        <MapBehaviour points={suppliers} origin={origin} radiusKm={radiusKm} fitKey={fitKey} recenterTick={recenterTick}
          onUserMove={() => setMoved(true)} mapRef={mapRef} />
        <PanToPreview supplier={preview} />

        {origin && (
          <>
            {radiusKm && <Circle center={[origin.lat, origin.lng]} radius={radiusKm * 1000}
              pathOptions={{ color: '#2E9E6B', weight: 1.5, fillColor: '#2E9E6B', fillOpacity: 0.06 }} />}
            <Marker position={[origin.lat, origin.lng]} icon={originIcon} keyboard={false} interactive={false} />
          </>
        )}

        {suppliers.map((s) => {
          const state = s.store_id === selectedId || s.store_id === previewId ? 'selected' : s.store_id === hoveredId ? 'hover' : 'idle'
          return (
            <Marker key={s.store_id} position={[s.lat, s.lng]} icon={pinIcon(s, state)} title={s.name}
              alt={t('map.pinLabel', { store: s.name, kg: s.guaranteed_kg.toFixed(1) })}
              zIndexOffset={state === 'idle' ? 0 : 1000}
              eventHandlers={{
                click: () => onSelect(s.store_id),
                mouseover: () => onHover(s.store_id),
                mouseout: () => onHover(null),
              }} />
          )
        })}
      </MapContainer>

      {/* Floating controls */}
      {moved && (
        <button onClick={searchArea}
          className="absolute left-1/2 top-4 z-[500] inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-card px-4 py-2.5
            text-[14px] font-semibold text-ink shadow-[0_6px_20px_-6px_rgba(18,47,41,.35)] ring-1 ring-line transition-transform duration-150 hover:scale-[1.03]">
          <Search size={15} /> {t('map.searchArea')}
        </button>
      )}
      {areaActive && !moved && (
        <span className="absolute left-1/2 top-4 z-[500] -translate-x-1/2 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-medium text-on-primary shadow">
          {t('map.areaOn')}
        </span>
      )}
      <div className="absolute right-4 top-4 z-[500] flex flex-col overflow-hidden rounded-xl bg-card shadow-[0_6px_20px_-8px_rgba(18,47,41,.35)] ring-1 ring-line">
        <button onClick={() => mapRef.current?.zoomIn()} aria-label={t('map.zoomIn')} className="grid h-10 w-10 place-items-center text-ink hover:bg-ink/5"><Plus size={17} /></button>
        <span className="h-px bg-line" />
        <button onClick={() => mapRef.current?.zoomOut()} aria-label={t('map.zoomOut')} className="grid h-10 w-10 place-items-center text-ink hover:bg-ink/5"><Minus size={17} /></button>
        <span className="h-px bg-line" />
        <button onClick={() => { setMoved(false); setRecenterTick((n) => n + 1) }} aria-label={t('map.recenter')} title={t('map.recenter')}
          className="grid h-10 w-10 place-items-center text-ink hover:bg-ink/5"><Crosshair size={17} /></button>
      </div>

      <p className={`absolute ${raised ? 'bottom-24' : 'bottom-7'} left-3 z-[400] rounded-full bg-card/90 px-2.5 py-1 text-[11px] text-muted ring-1 ring-line backdrop-blur-sm`}>
        {t('map.demoNote')}
      </p>
      {tileError && (
        <p className="absolute inset-x-3 top-16 z-[500] rounded-xl bg-card px-3 py-2 text-[13px] text-muted shadow ring-1 ring-line">
          {t('map.tileError')}
        </p>
      )}
      {suppliers.length === 0 && (
        <div className="absolute inset-0 z-[450] grid place-items-center p-6">
          <p className="max-w-xs rounded-2xl bg-card px-5 py-4 text-center text-[14px] text-muted shadow ring-1 ring-line">{t('map.empty')}</p>
        </div>
      )}

      {preview && (
        <SupplierPreview supplier={preview} origin={origin} onClose={onClosePreview} raised={raised}
          onView={() => onViewSurplus(preview.store_id)} />
      )}
    </div>
  )
}
