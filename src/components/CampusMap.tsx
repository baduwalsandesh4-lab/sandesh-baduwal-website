import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMapsLibrary,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Loader2 } from 'lucide-react';

interface ResolvedPlace {
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  googleMapsURI: string;
}

interface PlaceLookupInnerProps {
  queryText: string;
  fallbackTitle: string;
  fallbackAddress: string;
}

function PlaceLookupInner({ queryText, fallbackTitle, fallbackAddress }: PlaceLookupInnerProps) {
  const placesLib = useMapsLibrary('places');
  const map = useMap();

  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoOpen, setInfoOpen] = useState(true);

  // Guard against React StrictMode duplicate Places API calls
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const lastFetchedKeyRef = useRef<string>('');

  useEffect(() => {
    if (!placesLib || !queryText.trim()) return;
    const requestKey = queryText.trim();
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;

    const runLookup = async () => {
      setStatus('loading');
      setErrorMsg('');
      try {
        const result = await placesLib.Place.searchByText({
          textQuery: requestKey,
          fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI', 'id'],
          maxResultCount: 1,
        });

        const place = result.places?.[0];
        if (!cancelled && place?.location) {
          const lat = typeof place.location.lat === 'function' ? place.location.lat() : Number(place.location.lat);
          const lng = typeof place.location.lng === 'function' ? place.location.lng() : Number(place.location.lng);
          const nextPlace: ResolvedPlace = {
            displayName: place.displayName || fallbackTitle,
            formattedAddress: place.formattedAddress || fallbackAddress,
            location: { lat, lng },
            googleMapsURI:
              place.googleMapsURI ||
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(requestKey)}`,
          };
          setResolved(nextPlace);
          setStatus('ready');
          lastFetchedKeyRef.current = requestKey;
          if (map) {
            map.panTo({ lat, lng });
            map.setZoom(15);
          }
        } else if (!cancelled) {
          setStatus('error');
          setErrorMsg('Location details could not be verified automatically.');
          lastFetchedKeyRef.current = requestKey;
        }
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429') || raw.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setStatus('error');
          setErrorMsg('Unable to load live map marker right now.');
          lastFetchedKeyRef.current = requestKey;
        }
      }
    };

    if (inFlightRef.current && inFlightRef.current.key === requestKey) {
      inFlightRef.current.promise.catch(() => {});
    } else {
      const p = runLookup();
      inFlightRef.current = { key: requestKey, promise: p };
    }

    return () => {
      cancelled = true;
    };
  }, [placesLib, queryText, fallbackTitle, fallbackAddress, map]);

  // Recenter when map instance arrives after lookup completed
  useEffect(() => {
    if (map && resolved?.location) {
      map.panTo(resolved.location);
      map.setZoom(15);
    }
  }, [map, resolved]);

  const mapsLink =
    resolved?.googleMapsURI ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;

  return (
    <div className="space-y-4">
      <div className="relative h-[380px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/80 bg-slate-100 dark:bg-[#0a1428]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={resolved?.location || { lat: 28.69, lng: 80.93 }}
          defaultZoom={resolved ? 15 : 10}
          gestureHandling="cooperative"
          mapTypeControl={false}
          streetViewControl={false}
          className="w-full h-full"
        >
          {resolved && (
            <AdvancedMarker
              position={resolved.location}
              title={resolved.displayName}
              onClick={() => setInfoOpen((prev) => !prev)}
            >
              <Pin background="#2563eb" borderColor="#ffffff" glyphColor="#ffffff" />
            </AdvancedMarker>
          )}
          {resolved && infoOpen && (
            <InfoWindow
              position={resolved.location}
              onCloseClick={() => setInfoOpen(false)}
              headerContent={
                <span className="font-semibold text-sm text-slate-900">
                  {resolved.displayName}
                </span>
              }
            >
              <div className="text-xs text-slate-700 space-y-2 max-w-[230px] pt-1">
                <p className="leading-relaxed">{resolved.formattedAddress}</p>
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 underline"
                >
                  Open in Google Maps
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>

        {status === 'loading' && (
          <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-[#0a1428]/90 text-xs font-medium text-slate-700 dark:text-slate-200 backdrop-blur-md border border-slate-200 dark:border-slate-700">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Locating campus...
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 shrink-0 mt-0.5 text-blue-600 dark:text-sky-400" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {resolved?.displayName || fallbackTitle}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {resolved?.formattedAddress || fallbackAddress}
            </p>
            {status === 'error' && errorMsg && (
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                {errorMsg} You can still open the location directly below.
              </p>
            )}
          </div>
        </div>
        <a
          href={mapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Open in Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

interface CampusMapProps {
  queryText: string;
  schoolName: string;
  locationLabel: string;
}

export function CampusMap({ queryText, schoolName, locationLabel }: CampusMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;

  if (!apiKey) {
    return (
      <div className="glass-panel rounded-2xl p-8 flex flex-col items-start justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-blue-600 dark:text-sky-400">
            <MapPin className="w-5 h-5" />
            <span className="text-sm font-semibold">{schoolName}</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {locationLabel}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-500">
            Configure the Google Maps API key to render the live interactive map view.
          </p>
        </div>
        <a
          href={fallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Open in Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="NP">
      <PlaceLookupInner
        queryText={queryText}
        fallbackTitle={schoolName}
        fallbackAddress={locationLabel}
      />
    </APIProvider>
  );
}
