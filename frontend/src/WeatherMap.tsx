
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'


interface WeatherMapProps {
  city: string
  latitude: number
  longitude: number
  temperature: number
  condition: string
  unit: 'C' | 'F'
}

// Custom map marker icon
const weatherIcon = new L.Icon({
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

function WeatherMap({
  city,
  latitude,
  longitude,
  temperature,
  condition,
  unit,
}: WeatherMapProps) {
  return (
    <div className="weather-map-container">

      <h2>📍 Weather Location Map</h2>

      <p className="map-description">
        Explore the geographical location and current weather conditions
        of {city}.
      </p>

      <MapContainer
        key={`${latitude}-${longitude}`}
        center={[latitude, longitude]}
        zoom={10}
        scrollWheelZoom={true}
        className="weather-map"
      >
        {/* OpenStreetMap Layer */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* City Location Marker */}
        <Marker
          position={[latitude, longitude]}
          icon={weatherIcon}
        >
          <Popup>
            <div className="weather-map-popup">
              <strong>🌍 {city}</strong>

              <p>
                🌡️ Temperature: {temperature}°{unit}
              </p>

              <p>
                🌤️ Condition: {condition}
              </p>

              <p>
                📍 Latitude: {latitude.toFixed(4)}
              </p>

              <p>
                📍 Longitude: {longitude.toFixed(4)}
              </p>
            </div>
          </Popup>
        </Marker>
      </MapContainer>

      {/* Location Coordinates */}
      <div className="map-coordinates">
        <span>Latitude: {latitude.toFixed(4)}</span>
        <span>Longitude: {longitude.toFixed(4)}</span>
      </div>

    </div>
  )
}

export default WeatherMap
