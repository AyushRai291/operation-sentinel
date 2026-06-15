import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css'; // CRITICAL: Fixes broken map tiles
import L from 'leaflet';
import { supabase } from './supabaseClient';

// Safely loads map pins without Webpack errors
const officerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const MapDashboard = () => {
  const [officers, setOfficers] = useState([]);

  useEffect(() => {
    const fetchOfficers = async () => {
      const { data, error } = await supabase.from('Officers').select('*');
      if (error) {
        console.error("Error fetching data:", error);
      } else {
        setOfficers(data);
      }
    };
    fetchOfficers();
  }, []);

  // Centered directly on Jamshedpur
  const jamshedpurCenter = [22.8046, 86.2029];

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column' }}>
      <header style={{ padding: '15px', backgroundColor: '#1e293b', color: 'white', textAlign: 'center' }}>
        <h1 style={{ margin: 0 }}>Operation Sentinel: Live Deployment</h1>
      </header>
      
      <MapContainer center={jamshedpurCenter} zoom={13} style={{ flexGrow: 1, width: '100%' }}>
        {/* OpenStreetMap Base Layer */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />
        
        {/* Render a pin for every single officer */}
        {officers.map((officer) => (
          <Marker 
            key={officer.officer_id} 
            position={[officer.lat, officer.lng]} 
            icon={officerIcon}
          >
            <Popup>
              <strong>{officer.name}</strong> <br/>
              Rank: {officer.rank} <br/>
              Zone ID: {officer.zone_id} <br/>
              Fatigue Score: {officer.fatigue_score}/10 <br/>
              Status: {officer.is_standby_pool ? '🟡 Global Standby' : '🟢 Active Duty'}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default MapDashboard;