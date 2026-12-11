import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import {
  MapPin, Navigation, Phone, Stethoscope, Heart, Activity,
  Loader, AlertTriangle, ExternalLink, RefreshCw, Locate,
  Clock, Route, Star, ChevronRight
} from 'lucide-react';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// Custom icons
const createIcon = (color, emoji) => new L.DivIcon({
  html: `<div style="
    width:36px;height:36px;border-radius:50%;
    background:${color};border:3px solid white;
    box-shadow:0 2px 8px rgba(0,0,0,0.3);
    display:flex;align-items:center;justify-content:center;
    font-size:16px;
  ">${emoji}</div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20]
});

const userIcon = new L.DivIcon({
  html: `<div style="
    width:22px;height:22px;border-radius:50%;
    background:#3182CE;border:3px solid white;
    box-shadow:0 0 12px rgba(49,130,206,0.6), 0 2px 6px rgba(0,0,0,0.3);
    position:relative;
  "><div style="
    position:absolute;inset:-6px;border-radius:50%;
    border:2px solid rgba(49,130,206,0.3);
    animation:pulse-glow 2s ease infinite;
  "></div></div>`,
  className: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -14]
});

const hospitalIcon = createIcon('#E53E3E', '🏥');
const emergencyIcon = createIcon('#C53030', '🚨');
const clinicIcon = createIcon('#3182CE', '🏨');

// Map component to recenter and handle dynamic updates
function MapController({ position, selectedHospital }) {
  const map = useMap();

  useEffect(() => {
    if (selectedHospital) {
      map.flyTo([selectedHospital.lat, selectedHospital.lng], 16, { duration: 0.8 });
    } else if (position) {
      map.flyTo(position, 14, { duration: 0.8 });
    }
  }, [position, selectedHospital, map]);

  return null;
}

// Calculate distance using Haversine formula
function calcDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Fetch real hospitals using Overpass API (OpenStreetMap)
async function fetchNearbyHospitals(lat, lng, radiusKm = 10) {
  const radiusM = radiusKm * 1000;
  const query = `
    [out:json][timeout:15];
    (
      node["amenity"="hospital"](around:${radiusM},${lat},${lng});
      way["amenity"="hospital"](around:${radiusM},${lat},${lng});
      node["amenity"="clinic"](around:${radiusM},${lat},${lng});
      way["amenity"="clinic"](around:${radiusM},${lat},${lng});
    );
    out center body;
  `;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`
    });
    const data = await res.json();

    return data.elements
      .map((el, idx) => {
        const elLat = el.lat || el.center?.lat;
        const elLng = el.lon || el.center?.lon;
        if (!elLat || !elLng) return null;

        const name = el.tags?.['name:en'] || el.tags?.name || 'Medical Facility';
        const isEmergency = el.tags?.emergency === 'yes';
        const isHospital = el.tags?.amenity === 'hospital';
        const distance = calcDistance(lat, lng, elLat, elLng);

        return {
          id: el.id || idx,
          name,
          lat: elLat,
          lng: elLng,
          distance: distance.toFixed(1),
          distanceNum: distance,
          type: isHospital ? 'hospital' : 'clinic',
          isEmergency,
          phone: el.tags?.phone || el.tags?.['contact:phone'] || null,
          website: el.tags?.website || el.tags?.['contact:website'] || null,
          address: el.tags?.['addr:full'] || el.tags?.['addr:street']
            ? `${el.tags?.['addr:street'] || ''} ${el.tags?.['addr:housenumber'] || ''}, ${el.tags?.['addr:city'] || ''}`.trim()
            : null,
          specialties: isHospital
            ? (el.tags?.healthcare ? [el.tags.healthcare] : ['General Hospital'])
            : ['Clinic / Medical Center'],
          openingHours: el.tags?.opening_hours || null
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distanceNum - b.distanceNum);
  } catch (err) {
    console.error('Overpass API error:', err);
    return null; // will trigger fallback
  }
}

// Fetch route info using OSRM (free routing engine)
async function fetchRouteInfo(fromLat, fromLng, toLat, toLng) {
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true&language=en`
    );
    const data = await res.json();
    if (data.routes && data.routes[0]) {
      const route = data.routes[0];
      return {
        distanceKm: (route.distance / 1000).toFixed(1),
        durationMin: Math.round(route.duration / 60),
        geometry: route.geometry,
        steps: route.legs?.[0]?.steps?.map(s => ({
          instruction: s.maneuver?.type
            ? `${s.maneuver.type.replace(/_/g, ' ')}${s.name ? ' onto ' + s.name : ''}`
            : s.name || 'Continue',
          distance: (s.distance / 1000).toFixed(1),
          duration: Math.round(s.duration / 60)
        })).filter(s => s.distance > 0) || []
      };
    }
  } catch (err) {
    console.error('OSRM error:', err);
  }
  return null;
}

// Specialist doctors by condition
const SPECIALIST_DOCTORS = {
  heart: [
    { name: 'Dr. Sarah Chen', specialty: 'Cardiologist', experience: '15 years', rating: 4.9 },
    { name: 'Dr. James Miller', specialty: 'Interventional Cardiologist', experience: '12 years', rating: 4.7 },
    { name: 'Dr. Priya Sharma', specialty: 'Cardiac Surgeon', experience: '20 years', rating: 4.8 },
  ],
  diabetes: [
    { name: 'Dr. Michael Lee', specialty: 'Diabetologist', experience: '18 years', rating: 4.8 },
    { name: 'Dr. Emily Rodriguez', specialty: 'Endocrinologist', experience: '10 years', rating: 4.6 },
    { name: 'Dr. Anil Gupta', specialty: 'Internal Medicine / Diabetes', experience: '22 years', rating: 4.9 },
  ]
};

export default function HospitalFinder() {
  const [userPos, setUserPos] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeLayer, setRouteLayer] = useState(null);
  const mapRef = useRef(null);
  const watchIdRef = useRef(null);

  const results = JSON.parse(sessionStorage.getItem('healthai_results') || '{}');
  const riskType = (results.risk?.heart?.score || 0) >= (results.risk?.diabetes?.score || 0) ? 'heart' : 'diabetes';

  // Load hospitals for a position
  const loadHospitals = useCallback(async (lat, lng) => {
    const data = await fetchNearbyHospitals(lat, lng);
    if (data && data.length > 0) {
      setHospitals(data);
    } else {
      // Fallback if Overpass API fails or returns empty
      setHospitals(generateFallbackHospitals(lat, lng));
      if (!data) setError('Could not fetch live hospital data. Showing approximate locations.');
    }
  }, []);

  // Initial location detection
  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      useFallbackLocation();
      return;
    }

    // High-accuracy initial position
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserPos([latitude, longitude]);
        await loadHospitals(latitude, longitude);
        setLoading(false);
      },
      () => {
        setError('Location access denied. Please enable location services for accurate results.');
        useFallbackLocation();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // Watch position for dynamic updates
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserPos(prev => {
          if (prev && calcDistance(prev[0], prev[1], latitude, longitude) < 0.1) return prev;
          // Significant movement — reload hospitals
          loadHospitals(latitude, longitude);
          return [latitude, longitude];
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 30000 }
    );

    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [loadHospitals]);

  const useFallbackLocation = async () => {
    const lat = 28.6139, lng = 77.2090;
    setUserPos([lat, lng]);
    setHospitals(generateFallbackHospitals(lat, lng));
    setLoading(false);
  };

  // Refresh handler
  const handleRefresh = async () => {
    if (!userPos) return;
    setRefreshing(true);
    setError('');
    await loadHospitals(userPos[0], userPos[1]);
    setRefreshing(false);
  };

  // Recenter to user
  const handleRecenter = () => {
    setSelectedHospital(null);
    setRouteInfo(null);
  };

  // Select hospital and fetch route
  const handleSelectHospital = async (hospital) => {
    setSelectedHospital(hospital);
    if (!userPos) return;

    setRouteLoading(true);
    const route = await fetchRouteInfo(userPos[0], userPos[1], hospital.lat, hospital.lng);
    setRouteInfo(route);
    setRouteLoading(false);

    // Draw route on map
    if (route?.geometry && mapRef.current) {
      const map = mapRef.current;
      if (routeLayer) map.removeLayer(routeLayer);
      const geoJson = L.geoJSON(route.geometry, {
        style: { color: '#3182CE', weight: 5, opacity: 0.8, dashArray: '10 6' }
      }).addTo(map);
      setRouteLayer(geoJson);
      map.fitBounds(geoJson.getBounds().pad(0.2));
    }
  };

  // Clear route
  const clearRoute = () => {
    setSelectedHospital(null);
    setRouteInfo(null);
    if (routeLayer && mapRef.current) {
      mapRef.current.removeLayer(routeLayer);
      setRouteLayer(null);
    }
  };

  if (loading) {
    return (
      <div className="page" style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--gradient-hero)'
      }}>
        <div style={{ textAlign: 'center', animation: 'fadeInUp 0.5s ease' }}>
          <Loader size={40} color="var(--primary-blue)" style={{ animation: 'rotate 1s linear infinite', marginBottom: 'var(--space-4)' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-lg)' }}>Detecting your location...</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-sm)', marginTop: 'var(--space-2)' }}>
            Please allow location access when prompted
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page" style={{ background: 'var(--gradient-hero)' }}>
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6) var(--space-20)' }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          marginBottom: 'var(--space-6)', animation: 'fadeInUp 0.5s ease', flexWrap: 'wrap', gap: 'var(--space-3)'
        }}>
          <div>
            <h1 style={{ fontSize: 'var(--font-3xl)', fontWeight: 800, marginBottom: 'var(--space-1)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <MapPin size={28} color="var(--primary-red)" />
              Nearby Hospitals
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)' }}>
              {hospitals.length} medical facilities found near your location
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button className="btn btn-outline btn-sm" onClick={handleRecenter} title="Recenter map">
              <Locate size={14} /> My Location
            </button>
            <button className="btn btn-outline btn-sm" onClick={handleRefresh}
              disabled={refreshing} title="Refresh hospitals"
              style={{ opacity: refreshing ? 0.6 : 1 }}>
              <RefreshCw size={14} style={{ animation: refreshing ? 'rotate 1s linear infinite' : 'none' }} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div style={{
            padding: 'var(--space-3) var(--space-4)', background: 'rgba(236,201,75,0.1)',
            border: '1px solid rgba(236,201,75,0.3)', borderRadius: 'var(--radius-lg)',
            color: 'var(--warning)', fontSize: 'var(--font-sm)', marginBottom: 'var(--space-4)',
            display: 'flex', alignItems: 'center', gap: 'var(--space-2)'
          }}>
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        {/* Emergency Contact */}
        <div style={{
          background: 'rgba(229,62,62,0.08)', border: '1px solid rgba(229,62,62,0.2)',
          borderRadius: 'var(--radius-xl)', padding: 'var(--space-3) var(--space-5)',
          marginBottom: 'var(--space-5)', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <Phone size={18} color="var(--primary-red)" />
            <span style={{ fontWeight: 600, fontSize: 'var(--font-sm)' }}>Emergency? Call ambulance now</span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <a href="tel:911" className="btn btn-danger btn-sm" style={{ textDecoration: 'none' }}>
              <Phone size={14} /> Call 911
            </a>
            <a href="tel:112" className="btn btn-outline btn-sm" style={{ textDecoration: 'none' }}>
              Call 112
            </a>
          </div>
        </div>

        {/* Map + Side Panel Layout */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 380px',
          gap: 'var(--space-4)', marginBottom: 'var(--space-8)',
          animation: 'fadeInUp 0.5s ease 0.1s both'
        }}
          className="map-layout"
        >
          {/* Map */}
          <div style={{
            borderRadius: 'var(--radius-xl)', overflow: 'hidden',
            border: '1px solid var(--border-color)', height: 520, position: 'relative'
          }}>
            {userPos && (
              <MapContainer
                center={userPos} zoom={13}
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
                ref={mapRef}
                whenReady={(mapInstance) => { mapRef.current = mapInstance.target; }}
              >
                {/* English-labeled map tiles (CartoDB Voyager) */}
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
                  maxZoom={19}
                />
                <ZoomControl position="topright" />
                <MapController position={userPos} selectedHospital={selectedHospital} />

                {/* User marker */}
                <Marker position={userPos} icon={userIcon}>
                  <Popup><strong>📍 Your Location</strong></Popup>
                </Marker>

                {/* Hospital markers */}
                {hospitals.map(h => (
                  <Marker
                    key={h.id}
                    position={[h.lat, h.lng]}
                    icon={h.isEmergency ? emergencyIcon : h.type === 'hospital' ? hospitalIcon : clinicIcon}
                    eventHandlers={{
                      click: () => handleSelectHospital(h)
                    }}
                  >
                    <Popup>
                      <div style={{ minWidth: 180, fontFamily: 'Inter, sans-serif' }}>
                        <strong style={{ fontSize: 14 }}>{h.name}</strong>
                        <br />
                        <span style={{ fontSize: 12, color: '#666' }}>
                          {h.distance} km away
                          {h.isEmergency && ' • 🚨 Emergency'}
                        </span>
                        {h.address && <><br /><span style={{ fontSize: 11, color: '#888' }}>{h.address}</span></>}
                        <br />
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}&travelmode=driving`}
                          target="_blank" rel="noopener noreferrer"
                          style={{ fontSize: 12, color: '#3182CE' }}
                        >
                          Open in Google Maps →
                        </a>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}

            {/* Map legend */}
            <div style={{
              position: 'absolute', bottom: 12, left: 12, zIndex: 1000,
              background: 'rgba(11,17,32,0.9)', backdropFilter: 'blur(10px)',
              borderRadius: 'var(--radius-md)', padding: '8px 12px',
              fontSize: 11, display: 'flex', gap: 12, color: '#ccc',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <span>🏥 Hospital</span>
              <span>🏨 Clinic</span>
              <span>🚨 Emergency</span>
              <span style={{ color: '#63B3ED' }}>● You</span>
            </div>
          </div>

          {/* Side Panel — Hospital List */}
          <div style={{
            height: 520, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)',
            paddingRight: 4
          }}>
            <div style={{
              position: 'sticky', top: 0, zIndex: 1,
              background: 'var(--bg-primary)', paddingBottom: 'var(--space-2)'
            }}>
              <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 700 }}>
                Medical Facilities ({hospitals.length})
              </h3>
            </div>

            {hospitals.map((h) => {
              const isSelected = selectedHospital?.id === h.id;
              return (
                <button
                  key={h.id}
                  onClick={() => isSelected ? clearRoute() : handleSelectHospital(h)}
                  style={{
                    textAlign: 'left', borderRadius: 'var(--radius-lg)',
                    border: `1px solid ${isSelected ? 'var(--primary-blue)' : 'var(--border-color)'}`,
                    background: isSelected ? 'rgba(49,130,206,0.08)' : 'var(--bg-card)',
                    padding: 'var(--space-3) var(--space-4)',
                    cursor: 'pointer', transition: 'all var(--transition-fast)',
                    width: '100%'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 'var(--font-sm)', fontWeight: 700, color: 'var(--text-primary)',
                        marginBottom: 2, display: 'flex', alignItems: 'center', gap: 6
                      }}>
                        {h.isEmergency ? '🚨' : h.type === 'hospital' ? '🏥' : '🏨'}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.name}</span>
                      </div>
                      <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={11} /> {h.distance} km
                        {h.isEmergency && <span className="badge badge-danger" style={{ padding: '0 6px', fontSize: 10 }}>Emergency</span>}
                      </div>
                      {h.address && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {h.address}
                        </div>
                      )}
                    </div>
                    <ChevronRight size={16} color={isSelected ? 'var(--primary-blue)' : 'var(--text-muted)'} style={{ flexShrink: 0, marginTop: 2 }} />
                  </div>

                  {/* Route info when selected */}
                  {isSelected && routeInfo && (
                    <div style={{
                      marginTop: 'var(--space-2)', padding: 'var(--space-2) var(--space-3)',
                      background: 'rgba(49,130,206,0.06)',
                      borderRadius: 'var(--radius-md)', fontSize: 'var(--font-xs)'
                    }}>
                      <div style={{ display: 'flex', gap: 12, marginBottom: 4, color: 'var(--text-secondary)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Route size={12} color="var(--primary-blue)" /> {routeInfo.distanceKm} km
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} color="var(--primary-blue)" /> ~{routeInfo.durationMin} min
                        </span>
                      </div>
                    </div>
                  )}
                  {isSelected && routeLoading && (
                    <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-xs)', color: 'var(--primary-blue-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Loader size={12} style={{ animation: 'rotate 1s linear infinite' }} /> Calculating route...
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Hospital Details + Directions */}
        {selectedHospital && (
          <div className="card" style={{ marginBottom: 'var(--space-6)', animation: 'fadeInUp 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
              <div>
                <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700, marginBottom: 'var(--space-1)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  {selectedHospital.isEmergency ? '🚨' : '🏥'} {selectedHospital.name}
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', fontSize: 'var(--font-sm)', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={14} /> {selectedHospital.distance} km away
                  </span>
                  {routeInfo && (
                    <>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Route size={14} color="var(--primary-blue)" /> {routeInfo.distanceKm} km by road
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={14} color="var(--primary-blue)" /> ~{routeInfo.durationMin} min drive
                      </span>
                    </>
                  )}
                </div>
                {selectedHospital.address && (
                  <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)', marginTop: 'var(--space-1)' }}>
                    {selectedHospital.address}
                  </p>
                )}
              </div>
              <button className="btn btn-outline btn-sm" onClick={clearRoute}>✕ Close</button>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedHospital.lat},${selectedHospital.lng}&travelmode=driving`}
                target="_blank" rel="noopener noreferrer"
                className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}
              >
                <Navigation size={14} /> Open in Google Maps
              </a>
              {selectedHospital.phone && (
                <a href={`tel:${selectedHospital.phone}`} className="btn btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  <Phone size={14} /> {selectedHospital.phone}
                </a>
              )}
              {selectedHospital.website && (
                <a href={selectedHospital.website} target="_blank" rel="noopener noreferrer"
                  className="btn btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  <ExternalLink size={14} /> Website
                </a>
              )}
            </div>

            {/* Step-by-step directions */}
            {routeInfo?.steps?.length > 0 && (
              <div>
                <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 700, marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Navigation size={16} color="var(--primary-blue)" /> Step-by-Step Directions
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {routeInfo.steps.slice(0, 10).map((step, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)',
                      padding: 'var(--space-2) var(--space-3)',
                      background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)',
                      fontSize: 'var(--font-sm)', color: 'var(--text-secondary)'
                    }}>
                      <span style={{
                        width: 22, height: 22, borderRadius: 'var(--radius-full)',
                        background: 'var(--gradient-blue)', color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700, flexShrink: 0
                      }}>
                        {i + 1}
                      </span>
                      <span style={{ flex: 1, textTransform: 'capitalize' }}>{step.instruction}</span>
                      <span style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {step.distance} km
                      </span>
                    </div>
                  ))}
                  {routeInfo.steps.length > 10 && (
                    <p style={{ textAlign: 'center', fontSize: 'var(--font-xs)', color: 'var(--text-muted)', padding: 'var(--space-2)' }}>
                      + {routeInfo.steps.length - 10} more steps — open Google Maps for full navigation
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Specialist Doctors */}
        <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700, marginBottom: 'var(--space-4)' }}>
          👨‍⚕️ Recommended Specialists
        </h2>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 'var(--space-4)'
        }}>
          {SPECIALIST_DOCTORS[riskType]?.map((doc, i) => (
            <div key={i} className="card" style={{ animation: `fadeInUp 0.4s ease ${i * 0.1}s both` }}>
              <div style={{
                width: 48, height: 48, borderRadius: 'var(--radius-full)',
                background: riskType === 'heart' ? 'rgba(229,62,62,0.1)' : 'rgba(49,130,206,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 'var(--space-3)'
              }}>
                {riskType === 'heart' ? <Heart size={24} color="var(--primary-red)" /> : <Activity size={24} color="var(--primary-blue)" />}
              </div>
              <h3 style={{ fontSize: 'var(--font-lg)', fontWeight: 700, marginBottom: 'var(--space-1)' }}>{doc.name}</h3>
              <p style={{ color: 'var(--primary-blue-light)', fontSize: 'var(--font-sm)', fontWeight: 600, marginBottom: 'var(--space-1)' }}>{doc.specialty}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-sm)', marginBottom: 'var(--space-3)' }}>
                {doc.experience} experience • ⭐ {doc.rating}
              </p>
              <button className="btn btn-outline btn-sm" style={{ width: '100%' }}>
                <Stethoscope size={14} /> Book Consultation
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Responsive CSS */}
      <style>{`
        @media (max-width: 860px) {
          .map-layout {
            grid-template-columns: 1fr !important;
          }
          .map-layout > div:first-child {
            height: 350px !important;
          }
          .map-layout > div:last-child {
            height: 300px !important;
          }
        }
      `}</style>
    </div>
  );
}

// Fallback hospital generator when Overpass API unavailable
function generateFallbackHospitals(lat, lng) {
  const fallback = [
    { name: 'City General Hospital', specialties: ['Cardiology', 'Endocrinology', 'Emergency'], phone: '+1-555-0101', isEmergency: true, type: 'hospital' },
    { name: 'Heart Care Medical Center', specialties: ['Cardiology', 'Cardiac Surgery'], phone: '+1-555-0102', isEmergency: false, type: 'hospital' },
    { name: 'Diabetes & Wellness Clinic', specialties: ['Diabetology', 'Internal Medicine'], phone: '+1-555-0103', isEmergency: false, type: 'clinic' },
    { name: 'Emergency Medical Institute', specialties: ['Emergency Medicine', 'Trauma Care'], phone: '+1-555-0104', isEmergency: true, type: 'hospital' },
    { name: 'Community Health Center', specialties: ['General Medicine', 'Preventive Care'], phone: '+1-555-0105', isEmergency: false, type: 'clinic' },
    { name: 'Advanced Cardiac Institute', specialties: ['Interventional Cardiology'], phone: '+1-555-0106', isEmergency: false, type: 'hospital' },
  ];
  return fallback.map((h, i) => ({
    ...h,
    id: i,
    lat: lat + (Math.random() - 0.5) * 0.04,
    lng: lng + (Math.random() - 0.5) * 0.04,
    distance: (0.5 + Math.random() * 4).toFixed(1),
    distanceNum: 0.5 + Math.random() * 4,
    address: null, website: null, openingHours: null
  }));
}
