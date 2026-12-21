
import requests
from django.core.cache import cache


def get_city_coordinates(city):
    url = "https://geocoding-api.open-meteo.com/v1/search"

    params = {
        "name": city,
        "count": 1,
        "language": "en",
        "format": "json"
    }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()

    data = response.json()
    results = data.get("results", [])

    if not results:
        return None

    return results[0]


def get_location_name(latitude, longitude):
    """Find the nearest location name using GPS coordinates."""

    url = "https://nominatim.openstreetmap.org/reverse"

    params = {
        "lat": latitude,
        "lon": longitude,
        "format": "jsonv2"
    }

    headers = {
        "User-Agent": "WeatherVerse/1.0"
    }

    response = requests.get(
        url,
        params=params,
        headers=headers,
        timeout=10
    )
    response.raise_for_status()

    data = response.json()
    address = data.get("address", {})

    return {
        "name": (
            address.get("city")
            or address.get("town")
            or address.get("village")
            or address.get("suburb")
            or "Your Current Location"
        ),
        "country": address.get("country", "")
    }


def get_current_weather(latitude, longitude):
    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "apparent_temperature,"
            "is_day,"
            "precipitation,"
            "weather_code,"
            "wind_speed_10m"
        ),
        "timezone": "auto"
    }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()

    return response.json()


def get_seven_day_forecast(latitude, longitude):
    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "daily": (
            "weather_code,"
            "temperature_2m_max,"
            "temperature_2m_min,"
            "sunrise,"
            "sunset,"
            "daylight_duration,"
            "precipitation_sum,"
            "precipitation_probability_max"
        ),
        "forecast_days": 7,
        "timezone": "auto"
    }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()

    return response.json()


def get_hourly_forecast(latitude, longitude):
    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "precipitation_probability,"
            "precipitation,"
            "weather_code,"
            "wind_speed_10m"
        ),
        "forecast_hours": 24,
        "timezone": "auto"
    }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()

    return response.json()


def get_air_quality(latitude, longitude):
    """Get current AQI, PM2.5, PM10 and UV Index."""

    url = "https://air-quality-api.open-meteo.com/v1/air-quality"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "us_aqi,"
            "pm2_5,"
            "pm10,"
            "uv_index"
        ),
        "timezone": "auto"
    }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()

    return response.json()


def get_weather_bundle(latitude, longitude):
    """Fetch and cache current, daily and hourly weather."""

    # Round coordinates to avoid duplicate requests
    # caused by tiny GPS variations.
    lat = round(latitude, 3)
    lon = round(longitude, 3)

    cache_key = f"weather_{lat}_{lon}"
    stale_key = f"weather_stale_{lat}_{lon}"

    # Return cached data if available.
    cached_data = cache.get(cache_key)

    if cached_data is not None:
        return cached_data

    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": lat,
        "longitude": lon,
        "current": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "apparent_temperature,"
            "is_day,"
            "precipitation,"
            "weather_code,"
            "wind_speed_10m"
        ),
        "daily": (
            "weather_code,"
            "temperature_2m_max,"
            "temperature_2m_min,"
            "sunrise,"
            "sunset,"
            "daylight_duration,"
            "precipitation_sum,"
            "precipitation_probability_max"
        ),
        "hourly": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "precipitation_probability,"
            "precipitation,"
            "weather_code,"
            "wind_speed_10m"
        ),
        "forecast_days": 7,
        "forecast_hours": 24,
        "timezone": "auto"
    }

    try:
        response = requests.get(
            url,
            params=params,
            timeout=20
        )
        response.raise_for_status()

        weather_data = response.json()

        # Cache fresh data for 10 minutes.
        cache.set(cache_key, weather_data, 600)

        # Keep a backup for up to 6 hours.
        cache.set(stale_key, weather_data, 21600)

        return weather_data

    except requests.RequestException:
        # If the API is unavailable or rate-limited,
        # use previously successful weather data.
        stale_data = cache.get(stale_key)

        if stale_data is not None:
            return stale_data

        raise
