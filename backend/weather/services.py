
import requests
from django.core.cache import cache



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


def get_city_coordinates(city):
    """Get city coordinates using Open-Meteo geocoding API."""
    city = city.strip()

    cache_key = f"city_coordinates_{city.lower()}"
    cached_data = cache.get(cache_key)

    if cached_data is not None:
        return cached_data

    url = "https://geocoding-api.open-meteo.com/v1/search"

    params = {
        "name": city,
        "count": 1,
        "language": "en",
        "format": "json"
    }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()

    results = response.json().get("results", [])

    if not results:
        return None

    location = results[0]
    cache.set(cache_key, location, 86400)

    return location


def get_air_quality(latitude, longitude):
    """Get current air quality information."""
    lat = round(latitude, 3)
    lon = round(longitude, 3)

    cache_key = f"air_quality_{lat}_{lon}"
    cached_data = cache.get(cache_key)

    if cached_data is not None:
        return cached_data

    url = "https://air-quality-api.open-meteo.com/v1/air-quality"

    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "us_aqi,pm2_5,pm10,uv_index",
        "timezone": "auto"
    }

    response = requests.get(url, params=params, timeout=15)
    response.raise_for_status()

    data = response.json()
    cache.set(cache_key, data, 900)

    return data


def get_weather_bundle(latitude, longitude):
    """Get current weather, daily forecast and hourly forecast."""
    lat = round(latitude, 3)
    lon = round(longitude, 3)

    cache_key = f"weather_{lat}_{lon}"
    stale_key = f"weather_stale_{lat}_{lon}"

    cached_data = cache.get(cache_key)

    if cached_data is not None:
        return cached_data

    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": lat,
        "longitude": lon,
        "current": (
            "temperature_2m,relative_humidity_2m,"
            "apparent_temperature,is_day,precipitation,"
            "weather_code,wind_speed_10m"
        ),
        "daily": (
            "weather_code,temperature_2m_max,temperature_2m_min,"
            "sunrise,sunset,daylight_duration,precipitation_sum,"
            "precipitation_probability_max"
        ),
        "hourly": (
            "temperature_2m,relative_humidity_2m,"
            "precipitation_probability,precipitation,"
            "weather_code,wind_speed_10m"
        ),
        "forecast_days": 7,
        "forecast_hours": 24,
        "timezone": "auto"
    }

    try:
        response = requests.get(url, params=params, timeout=20)
        response.raise_for_status()

        weather_data = response.json()

        cache.set(cache_key, weather_data, 600)
        cache.set(stale_key, weather_data, 21600)

        return weather_data

    except requests.RequestException:
        stale_data = cache.get(stale_key)

        if stale_data is not None:
            return stale_data

        raise