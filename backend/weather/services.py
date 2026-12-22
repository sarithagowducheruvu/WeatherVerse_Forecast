import os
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
    """Fetch and format weather data from Visual Crossing API."""

    api_key = os.getenv("VISUAL_CROSSING_API_KEY")

    if not api_key:
        raise RuntimeError("Visual Crossing API key is not configured.")

    lat = round(latitude, 3)
    lon = round(longitude, 3)

    cache_key = f"vc_weather_{lat}_{lon}"
    stale_key = f"vc_weather_stale_{lat}_{lon}"

    cached_data = cache.get(cache_key)

    if cached_data is not None:
        return cached_data

    url = (
        "https://weather.visualcrossing.com/"
        "VisualCrossingWebServices/rest/services/timeline/"
        f"{lat},{lon}"
    )

    params = {
        "unitGroup": "metric",
        "include": "current,days,hours",
        "key": api_key,
        "contentType": "json"
    }

    def convert_weather_code(icon):
        icon = (icon or "").lower()

        if "thunder" in icon:
            return 95
        if "snow" in icon:
            return 71
        if "rain" in icon or "showers" in icon:
            return 61
        if "fog" in icon:
            return 45
        if "cloudy" in icon:
            return 3
        if "partly-cloudy" in icon:
            return 2
        if "clear" in icon:
            return 0

        return 0

    try:
        response = requests.get(
            url,
            params=params,
            timeout=25
        )
        response.raise_for_status()

        data = response.json()

        current = data.get("currentConditions", {})
        days = data.get("days", [])

        if not current or not days:
            raise ValueError("Incomplete weather data received.")

        # Current weather
        current_weather = {
            "temperature_2m": current.get("temp"),
            "relative_humidity_2m": current.get("humidity"),
            "apparent_temperature": current.get("feelslike"),
            "is_day": 0 if "night" in current.get("icon", "") else 1,
            "precipitation": current.get("precip"),
            "weather_code": convert_weather_code(current.get("icon")),
            "wind_speed_10m": current.get("windspeed")
        }

        # Daily forecast: arrays expected by React
        daily_forecast = {
            "time": [],
            "weather_code": [],
            "temperature_2m_max": [],
            "temperature_2m_min": [],
            "sunrise": [],
            "sunset": [],
            "daylight_duration": [],
            "precipitation_sum": [],
            "precipitation_probability_max": []
        }

        for day in days[:7]:
            sunrise = day.get("sunrise")
            sunset = day.get("sunset")

            daylight_duration = None

            if sunrise and sunset:
                from datetime import datetime

                sunrise_time = datetime.strptime(sunrise, "%H:%M:%S")
                sunset_time = datetime.strptime(sunset, "%H:%M:%S")

                daylight_duration = (
                    sunset_time - sunrise_time
                ).total_seconds()

            daily_forecast["time"].append(day.get("datetime"))
            daily_forecast["weather_code"].append(
                convert_weather_code(day.get("icon"))
            )
            daily_forecast["temperature_2m_max"].append(day.get("tempmax"))
            daily_forecast["temperature_2m_min"].append(day.get("tempmin"))
            daily_forecast["sunrise"].append(day.get("sunriseEpoch"))
            daily_forecast["sunset"].append(day.get("sunsetEpoch"))
            daily_forecast["daylight_duration"].append(daylight_duration)
            daily_forecast["precipitation_sum"].append(day.get("precip"))
            daily_forecast["precipitation_probability_max"].append(
                day.get("precipprob")
            )

        # Hourly forecast: arrays expected by React
        hourly_forecast = {
            "time": [],
            "temperature_2m": [],
            "relative_humidity_2m": [],
            "precipitation_probability": [],
            "precipitation": [],
            "weather_code": [],
            "wind_speed_10m": []
        }

        for day in days:
            for hour in day.get("hours", []):
                if len(hourly_forecast["time"]) >= 24:
                    break

                hourly_forecast["time"].append(
                    f"{day.get('datetime')}T{hour.get('datetime')}"
                )
                hourly_forecast["temperature_2m"].append(hour.get("temp"))
                hourly_forecast["relative_humidity_2m"].append(
                    hour.get("humidity")
                )
                hourly_forecast["precipitation_probability"].append(
                    hour.get("precipprob")
                )
                hourly_forecast["precipitation"].append(hour.get("precip"))
                hourly_forecast["weather_code"].append(
                    convert_weather_code(hour.get("icon"))
                )
                hourly_forecast["wind_speed_10m"].append(
                    hour.get("windspeed")
                )

            if len(hourly_forecast["time"]) >= 24:
                break

        weather_data = {
            "timezone": data.get("timezone"),
            "current": current_weather,
            "daily": daily_forecast,
            "hourly": hourly_forecast
        }

        cache.set(cache_key, weather_data, 600)
        cache.set(stale_key, weather_data, 21600)

        return weather_data

    except requests.RequestException:
        stale_data = cache.get(stale_key)

        if stale_data is not None:
            return stale_data

        raise
