import React, { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { useSentinelStore } from '../store/useSentinelStore';
import 'leaflet/dist/leaflet.css';

// Component to handle smooth camera movement
const RecenterMap = ({ activeZoneId, zones }) => {
  const map = useMap();
  useEffect(() => {
    const zone = zones.find(z => z.id === activeZoneId);
    if (zone?.lat && zone?.lng) {
      map.flyTo([zone.lat, zone.lng], 15, { duration: 1.5 });
    }
  }, [activeZoneId, map, zones]);

  useEffect(() => {
    setTimeout(() => { map.invalidateSize(); }, 250);
  }, [map]);

  return null;
};

const HeatMap = ({ zones }) => {
  const { activeZoneId, roster } = useSentinelStore();
  const defaultCenter = [22.8046, 86.2029];

  // We filter for Day 1, Morning Shift to show the "Live" active deployment
  const liveDeployment = roster.filter(r => r.day === 1 && r.shift === 'Morning');

  return (
    <div className="h-[350px] w-full rounded-3xl overflow-hidden border border-gray-800 relative z-0 mb-6 shadow-2xl bg-[#0a0a0a]">
      <MapContainer 
        center={defaultCenter} 
        zoom={13} 
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        {/* Dark Mode Tactical Map Tiles */}
        <TileLayer 
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
          attribution='&copy; CARTO'
        />
        
        <RecenterMap activeZoneId={activeZoneId} zones={zones} />
        
        {/* 1. RENDER THE HEATMAP ZONES (The colored background boundaries) */}
        {zones && zones.length > 0 && zones.map(zone => (
          zone.lat && zone.lng ? (
            <CircleMarker
              key={`zone-${zone.id}`} 
              center={[zone.lat, zone.lng]}
              radius={zone.id === activeZoneId ? 35 : (zone.size_s || 2) * 6} 
              pathOptions={{
                color: zone.density_d > 7 ? '#ef4444' : (zone.id === activeZoneId ? '#60a5fa' : '#3b82f6'),
                fillColor: zone.density_d > 7 ? '#ef4444' : (zone.id === activeZoneId ? '#60a5fa' : '#3b82f6'),
                fillOpacity: zone.density_d > 7 ? 0.4 : 0.15,
                weight: zone.id === activeZoneId ? 2 : 1,
                className: zone.density_d > 7 ? 'animate-pulse' : ''
              }}
            >
              <Popup>
                <div className="text-black font-black uppercase text-xs">
                  {zone.name} <br/>
                  <span className={zone.density_d > 7 ? "text-red-600" : "text-blue-600"}>
                    Threat Level: {zone.density_d}/10
                  </span>
                </div>
              </Popup>
            </CircleMarker>
          ) : null
        ))}

        {/* 2. RENDER THE INDIVIDUAL OFFICERS (The scattered dots) */}
        {liveDeployment.map(shift => {
          const zone = zones.find(z => z.id === shift.zoneId);
          if (!zone || !zone.lat || !zone.lng) return null;

          return shift.officers.map((officer, idx) => {
            // Stable Scattering Math: Creates a unique, consistent offset so dots don't overlap
            const hash = officer.officer_id.charCodeAt(officer.officer_id.length - 1) + idx;
            const latOffset = ((hash * 13) % 100 - 50) * 0.00015;
            const lngOffset = ((hash * 17) % 100 - 50) * 0.00015;

            const isLead = ['Inspector', 'DSP', 'ASP'].includes(officer.rank);

            return (
              <CircleMarker
                key={`officer-${officer.officer_id}`}
                center={[zone.lat + latOffset, zone.lng + lngOffset]}
                radius={isLead ? 4 : 2.5} // Leaders are slightly bigger
                pathOptions={{
                  color: isLead ? '#fbbf24' : '#f3f4f6', // Amber for leads, White for ground units
                  fillColor: isLead ? '#fbbf24' : '#f3f4f6',
                  fillOpacity: 1,
                  weight: 1
                }}
              >
                <Popup>
                  <div className="text-black font-mono text-[10px] uppercase">
                    <strong className={isLead ? "text-amber-600" : "text-gray-800"}>
                      {officer.rank} {officer.name}
                    </strong>
                    <br/>
                    ID: {officer.officer_id} <br/>
                    Fatigue: {officer.fatigue_score || 0}/10
                  </div>
                </Popup>
              </CircleMarker>
            );
          });
        })}
      </MapContainer>
    </div>
  );
};

export default HeatMap;