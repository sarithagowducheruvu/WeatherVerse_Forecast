
from rest_framework.decorators import api_view
from rest_framework.response import Response
from datetime import datetime
import requests
import logging

logger = logging.getLogger(__name__)

from .services import (
    get_city_coordinates,
    get_location_name,
    get_current_weather,
    get_seven_day_forecast,
    get_hourly_forecast,
    get_air_quality
)


@api_view(['GET'])
def health_check(request):
    return Response({
        "application": "WeatherVerse",
        "status": "Running",
        "message": "WeatherVerse API is working successfully!",
        "timestamp": datetime.now().isoformat()
    })


@api_view(['GET'])
def current_weather(request):

    city = request.query_params.get('city')
    latitude_param = request.query_params.get('latitude')
    longitude_param = request.query_params.get('longitude')

    try:
        # Option 1: Search using city name
        if city:
            location = get_city_coordinates(city)

            if not location:
                return Response(
                    {"error": "City not found."},
                    status=404
                )

            latitude = location["latitude"]
            longitude = location["longitude"]

            city_name = location.get("name", city)
            country_name = location.get("country", "")

        # Option 2: Search using current GPS location
        elif latitude_param is not None and longitude_param is not None:

            try:
                latitude = float(latitude_param)
                longitude = float(longitude_param)
            except ValueError:
                return Response(
                    {"error": "Invalid latitude or longitude."},
                    status=400
                )

            if not (-90 <= latitude <= 90):
                return Response(
                    {"error": "Latitude must be between -90 and 90."},
                    status=400
                )

            if not (-180 <= longitude <= 180):
                return Response(
                    {"error": "Longitude must be between -180 and 180."},
                    status=400
                )

            # Get nearest city name
            try:
                location = get_location_name(latitude, longitude)

                if location:
                    city_name = location.get(
                        "name", "Your Current Location"
                    )
                    country_name = location.get("country", "")
                else:
                    city_name = "Your Current Location"
                    country_name = ""

            except requests.RequestException:
                city_name = "Your Current Location"
                country_name = ""

        else:
            return Response(
                {
                    "error": (
                        "Please provide a city name or "
                        "latitude and longitude."
                    )
                },
                status=400
            )

        # Fetch weather data
        weather = get_current_weather(latitude, longitude)

        forecast = get_seven_day_forecast(latitude, longitude)

        hourly = get_hourly_forecast(latitude, longitude)

        # Fetch AQI and UV Index data
        try:
            air_quality = get_air_quality(latitude, longitude)
            air_quality_current = air_quality.get("current")
        except requests.RequestException:
            air_quality_current = None

        return Response({
            "city": city_name,
            "country": country_name,
            "latitude": latitude,
            "longitude": longitude,
            "timezone": weather.get("timezone"),
            "current_weather": weather.get("current"),
            "daily_forecast": forecast.get("daily"),
            "hourly_forecast": hourly.get("hourly"),
            "air_quality": air_quality_current
        })

    except requests.RequestException as e:
        logger.exception("Weather API request failed: %s", str(e))

    return Response(
        {
            "error": "Unable to connect to the weather service.",
            "details": str(e)
        },
        status=502
    )
