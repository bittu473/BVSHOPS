import { useState } from 'react';
import { Crosshair, ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { SellerLocationData } from './sellerKycStorage';

interface StoreLocationPickerProps {
  value: SellerLocationData;
  onChange: (next: SellerLocationData) => void;
  onToast?: (msg: string) => void;
}

const PRESET_HUBS = [
  { label: 'Jopla, Jharkhand', lat: 24.5349, lng: 84.0064, city: 'Jopla', state: 'Jharkhand', pincode: '822116' },
  { label: 'Ranchi, Jharkhand', lat: 23.3441, lng: 85.3096, city: 'Ranchi', state: 'Jharkhand', pincode: '834001' },
  { label: 'Patna, Bihar', lat: 25.5941, lng: 85.1376, city: 'Patna', state: 'Bihar', pincode: '800001' },
  { label: 'New Delhi', lat: 28.6139, lng: 77.209, city: 'New Delhi', state: 'Delhi', pincode: '110001' },
  { label: 'Mumbai', lat: 19.076, lng: 72.8777, city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
];

export function StoreLocationPicker({ value, onChange, onToast }: StoreLocationPickerProps) {
  const [locating, setLocating] = useState(false);

  // Normalized marker position inside our interactive grid (centered around India 8°..37° N, 68°..97° E)
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
  const pinX = clamp(((value.lng - 68) / 29) * 100, 6, 94);
  const pinY = clamp(((37 - value.lat) / 29) * 100, 8, 92);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = clamp((e.clientX - rect.left) / rect.width, 0.04, 0.96);
    const yPct = clamp((e.clientY - rect.top) / rect.height, 0.04, 0.96);
    const lng = Number((68 + xPct * 29).toFixed(4));
    const lat = Number((37 - yPct * 29).toFixed(4));
    onChange({ ...value, lat, lng });
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      onToast?.('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          ...value,
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocating(false);
        onToast?.('Live GPS coordinates captured!');
      },
      () => {
        setLocating(false);
        onToast?.('Location permission blocked. Tap the map grid or select a city hub.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const mapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${value.lat},${value.lng}`;

  return (
    <div className="space-y-3 rounded-2xl border border-[#F2DCE6] bg-[#FFFBFD] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#2B2B2B]">
            <MapPin className="h-4 w-4 text-[#E91E63]" />
            Store Location Map Picker <span className="text-red-500">*</span>
          </p>
          <p className="text-[11px] text-[#66585E]">
            Pin your exact shop location via GPS or tap on the map below
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={locating}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#E91E63] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs disabled:opacity-60"
          >
            <Crosshair className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Locating...' : 'Use Live GPS'}
          </button>
          <a
            href={mapsExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-[#E7CED9] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#5A4B51] hover:border-[#D41B5B]"
          >
            <ExternalLink className="h-3 w-3" />
            Verify Map
          </a>
        </div>
      </div>

      {/* Interactive Pin Grid */}
      <div
        onClick={handleMapClick}
        role="button"
        tabIndex={0}
        aria-label="Tap to place store location pin"
        className="relative h-48 w-full cursor-crosshair overflow-hidden rounded-2xl border border-[#DFC7F2] bg-gradient-to-br from-[#F3EFFF] via-[#FFF6FA] to-[#EAF5FF] shadow-inner select-none"
      >
        {/* Subtle coordinate grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(124,58,237,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,58,237,0.12) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        {/* Decorative road arteries */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -rotate-6 bg-white/80" />
        <div className="pointer-events-none absolute inset-y-0 left-1/3 w-1 rotate-12 bg-white/80" />

        {/* Hub markers */}
        {PRESET_HUBS.map((hub) => {
          const hx = clamp(((hub.lng - 68) / 29) * 100, 6, 94);
          const hy = clamp(((37 - hub.lat) / 29) * 100, 8, 92);
          return (
            <button
              key={hub.label}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange({
                  ...value,
                  lat: hub.lat,
                  lng: hub.lng,
                  city: hub.city,
                  state: hub.state,
                  pincode: hub.pincode,
                });
              }}
              style={{ left: `${hx}%`, top: `${hy}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#5A4B51] shadow-sm ring-1 ring-[#D4C2EE] hover:bg-[#7C3AED] hover:text-white"
            >
              {hub.city}
            </button>
          );
        })}

        {/* Active store pin */}
        <div
          style={{ left: `${pinX}%`, top: `${pinY}%` }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full transition-all duration-150"
        >
          <div className="flex flex-col items-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E91E63] text-white shadow-lg ring-4 ring-white">
              <Navigation className="h-4 w-4 fill-white" />
            </div>
            <div className="h-2 w-2 -mt-1 rotate-45 bg-[#E91E63]" />
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-white/92 px-2.5 py-1 font-mono text-[10px] font-bold text-[#2B2B2B] shadow-sm">
          LAT {value.lat.toFixed(4)} · LNG {value.lng.toFixed(4)}
        </div>
      </div>

      {/* Quick city pills */}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_HUBS.map((hub) => (
          <button
            key={hub.label}
            type="button"
            onClick={() =>
              onChange({
                ...value,
                lat: hub.lat,
                lng: hub.lng,
                city: hub.city,
                state: hub.state,
                pincode: hub.pincode,
              })
            }
            className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              value.city === hub.city
                ? 'bg-[#7C3AED] text-white'
                : 'bg-white text-[#5A4B51] ring-1 ring-[#E7CED9] hover:border-[#7C3AED]'
            }`}
          >
            {hub.label}
          </button>
        ))}
      </div>

      {/* Mandatory Full Shop Address */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input
          required
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
          placeholder="Full Shop Street Address *"
          className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-xs sm:col-span-2"
        />
        <input
          value={value.landmark}
          onChange={(e) => onChange({ ...value, landmark: e.target.value })}
          placeholder="Landmark (e.g. Near Chowk)"
          className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-xs"
        />
        <input
          required
          value={value.city}
          onChange={(e) => onChange({ ...value, city: e.target.value })}
          placeholder="City / Town *"
          className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-xs"
        />
        <input
          required
          value={value.state}
          onChange={(e) => onChange({ ...value, state: e.target.value })}
          placeholder="State *"
          className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-xs"
        />
        <input
          required
          maxLength={6}
          value={value.pincode}
          onChange={(e) => onChange({ ...value, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
          placeholder="Pincode (6 digits) *"
          className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 font-mono text-xs"
        />
      </div>
    </div>
  );
}
