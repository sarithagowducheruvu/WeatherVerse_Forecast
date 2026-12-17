
import { useState, useRef, useEffect } from 'react'
import './App.css'
import jsPDF from 'jspdf'
import WeatherMap from './WeatherMap'

function getWeatherTheme(weatherCode: number, isDay: number): string {
  if (isDay === 0) return 'theme-night'
  if ([0, 1].includes(weatherCode)) return 'theme-sunny'
  if ([2, 3].includes(weatherCode)) return 'theme-cloudy'
  if ([45, 48].includes(weatherCode)) return 'theme-foggy'
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return 'theme-snowy'
  if ([95, 96, 99].includes(weatherCode)) return 'theme-stormy'
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) return 'theme-rainy'
  return 'theme-cloudy'
}

interface WeatherData {
  city: string
  country: string
  latitude: number
  longitude: number
  timezone: string
  current_weather: {
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    is_day: number
    precipitation: number
    weather_code: number
    wind_speed_10m: number
    uv_index?: number
  }
  daily_forecast: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    sunrise: string[]
    sunset: string[]
    daylight_duration: number[]
  }
  hourly_forecast: {
    time: string[]
    temperature_2m: number[]
    relative_humidity_2m: number[]
    precipitation_probability: number[]
    weather_code: number[]
    wind_speed_10m: number[]
  }
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

function getWeatherDescription(code: number) {
  if (code === 0) return 'Clear sky'
  if ([1, 2].includes(code)) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if ([45, 48].includes(code)) return 'Foggy'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67].includes(code)) return 'Rainy'
  if ([71, 73, 75, 77].includes(code)) return 'Snowy'
  if ([80, 81, 82].includes(code)) return 'Rain showers'
  if ([85, 86].includes(code)) return 'Snow showers'
  if ([95, 96, 99].includes(code)) return 'Thunderstorm'
  return 'Weather conditions unavailable'
}

function getWeatherIcon(code: number, isDay: number) {
  if (code === 0) return isDay ? '☀️' : '🌙'
  if ([1, 2].includes(code)) return '🌤️'
  if ([3, 45, 48].includes(code)) return '☁️'
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '🌧️'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️'
  if ([95, 96, 99].includes(code)) return '⛈️'
  return '🌡️'
}

function formatForecastDay(date: string, index: number) {
  if (index === 0) return 'Today'
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
  })
}

function formatSunTime(time: string) {
  if (!time) return '--'
  const timePart = time.split('T')[1]?.slice(0, 5)
  if (!timePart) return '--'

  const [hours, minutes] = timePart.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const formattedHours = hours % 12 || 12

  return `${formattedHours}:${String(minutes).padStart(2, '0')} ${period}`
}

function formatHourlyTime(time: string) {
  if (!time) return '--'
  const timePart = time.split('T')[1]
  if (!timePart) return '--'

  const [hours, minutes] = timePart.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const formattedHours = hours % 12 || 12

  return `${formattedHours}:${String(minutes).padStart(2, '0')} ${period}`
}

function formatDaylightDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${minutes}m`
}

function getWeatherRecommendations(weather: WeatherData) {
  const current = weather.current_weather
  const hourly = weather.hourly_forecast
  const recommendations: { icon: string; title: string; message: string }[] = []

  const rainyCodes = [
    51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82,
  ]

  const stormyCodes = [95, 96, 99]
  const nextSixHoursRain = hourly?.precipitation_probability?.slice(0, 6) ?? []
  const maxRainProbability = nextSixHoursRain.length
    ? Math.max(...nextSixHoursRain)
    : 0

  if (stormyCodes.includes(current.weather_code)) {
    recommendations.push({
      icon: '⛈️',
      title: 'Thunderstorm Alert',
      message: 'Avoid outdoor activities during thunderstorms. Stay indoors and follow local weather advisories.',
    })
  } else if (
    current.precipitation > 0 ||
    rainyCodes.includes(current.weather_code) ||
    maxRainProbability >= 60
  ) {
    recommendations.push({
      icon: '☔',
      title: 'Carry an Umbrella',
      message: `Rain is possible. The highest rain probability in the next 6 hours is ${maxRainProbability}%. Carry an umbrella when going outside.`,
    })
  }

  if (current.temperature_2m >= 32) {
    recommendations.push({
      icon: '💧',
      title: 'Stay Hydrated',
      message: 'It is hot outside. Drink water regularly and avoid spending too much time in direct sunlight.',
    })
  }

  if (current.temperature_2m <= 15) {
    recommendations.push({
      icon: '🧥',
      title: 'Wear Warm Clothes',
      message: 'The temperature is low. Wear a jacket or warm clothing when going outside.',
    })
  }

  if (current.relative_humidity_2m >= 80) {
    recommendations.push({
      icon: '💦',
      title: 'High Humidity',
      message: 'Humidity is high. Wear breathable clothing and stay comfortable.',
    })
  } else if (current.relative_humidity_2m <= 30) {
    recommendations.push({
      icon: '🌬️',
      title: 'Low Humidity',
      message: 'The air is relatively dry. Drink enough water and consider moisturizing your skin.',
    })
  }

  if (current.wind_speed_10m >= 25) {
    recommendations.push({
      icon: '💨',
      title: 'Windy Conditions',
      message: 'Strong winds are possible. Be careful around trees, signboards, and loose objects.',
    })
  }

  if (current.uv_index !== undefined && current.uv_index >= 6) {
    recommendations.push({
      icon: '🧴',
      title: 'Protect Yourself from UV',
      message: 'UV levels are high. Use sunscreen, wear sunglasses, and prefer shade when outdoors.',
    })
  }

  if (recommendations.length === 0) {
    recommendations.push({
      icon: '🌤️',
      title: 'Enjoy Your Day',
      message: 'Current weather conditions look comfortable. It may be a good time for your regular outdoor activities.',
    })
  }

  return recommendations
}

function getBrowserWeatherAlert(weather: WeatherData) {
  const alerts: string[] = []
  const current = weather.current_weather

  if ([95, 96, 99].includes(current.weather_code)) {
    alerts.push('Thunderstorm conditions are currently reported.')
  } else if (
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(current.weather_code) ||
    current.precipitation > 0
  ) {
    alerts.push('Rain is reported or expected. Carry an umbrella.')
  }

  if (current.temperature_2m >= 35) {
    alerts.push('High temperature! Stay hydrated and avoid prolonged sun exposure.')
  }

  if (current.temperature_2m <= 10) {
    alerts.push('Very low temperature. Wear warm clothes.')
  }

  if (current.wind_speed_10m >= 40) {
    alerts.push('Strong winds are currently reported. Take care outdoors.')
  }

  const forecast = weather.daily_forecast

  forecast.weather_code.forEach((code, index) => {
    const day = formatForecastDay(forecast.time[index], index)

    if ([95, 96, 99].includes(code)) {
      alerts.push(`Thunderstorms are forecast for ${day}.`)
    } else if (
      [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)
    ) {
      alerts.push(`Rain is forecast for ${day}.`)
    }

    if (forecast.temperature_2m_max[index] >= 35) {
      alerts.push(`High temperatures are expected on ${day}.`)
    }

    if (forecast.temperature_2m_min[index] <= 10) {
      alerts.push(`Very low temperatures are expected on ${day}.`)
    }
  })

  return [...new Set(alerts)].slice(0, 3)
}

function sendWeatherNotification(
  weather: WeatherData,
  lastNotifiedCityRef: React.MutableRefObject<string>
) {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return
  }

  const cityName = weather.city.toLowerCase()

  if (lastNotifiedCityRef.current === cityName) return

  const alerts = getBrowserWeatherAlert(weather)

  const body = alerts.length > 0
    ? alerts.join('\n')
    : `Current temperature: ${Math.round(weather.current_weather.temperature_2m)}°C. ${getWeatherDescription(weather.current_weather.weather_code)}.`

  new Notification(`WeatherVerse - ${weather.city}`, {
    body,
    tag: `weatherverse-${weather.city}`,
  })

  lastNotifiedCityRef.current = cityName
}

function App() {
  const [city, setCity] = useState('Bengaluru')
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)

  const [compareCity, setCompareCity] = useState('Hyderabad')
  const [compareWeather, setCompareWeather] = useState<WeatherData | null>(null)
  const [compareLoading, setCompareLoading] = useState(false)
  const [compareError, setCompareError] = useState('')

  const [error, setError] = useState('')
  const [unit, setUnit] = useState<'C' | 'F'>('C')

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported'
    }
    return Notification.permission
  })

  const [vennelaStatus, setVennelaStatus] = useState('Vennela is preparing...')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const listeningRef = useRef(false)
  const speakingRef = useRef(false)
  const lastNotifiedCityRef = useRef('')
  const weatherRef = useRef<WeatherData | null>(null)
  const unitRef = useRef<'C' | 'F'>('C')

  const searchWeatherRef = useRef<(city: string) => Promise<void>>(
    async () => {}
  )
  const startVennelaListeningRef = useRef<() => void>(() => {})

  useEffect(() => {
    weatherRef.current = weather
    unitRef.current = unit
  }, [weather, unit])

  const [recentCities, setRecentCities] = useState<string[]>(() => {
    try {
      const savedCities = localStorage.getItem('weatherverse_recent_cities')
      return savedCities ? JSON.parse(savedCities) : []
    } catch {
      return []
    }
  })

  async function enableWeatherNotifications() {
    if (!('Notification' in window)) {
      setNotificationPermission('unsupported')
      return
    }

    try {
      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)

      if (permission === 'granted' && weatherRef.current) {
        sendWeatherNotification(weatherRef.current, lastNotifiedCityRef)
      }
    } catch (err) {
      console.error('Unable to enable notifications:', err)
    }
  }

  async function searchWeather(searchCity = city) {
    const query = searchCity.trim()

    if (!query) {
      setError('Please enter a city name.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `/api/current/?city=${encodeURIComponent(query)}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to fetch weather.')
      }

      setWeather(data)
      weatherRef.current = data
      setCity(data.city)

      if ('Notification' in window && Notification.permission === 'granted') {
        sendWeatherNotification(data, lastNotifiedCityRef)
      }

      const updatedCities = [
        data.city,
        ...recentCities.filter(
          (item) => item.toLowerCase() !== data.city.toLowerCase()
        ),
      ].slice(0, 5)

      setRecentCities(updatedCities)

      try {
        localStorage.setItem(
          'weatherverse_recent_cities',
          JSON.stringify(updatedCities)
        )
      } catch {
        console.warn('Unable to save recent city history.')
      }

      if (
        compareWeather &&
        data.city.toLowerCase() === compareWeather.city.toLowerCase()
      ) {
        setCompareWeather(null)
        setCompareError('Choose another city to compare.')
      }
    } catch (err) {
      setWeather(null)
      weatherRef.current = null
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  async function searchCompareWeather() {
    const query = compareCity.trim()

    if (!query) {
      setCompareError('Please enter a city name.')
      return
    }

    if (weather && query.toLowerCase() === weather.city.toLowerCase()) {
      setCompareError('Please enter a different city to compare.')
      setCompareWeather(null)
      return
    }

    setCompareLoading(true)
    setCompareError('')

    try {
      const response = await fetch(
        `/api/current/?city=${encodeURIComponent(query)}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to fetch comparison weather.')
      }

      if (weather && data.city.toLowerCase() === weather.city.toLowerCase()) {
        throw new Error('Please choose a different city.')
      }

      setCompareWeather(data)
      setCompareCity(data.city)
    } catch (err) {
      setCompareWeather(null)
      setCompareError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setCompareLoading(false)
    }
  }

  function convertTemperature(value: number) {
    return unit === 'C'
      ? Math.round(value)
      : Math.round((value * 9) / 5 + 32)
  }

  function startVennelaListening() {
    const browserWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor
      webkitSpeechRecognition?: SpeechRecognitionConstructor
    }

    const SpeechRecognitionAPI =
      browserWindow.SpeechRecognition ||
      browserWindow.webkitSpeechRecognition

    if (!SpeechRecognitionAPI) {
      setVennelaStatus(
        'Speech recognition is not supported. Please use Chrome or Edge.'
      )
      return
    }

    if (listeningRef.current || speakingRef.current) return

    const recognition = new SpeechRecognitionAPI()
    recognition.lang = 'en-IN'
    recognition.continuous = true
    recognition.interimResults = false

    recognitionRef.current = recognition
    listeningRef.current = true

    recognition.onresult = (event) => {
      const lastResult = event.results[event.results.length - 1]
      const spokenWords = lastResult?.[0]?.transcript?.toLowerCase().trim() || ''

      console.log('Vennela heard:', spokenWords)

      if (spokenWords.includes('hey vennela') && !speakingRef.current) {
        speakingRef.current = true
        listeningRef.current = false
        setVennelaStatus('Vennela is preparing your weather report...')
        recognition.stop()
        speakVennelaWeather()
      }
    }

    recognition.onerror = (event) => {
      console.error('Vennela recognition error:', event.error)

      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        listeningRef.current = false
        setVennelaStatus('Microphone permission is required. Allow microphone access.')
      } else if (event.error !== 'no-speech') {
        setVennelaStatus('Voice recognition interrupted. Trying again...')
      }
    }

    recognition.onend = () => {
      if (listeningRef.current && !speakingRef.current) {
        window.setTimeout(() => {
          if (!listeningRef.current || speakingRef.current) return
          try {
            recognition.start()
          } catch (err) {
            console.log('Recognition restart:', err)
          }
        }, 800)
      }
    }

    try {
      recognition.start()
      setVennelaStatus('Listening... Say "Hey Vennela!"')
    } catch (err) {
      listeningRef.current = false
      console.error('Unable to start Vennela:', err)
      setVennelaStatus('Unable to start listening. Please refresh the page.')
    }
  }

  function speakVennelaWeather() {
    const currentWeather = weatherRef.current

    if (!('speechSynthesis' in window)) {
      speakingRef.current = false
      setVennelaStatus('Voice output is not supported in this browser.')
      return
    }

    if (!currentWeather) {
      const waitingSpeech = new SpeechSynthesisUtterance(
        "Hello! I'm Vennela. Your weather information is still loading. Please say Hey Vennela again in a moment."
      )

      waitingSpeech.lang = 'en-IN'
      waitingSpeech.onend = () => {
        speakingRef.current = false
        listeningRef.current = false
        startVennelaListening()
      }

      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(waitingSpeech)
      return
    }

    const current = currentWeather.current_weather
    const forecast = currentWeather.daily_forecast
    const recommendations = getWeatherRecommendations(currentWeather)
    const warnings = getBrowserWeatherAlert(currentWeather)
    const selectedUnit = unitRef.current

    const voiceTemperature = (value: number) => {
      const converted = selectedUnit === 'C'
        ? Math.round(value)
        : Math.round((value * 9) / 5 + 32)

      return `${converted} degrees ${selectedUnit === 'C' ? 'Celsius' : 'Fahrenheit'}`
    }

    let report = `
      Hello! I'm Vennela, your personal WeatherVerse assistant.
      Here is the weather report for ${currentWeather.city}, ${currentWeather.country}.

      The current temperature is ${voiceTemperature(current.temperature_2m)}.
      The weather condition is ${getWeatherDescription(current.weather_code)}.
      Feels like ${voiceTemperature(current.apparent_temperature)}.
      Humidity is ${current.relative_humidity_2m} percent.
      Wind speed is ${current.wind_speed_10m} kilometres per hour.
      Precipitation is ${current.precipitation} millimetres.
    `

    report += ' Here are your weather warnings. '

    if (warnings.length > 0) {
      warnings.forEach((warning, index) => {
        report += `Warning ${index + 1}. ${warning}. `
      })
    } else {
      report += 'No major weather warnings were detected in the available forecast. '
    }

    report += ' Here are my smart recommendations. '

    recommendations.forEach((item, index) => {
      report += `Recommendation ${index + 1}. ${item.title}. ${item.message}. `
    })

    if (
      forecast?.time?.length > 1 &&
      forecast.temperature_2m_max?.length > 1 &&
      forecast.temperature_2m_min?.length > 1
    ) {
      report += `
        Now, tomorrow's forecast.
        Tomorrow's maximum temperature will be ${voiceTemperature(forecast.temperature_2m_max[1])}.
        The minimum temperature will be ${voiceTemperature(forecast.temperature_2m_min[1])}.
        The expected weather condition is ${getWeatherDescription(forecast.weather_code[1])}.
      `
    }

    report += ' Stay safe and have a wonderful day!'

    const speech = new SpeechSynthesisUtterance(report)
    speech.lang = 'en-IN'
    speech.rate = 0.95
    speech.pitch = 1.1

    speech.onend = () => {
      speakingRef.current = false
      listeningRef.current = false
      setVennelaStatus('Listening... Say "Hey Vennela!"')
      startVennelaListening()
    }

    speech.onerror = (event) => {
      console.error('Vennela speech error:', event)
      speakingRef.current = false
      listeningRef.current = false
      setVennelaStatus('Voice response interrupted. Listening again...')
      startVennelaListening()
    }

    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(speech)
  }

  // Keep the latest functions available after rendering
useEffect(() => {
  searchWeatherRef.current = searchWeather
  startVennelaListeningRef.current = startVennelaListening
})

  // Automatically load weather and start Vennela
  useEffect(() => {
    let cancelled = false

    async function activateVennela() {
      await searchWeatherRef.current('Bengaluru')

      if (cancelled) return

      if (!navigator.mediaDevices?.getUserMedia) {
        setVennelaStatus('Microphone access is unavailable in this browser.')
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        })

        stream.getTracks().forEach((track) => track.stop())

        if (cancelled) return

        startVennelaListeningRef.current()
      } catch (err) {
        console.error('Microphone permission error:', err)

        if (!cancelled) {
          setVennelaStatus(
            'Please allow microphone permission in your browser.'
          )
        }
      }
    }

    activateVennela()

    return () => {
      cancelled = true
      listeningRef.current = false
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  // PDF Report Generation
  function downloadWeatherReport() {
    if (!weather) return

    const doc = new jsPDF()
    const reportDate = new Date().toLocaleString()

    doc.setProperties({
      title: `WeatherVerse Weather Report - ${weather.city}`,
      subject: 'Current weather and seven-day forecast',
      author: 'WeatherVerse',
    })

    doc.setFillColor(35, 75, 135)
    doc.rect(0, 0, 210, 35, 'F')

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(20)
    doc.text('WeatherVerse Weather Report', 14, 22)

    doc.setTextColor(40, 40, 40)
    doc.setFontSize(12)
    doc.text(`City: ${weather.city}, ${weather.country}`, 14, 48)
    doc.text(`Timezone: ${weather.timezone}`, 14, 56)
    doc.text(`Generated: ${reportDate}`, 14, 64)

    doc.setFontSize(16)
    doc.setTextColor(35, 75, 135)
    doc.text('Current Weather', 14, 80)

    doc.setTextColor(40, 40, 40)
    doc.setFontSize(12)

    const current = weather.current_weather

    doc.text(`Temperature: ${convertTemperature(current.temperature_2m)}°${unit}`, 14, 92)
    doc.text(`Condition: ${getWeatherDescription(current.weather_code)}`, 14, 101)
    doc.text(`Humidity: ${current.relative_humidity_2m}%`, 14, 110)
    doc.text(`Wind Speed: ${current.wind_speed_10m} km/h`, 14, 119)
    doc.text(`Precipitation: ${current.precipitation} mm`, 14, 128)
    doc.text(`Feels Like: ${convertTemperature(current.apparent_temperature)}°${unit}`, 14, 137)

    if (weather.daily_forecast.sunrise?.length > 0) {
      doc.text(`Sunrise: ${formatSunTime(weather.daily_forecast.sunrise[0])}`, 14, 146)
      doc.text(`Sunset: ${formatSunTime(weather.daily_forecast.sunset[0])}`, 14, 155)
      doc.text(`Daylight: ${formatDaylightDuration(weather.daily_forecast.daylight_duration[0])}`, 14, 164)
    }

    doc.setFontSize(16)
    doc.setTextColor(35, 75, 135)
    doc.text('7-Day Weather Forecast', 14, 180)

    doc.setFillColor(230, 237, 247)
    doc.rect(14, 187, 182, 9, 'F')

    doc.setFontSize(10)
    doc.setTextColor(30, 30, 30)

    doc.text('Day', 17, 193)
    doc.text('Condition', 55, 193)
    doc.text('Maximum', 120, 193)
    doc.text('Minimum', 160, 193)

    let y = 203

    weather.daily_forecast.time.forEach((date, index) => {
      if (y > 275) {
        doc.addPage()
        y = 20
      }

      const day = formatForecastDay(date, index)
      const condition = getWeatherDescription(weather.daily_forecast.weather_code[index])
      const max = convertTemperature(weather.daily_forecast.temperature_2m_max[index])
      const min = convertTemperature(weather.daily_forecast.temperature_2m_min[index])

      doc.text(day, 17, y)
      doc.text(condition, 55, y)
      doc.text(`${max}°${unit}`, 120, y)
      doc.text(`${min}°${unit}`, 160, y)

      y += 8
    })

    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)
    doc.text('Weather data provided by Open-Meteo.', 14, 285)
    doc.text('Generated using WeatherVerse.', 14, 292)

    doc.save(`WeatherVerse_${weather.city.replace(/\s+/g, '_')}_Report.pdf`)
  }

  return (
    <main
      className={`app ${
        weather
          ? getWeatherTheme(
              weather.current_weather.weather_code,
              weather.current_weather.is_day
            )
          : 'theme-night'
      }`}
    >
      {/* Header */}
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">🌦️</span>
          <span>WeatherVerse</span>
        </div>
        <span className="live-label">● LIVE WEATHER</span>
      </header>

      {/* Hero and Search */}
      <section className="hero">
        <p className="eyebrow">YOUR PERSONAL WEATHER SPACE</p>
        <h1>Explore the weather.</h1>
        <p className="subtitle">
          Discover current conditions and understand your day.
        </p>

        <form
          className="search-box"
          onSubmit={(event) => {
            event.preventDefault()
            searchWeather()
          }}
        >
          <span>🔍</span>
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Search for a city..."
            aria-label="City name"
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        <div className="quick-cities">
          <span>Try:</span>
          {['London', 'Tokyo', 'Mumbai', 'New York'].map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setCity(name)
                searchWeather(name)
              }}
            >
              {name}
            </button>
          ))}
        </div>

        {recentCities.length > 0 && (
          <div className="recent-searches">
            <div className="recent-search-heading">
              <h3>🕘 Recent Searches</h3>
              <button
                type="button"
                onClick={() => {
                  setRecentCities([])
                  localStorage.removeItem('weatherverse_recent_cities')
                }}
              >
                Clear History
              </button>
            </div>

            <div className="recent-city-list">
              {recentCities.map((name) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => {
                    setCity(name)
                    searchWeather(name)
                  }}
                >
                  📍 {name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Browser Weather Notifications */}
      <section className="notification-section">
        <p className="eyebrow">STAY INFORMED</p>
        <h2>Weather Notifications 🔔</h2>
        <p className="notification-description">
          Receive browser notifications about rain, thunderstorms,
          extreme temperatures, and strong winds.
        </p>

        <button
          type="button"
          className="notification-button"
          onClick={enableWeatherNotifications}
          disabled={
            notificationPermission === 'granted' ||
            notificationPermission === 'unsupported'
          }
        >
          {notificationPermission === 'granted'
            ? '✅ Notifications Enabled'
            : notificationPermission === 'denied'
              ? '🔒 Notifications Blocked'
              : notificationPermission === 'unsupported'
                ? 'Notifications Not Supported'
                : '🔔 Enable Weather Notifications'}
        </button>

        {notificationPermission === 'granted' && (
          <p className="notification-status">
            Weather notifications are enabled for this browser.
          </p>
        )}

        {notificationPermission === 'denied' && (
          <p className="notification-status">
            Notifications are blocked. Allow them in your browser's
            site settings to use this feature.
          </p>
        )}

        {notificationPermission === 'unsupported' && (
          <p className="notification-status">
            Your browser does not support notifications.
          </p>
        )}
      </section>

      {/* Vennela Voice Assistant */}
      <section className="vennela-section">
        <div className="vennela-icon">🎙️</div>
        <p className="eyebrow">YOUR PERSONAL VOICE ASSISTANT</p>
        <h2>Meet Vennela ✨</h2>
        <p className="vennela-description">
          Your personal weather assistant. Just say
          "Hey Vennela" to hear current weather,
          warnings, recommendations and tomorrow's forecast.
        </p>
        <div className="vennela-status">
          <span className="voice-indicator active">●</span>
          <p>{vennelaStatus}</p>
        </div>
      </section>

      {/* Main Error */}
      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {!weather && !loading && !error && (
        <div className="welcome-message">
          Search for a city to explore its live weather.
        </div>
      )}

      {loading && (
        <div className="welcome-message">
          Getting live weather...
        </div>
      )}

      {/* Weather Dashboard */}
      {weather && !loading && (
        <section className="weather-section">
          {/* City and Temperature Unit */}
          <div className="section-heading">
            <div>
              <p className="eyebrow">CURRENT CONDITIONS</p>
              <h2>{weather.city}, {weather.country}</h2>
              <p className="timezone">{weather.timezone}</p>
            </div>

            <div className="unit-switch" aria-label="Temperature unit">
              <button
                className={unit === 'C' ? 'active' : ''}
                onClick={() => setUnit('C')}
                type="button"
              >
                °C
              </button>
              <button
                className={unit === 'F' ? 'active' : ''}
                onClick={() => setUnit('F')}
                type="button"
              >
                °F
              </button>
            </div>
          </div>

          {/* Current Weather */}
          <div className="weather-main">
            <div className="weather-icon">
              {getWeatherIcon(
                weather.current_weather.weather_code,
                weather.current_weather.is_day
              )}
            </div>
            <div>
              <div className="temperature">
                {convertTemperature(weather.current_weather.temperature_2m)}°
                <span>{unit}</span>
              </div>
              <p className="condition">
                {getWeatherDescription(weather.current_weather.weather_code)}
              </p>
              <p className="feels-like">
                Feels like{' '}
                {convertTemperature(weather.current_weather.apparent_temperature)}°{unit}
              </p>
            </div>
          </div>

          {/* Weather Details */}
          <div className="details-grid">
            <article className="detail-card">
              <span>💧</span>
              <p>Humidity</p>
              <h3>{weather.current_weather.relative_humidity_2m}%</h3>
            </article>
            <article className="detail-card">
              <span>💨</span>
              <p>Wind speed</p>
              <h3>{weather.current_weather.wind_speed_10m} km/h</h3>
            </article>
            <article className="detail-card">
              <span>🌧️</span>
              <p>Precipitation</p>
              <h3>{weather.current_weather.precipitation} mm</h3>
            </article>
            <article className="detail-card">
              <span>🌡️</span>
              <p>Feels like</p>
              <h3>
                {convertTemperature(weather.current_weather.apparent_temperature)}°{unit}
              </h3>
            </article>
          </div>

          {/* Hourly Weather Forecast */}
          {weather.hourly_forecast?.time?.length > 0 && (
            <section className="hourly-section">
              <p className="eyebrow">NEXT 24 HOURS</p>
              <h2>Hourly Weather Forecast ⏰</h2>
              <p className="hourly-description">
                Explore temperature, rain probability, humidity, and wind
                conditions throughout the day.
              </p>

              <div className="hourly-scroll">
                {weather.hourly_forecast.time.map((time, index) => (
                  <article className="hourly-card" key={time}>
                    <p className="hourly-time">
                      {index === 0 ? 'Now' : formatHourlyTime(time)}
                    </p>
                    <span className="hourly-icon">
                      {getWeatherIcon(
                        weather.hourly_forecast.weather_code[index],
                        Number(time.split('T')[1]?.slice(0, 2)) >= 6 &&
                          Number(time.split('T')[1]?.slice(0, 2)) < 18
                          ? 1
                          : 0
                      )}
                    </span>
                    <h3>
                      {convertTemperature(weather.hourly_forecast.temperature_2m[index])}°{unit}
                    </h3>
                    <p className="hourly-condition">
                      {getWeatherDescription(weather.hourly_forecast.weather_code[index])}
                    </p>
                    <div className="hourly-detail">
                      <span>🌧️</span>
                      <span>{weather.hourly_forecast.precipitation_probability[index] ?? 0}%</span>
                    </div>
                    <div className="hourly-detail">
                      <span>💧</span>
                      <span>{weather.hourly_forecast.relative_humidity_2m[index]}%</span>
                    </div>
                    <div className="hourly-detail">
                      <span>💨</span>
                      <span>{weather.hourly_forecast.wind_speed_10m[index]} km/h</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Sunrise and Sunset */}
          {weather.daily_forecast?.sunrise?.length > 0 && (
            <section className="sun-times-section">
              <p className="eyebrow">DAILY SUN INFORMATION</p>
              <h2>Sunrise & Sunset 🌅</h2>
              <p className="sun-times-description">
                Explore sunrise, sunset, and daylight duration for {weather.city}.
              </p>
              <div className="sun-times-grid">
                <article className="sun-time-card">
                  <span className="sun-time-icon">🌅</span>
                  <p>Sunrise</p>
                  <h3>{formatSunTime(weather.daily_forecast.sunrise[0])}</h3>
                  <small>Today's sunrise</small>
                </article>
                <article className="sun-time-card">
                  <span className="sun-time-icon">🌇</span>
                  <p>Sunset</p>
                  <h3>{formatSunTime(weather.daily_forecast.sunset[0])}</h3>
                  <small>Today's sunset</small>
                </article>
                <article className="sun-time-card">
                  <span className="sun-time-icon">☀️</span>
                  <p>Daylight Duration</p>
                  <h3>
                    {formatDaylightDuration(weather.daily_forecast.daylight_duration[0])}
                  </h3>
                  <small>Total daylight today</small>
                </article>
              </div>
            </section>
          )}

          {/* Interactive Weather Map */}
          <WeatherMap
            city={weather.city}
            latitude={weather.latitude}
            longitude={weather.longitude}
            temperature={convertTemperature(weather.current_weather.temperature_2m)}
            condition={getWeatherDescription(weather.current_weather.weather_code)}
            unit={unit}
          />

          {/* PDF Download Button */}
          <div className="report-download-section">
            <button
              className="download-report-button"
              type="button"
              onClick={downloadWeatherReport}
            >
              📄 Download Weather Report (PDF)
            </button>
          </div>

          {/* Weather Comparison */}
          <div className="comparison-section">
            <p className="eyebrow">CITY WEATHER COMPARISON</p>
            <h2>Compare Another City 🌍</h2>
            <p className="comparison-description">
              Compare current weather conditions in two different cities.
            </p>

            <form
              className="comparison-search"
              onSubmit={(event) => {
                event.preventDefault()
                searchCompareWeather()
              }}
            >
              <input
                value={compareCity}
                onChange={(event) => setCompareCity(event.target.value)}
                placeholder="Enter another city..."
                aria-label="City to compare"
              />
              <button type="submit" disabled={compareLoading}>
                {compareLoading ? 'Comparing...' : 'Compare'}
              </button>
            </form>

            {compareError && (
              <p className="comparison-error" role="alert">{compareError}</p>
            )}

            {compareLoading && (
              <p className="comparison-status">Loading comparison weather...</p>
            )}

            {compareWeather && !compareLoading && (
              <div className="comparison-grid">
                <article className="comparison-card">
                  <p className="comparison-city-label">Main city</p>
                  <h3>{weather.city}, {weather.country}</h3>
                  <span className="comparison-weather-icon">
                    {getWeatherIcon(weather.current_weather.weather_code, weather.current_weather.is_day)}
                  </span>
                  <strong className="comparison-temperature">
                    {convertTemperature(weather.current_weather.temperature_2m)}°{unit}
                  </strong>
                  <p className="comparison-condition">
                    {getWeatherDescription(weather.current_weather.weather_code)}
                  </p>
                  <div className="comparison-details">
                    <span>💧 Humidity: {weather.current_weather.relative_humidity_2m}%</span>
                    <span>💨 Wind: {weather.current_weather.wind_speed_10m} km/h</span>
                  </div>
                </article>

                <article className="comparison-card">
                  <p className="comparison-city-label">Comparison city</p>
                  <h3>{compareWeather.city}, {compareWeather.country}</h3>
                  <span className="comparison-weather-icon">
                    {getWeatherIcon(compareWeather.current_weather.weather_code, compareWeather.current_weather.is_day)}
                  </span>
                  <strong className="comparison-temperature">
                    {convertTemperature(compareWeather.current_weather.temperature_2m)}°{unit}
                  </strong>
                  <p className="comparison-condition">
                    {getWeatherDescription(compareWeather.current_weather.weather_code)}
                  </p>
                  <div className="comparison-details">
                    <span>💧 Humidity: {compareWeather.current_weather.relative_humidity_2m}%</span>
                    <span>💨 Wind: {compareWeather.current_weather.wind_speed_10m} km/h</span>
                  </div>
                </article>
              </div>
            )}
          </div>

          {/* Smart Recommendations */}
          <div className="recommendations-section">
            <p className="eyebrow">PERSONALIZED WEATHER INSIGHTS</p>
            <h2>Smart Recommendations 💡</h2>
            <div className="recommendations-grid">
              {getWeatherRecommendations(weather).map((item, index) => (
                <article className="recommendation-card" key={index}>
                  <span className="recommendation-icon">{item.icon}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.message}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Weekly Weather Highlights */}
          {weather.daily_forecast?.time?.length > 0 && (() => {
            const forecast = weather.daily_forecast
            const maxTemps = forecast.temperature_2m_max
            const minTemps = forecast.temperature_2m_min
            const highestTemp = Math.max(...maxTemps)
            const lowestTemp = Math.min(...minTemps)
            const highestDayIndex = maxTemps.indexOf(highestTemp)
            const lowestDayIndex = minTemps.indexOf(lowestTemp)
            const allTemps = [...maxTemps, ...minTemps]
            const averageTemp = allTemps.reduce((sum, temp) => sum + temp, 0) / allTemps.length

            const rainyCodes = [
              51, 53, 55, 56, 57, 61, 63, 65, 66, 67,
              80, 81, 82, 95, 96, 99,
            ]

            const rainyDays = forecast.weather_code.filter(
              code => rainyCodes.includes(code)
            ).length

            return (
              <div className="highlights-section">
                <p className="eyebrow">WEEKLY WEATHER SUMMARY</p>
                <h2>Weather Highlights 📊</h2>
                <div className="highlights-grid">
                  <article className="highlight-card">
                    <span>🔥</span>
                    <p>Hottest Day</p>
                    <h3>{convertTemperature(highestTemp)}°{unit}</h3>
                    <small>{formatForecastDay(forecast.time[highestDayIndex], highestDayIndex)}</small>
                  </article>
                  <article className="highlight-card">
                    <span>❄️</span>
                    <p>Coldest Day</p>
                    <h3>{convertTemperature(lowestTemp)}°{unit}</h3>
                    <small>{formatForecastDay(forecast.time[lowestDayIndex], lowestDayIndex)}</small>
                  </article>
                  <article className="highlight-card">
                    <span>🌡️</span>
                    <p>Average Temperature</p>
                    <h3>{convertTemperature(averageTemp)}°{unit}</h3>
                    <small>Weekly average</small>
                  </article>
                  <article className="highlight-card">
                    <span>🌧️</span>
                    <p>Rainy Days</p>
                    <h3>{rainyDays} Days</h3>
                    <small>Expected this week</small>
                  </article>
                </div>
              </div>
            )
          })()}

          {/* Weather Alerts */}
          {weather.daily_forecast && (
            <section className="alerts-section">
              <h2>⚠️ Weather Alerts & Warnings</h2>
              <p className="alerts-description">
                Weather updates based on your next 7 days forecast.
              </p>
              <div className="alerts-grid">
                {(() => {
                  const alerts: {
                    icon: string
                    title: string
                    message: string
                    type: string
                  }[] = []

                  const rainyCodes = [
                    51, 53, 55, 56, 57, 61, 63, 65, 66, 67,
                    80, 81, 82, 95, 96, 99,
                  ]

                  weather.daily_forecast.weather_code.forEach((code, index) => {
                    const day = formatForecastDay(weather.daily_forecast.time[index], index)

                    if (rainyCodes.includes(code)) {
                      alerts.push({
                        icon: '🌧️',
                        title: `Rain Alert - ${day}`,
                        message: 'Rain or showers are forecast. Carry an umbrella when going outside.',
                        type: 'rain-alert',
                      })
                    }

                    if (weather.daily_forecast.temperature_2m_max[index] >= 35) {
                      alerts.push({
                        icon: '🔥',
                        title: `Heat Alert - ${day}`,
                        message: 'High temperatures expected. Stay hydrated and avoid prolonged sun exposure.',
                        type: 'heat-alert',
                      })
                    }

                    if (weather.daily_forecast.temperature_2m_min[index] <= 10) {
                      alerts.push({
                        icon: '❄️',
                        title: `Cold Alert - ${day}`,
                        message: 'Low temperatures expected. Wear warm clothes when going outside.',
                        type: 'cold-alert',
                      })
                    }
                  })

                  if (alerts.length === 0) {
                    return (
                      <div className="no-alert-card">
                        <span>✅</span>
                        <div>
                          <h3>No Major Weather Alerts</h3>
                          <p>No notable rain, heat, or cold conditions detected in the next 7 days.</p>
                        </div>
                      </div>
                    )
                  }

                  return alerts.slice(0, 6).map((alert, index) => (
                    <div className={`alert-card ${alert.type}`} key={index}>
                      <span className="alert-icon">{alert.icon}</span>
                      <div>
                        <h3>{alert.title}</h3>
                        <p>{alert.message}</p>
                      </div>
                    </div>
                  ))
                })()}
              </div>
            </section>
          )}

          {/* Weekly Temperature Chart */}
          {weather.daily_forecast?.time?.length > 0 && (
            <div className="temperature-chart-section">
              <p className="eyebrow">TEMPERATURE ANALYSIS</p>
              <h2>Weekly Temperature Trend</h2>
              <p className="chart-description">
                Compare maximum and minimum temperatures for the next 7 days.
              </p>

              {(() => {
                const maxTemps = weather.daily_forecast.temperature_2m_max.map(convertTemperature)
                const minTemps = weather.daily_forecast.temperature_2m_min.map(convertTemperature)
                const allTemps = [...maxTemps, ...minTemps]
                const minValue = Math.min(...allTemps)
                const maxValue = Math.max(...allTemps)
                const range = maxValue - minValue || 1

                const getY = (value: number) => 165 - ((value - minValue) / range) * 120

                const maxPoints = maxTemps
                  .map((value, index) => `${50 + index * 100},${getY(value)}`)
                  .join(' ')

                const minPoints = minTemps
                  .map((value, index) => `${50 + index * 100},${getY(value)}`)
                  .join(' ')

                return (
                  <div className="chart-container">
                    <div className="chart-legend">
                      <span>🔴 Maximum temperature</span>
                      <span>🔵 Minimum temperature</span>
                    </div>

                    <svg
                      viewBox="0 0 700 210"
                      className="temperature-chart"
                      role="img"
                      aria-label="Seven day maximum and minimum temperature chart"
                    >
                      {[40, 80, 120, 160].map((y) => (
                        <line
                          key={y}
                          x1="35"
                          y1={y}
                          x2="665"
                          y2={y}
                          stroke="rgba(255,255,255,0.12)"
                          strokeDasharray="5 5"
                        />
                      ))}

                      <polyline
                        points={maxPoints}
                        fill="none"
                        stroke="#ff7979"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />

                      <polyline
                        points={minPoints}
                        fill="none"
                        stroke="#69a5ff"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />

                      {maxTemps.map((value, index) => (
                        <g key={weather.daily_forecast.time[index]}>
                          <circle cx={50 + index * 100} cy={getY(value)} r="5" fill="#ff7979" />
                          <text
                            x={50 + index * 100}
                            y={getY(value) - 12}
                            fill="#ffffff"
                            fontSize="12"
                            textAnchor="middle"
                          >
                            {value}°
                          </text>
                          <circle
                            cx={50 + index * 100}
                            cy={getY(minTemps[index])}
                            r="5"
                            fill="#69a5ff"
                          />
                          <text
                            x={50 + index * 100}
                            y={getY(minTemps[index]) + 20}
                            fill="#aab8d0"
                            fontSize="12"
                            textAnchor="middle"
                          >
                            {minTemps[index]}°
                          </text>
                          <text
                            x={50 + index * 100}
                            y="200"
                            fill="#aab8d0"
                            fontSize="12"
                            textAnchor="middle"
                          >
                            {formatForecastDay(weather.daily_forecast.time[index], index)}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                )
              })()}
            </div>
          )}

          {/* 7-Day Forecast */}
          {weather.daily_forecast?.time?.length > 0 && (
            <div className="forecast-section">
              <div className="forecast-heading">
                <p className="eyebrow">YOUR WEEK AHEAD</p>
                <h2>7-Day Forecast</h2>
              </div>
              <div className="forecast-grid">
                {weather.daily_forecast.time.map((date, index) => (
                  <article className="forecast-card" key={date}>
                    <p className="forecast-day">
                      {formatForecastDay(date, index)}
                    </p>
                    <span className="forecast-icon">
                      {getWeatherIcon(weather.daily_forecast.weather_code[index], 1)}
                    </span>
                    <p className="forecast-condition">
                      {getWeatherDescription(weather.daily_forecast.weather_code[index])}
                    </p>
                    <div className="forecast-temperatures">
                      <strong>
                        {convertTemperature(weather.daily_forecast.temperature_2m_max[index])}°
                      </strong>
                      <span>
                        {convertTemperature(weather.daily_forecast.temperature_2m_min[index])}°
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          <p className="data-note">
            Weather data provided by Open-Meteo.
          </p>
        </section>
      )}

      {/* Footer */}
      <footer>
        WeatherVerse · Discover your world, one forecast at a time.
      </footer>
    </main>
  )
}

export default App
