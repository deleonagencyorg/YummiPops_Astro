const MAPS_CALLBACK = '__initGoogleMapsOffices';
let mapsLoader = null;

// Paleta principal de Yummi Pops (clara y luminosa, acorde a la página):
// - Crema base: #FAF0D5 (primaryCream)
// - Autopistas: #FD6600 (primary naranja)
// - Arterias: #FBCC38 (amarillo de los botones)
// - Calles locales: #FFFFFF
// - Agua: #2575FC (azul secondary #0167F7)
// - Pin: #E92104 (red)
const YUMMIPOPS_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#FAF0D5' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#1F2937' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FAF0D5' }, { weight: 3 }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#FD6600' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#F3E5C2' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#F7ECD0' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#D6EAC7' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#FD6600' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#C24E00' }] },
  { featureType: 'road.arterial', elementType: 'geometry.fill', stylers: [{ color: '#FBCC38' }] },
  { featureType: 'road.arterial', elementType: 'geometry.stroke', stylers: [{ color: '#E0AE1B' }] },
  { featureType: 'road.local', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.local', elementType: 'geometry.stroke', stylers: [{ color: '#E6D6AE' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#374151' }] },
  { featureType: 'road', elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }, { weight: 2.5 }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#EFE0BA' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#2575FC' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#1D4ED8' }, { weight: 2 }] },
];

export function coordsFromEmbed(url) {
  if (!url) return null;
  const lngMatch = url.match(/!2d(-?\d+(?:\.\d+)?)/);
  const latMatch = url.match(/!3d(-?\d+(?:\.\d+)?)/);
  if (!lngMatch || !latMatch) return null;
  return { lat: Number(latMatch[1]), lng: Number(lngMatch[1]) };
}

function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  if (mapsLoader) return mapsLoader;

  mapsLoader = new Promise((resolve, reject) => {
    window[MAPS_CALLBACK] = () => {
      delete window[MAPS_CALLBACK];
      resolve();
    };
    const script = document.createElement('script');
    script.async = true;
    script.dataset.googleMapsOffices = 'true';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&callback=${MAPS_CALLBACK}`;
    script.onerror = () => {
      delete window[MAPS_CALLBACK];
      mapsLoader = null;
      reject(new Error('Google Maps no cargó'));
    };
    document.head.appendChild(script);
  });

  return mapsLoader;
}

function buildPinIcon(maps, pin) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="38" height="50" viewBox="0 0 38 50">
      <path d="M19 2C9.61 2 2 9.61 2 19c0 12.1 17 29 17 29s17-16.9 17-29C36 9.61 28.39 2 19 2z"
            fill="${pin.background}" stroke="${pin.border}" stroke-width="2.5"/>
      <circle cx="19" cy="18.5" r="6.5" fill="${pin.glyph}"/>
    </svg>
  `.trim();

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(36, 48),
    anchor: new maps.Point(18, 48),
  };
}

export async function createOfficeMap(element, { apiKey, mapId, locations, pin, activeCode }) {
  await loadGoogleMaps(apiKey);
  const maps = window.google.maps;
  const { Map } = await maps.importLibrary('maps');

  const entries = Object.entries(locations || {});
  const initial = locations?.[activeCode] || entries[0]?.[1] || null;
  const center = coordsFromEmbed(initial?.mapEmbed) || { lat: 14.094653, lng: -87.201019 };

  const map = new Map(element, {
    center,
    zoom: 15,
    gestureHandling: 'cooperative',
    clickableIcons: false,
    ...(mapId ? { mapId } : { styles: YUMMIPOPS_MAP_STYLES }),
  });

  if (mapId) {
    const { AdvancedMarkerElement, PinElement } = await maps.importLibrary('marker');
    const markerPin = new PinElement({
      background: pin.background,
      borderColor: pin.border,
      glyphColor: pin.glyph,
      scale: 1.15,
    });

    const marker = new AdvancedMarkerElement({
      map,
      position: center,
      title: initial?.name || '',
      content: markerPin.element,
    });

    return {
      show(code) {
        const location = locations?.[code];
        const position = coordsFromEmbed(location?.mapEmbed);
        if (!position) return;
        map.panTo(position);
        map.setZoom(15);
        marker.position = position;
        marker.title = location?.name || '';
      },
    };
  }

  const marker = new maps.Marker({
    map,
    position: center,
    title: initial?.name || '',
    icon: buildPinIcon(maps, pin),
  });

  return {
    show(code) {
      const location = locations?.[code];
      const position = coordsFromEmbed(location?.mapEmbed);
      if (!position) return;
      map.panTo(position);
      map.setZoom(15);
      marker.setPosition(position);
      marker.setTitle(location?.name || '');
    },
  };
}

export function mountOfficeMap(root) {
  const element = root.querySelector('[data-office-map]');
  if (!(element instanceof HTMLElement) || element.dataset.mapReady === 'true' || element.dataset.mapReady === 'pending') {
    return;
  }

  const apiKey = root.dataset.mapsKey || '';
  const mapId = root.dataset.mapsId || '';
  if (!apiKey) return;

  let locations = {};
  try {
    locations = JSON.parse(root.dataset.contactLocations || '{}');
  } catch (error) {
    console.error('Ubicaciones de contacto inválidas', error);
    return;
  }

  element.dataset.mapReady = 'pending';
  const activeTab = root.querySelector('.country-tab');
  const activeCode = activeTab?.getAttribute('data-country-code') || '';
  const pin = {
    background: root.dataset.pinBackground || '#E92104',
    border: root.dataset.pinBorder || '#FFFFFF',
    glyph: root.dataset.pinGlyph || '#FFFFFF',
  };

  let handle = null;
  let queuedCode = activeCode;

  window.showOfficeOnMap = (code) => {
    queuedCode = code;
    handle?.show(code);
  };

  createOfficeMap(element, { apiKey, mapId, locations, pin, activeCode })
    .then((nextHandle) => {
      handle = nextHandle;
      element.dataset.mapReady = 'true';
      if (queuedCode) nextHandle.show(queuedCode);
    })
    .catch((error) => {
      console.error(error);
      element.dataset.mapReady = 'error';
    });
}
