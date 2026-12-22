import { useState, useRef, useEffect } from 'react'
import './App.css'
import jsPDF from 'jspdf'
import WeatherMap from './WeatherMap'
import {
  VENNELA_LANGUAGES,
  type VennelaLangCode,
  type ReportInput,
  buildVennelaQueryChunks,
  buildVennelaSpeechChunks,
  extractCityCommand,
  getVennelaIntro,
  isStopCommand,
  matchesWakePhrase,
} from './vennelaI18n'
import Auth from './Auth'
import { supabase } from './supabaseClient'
import type { User } from '@supabase/supabase-js'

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
    sunrise: number[]
    sunset: number[]
    daylight_duration: number[]
    precipitation_sum?: number[]
    precipitation_probability_max?: number[]
  }
  hourly_forecast: {
    time: string[]
    temperature_2m: number[]
    relative_humidity_2m: number[]
    precipitation_probability: number[]
    precipitation?: number[]
    weather_code: number[]
    wind_speed_10m: number[]
  }
  air_quality?: {
    us_aqi?: number
    pm2_5?: number
    pm10?: number
    uv_index?: number
  } | null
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

function formatSunTime(time: string | number, timezone?: string) {
  if (time === undefined || time === null || time === '') return '--'

  if (typeof time === 'number') {
    if (!Number.isFinite(time)) return '--'

    const date = new Date(time * 1000)

    if (Number.isNaN(date.getTime())) return '--'

    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        ...(timezone ? { timeZone: timezone } : {}),
      }).format(date)
    } catch {
      return '--'
    }
  }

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

  const uvIndex = weather.air_quality?.uv_index ?? current.uv_index
  if (uvIndex !== undefined && uvIndex >= 6) {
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

function getAirQualityInfo(aqi?: number) {
  if (aqi === undefined || aqi === null || !Number.isFinite(aqi)) {
    return {
      label: 'Unavailable',
      badgeClass: 'aqi-unknown',
      advice: 'Air quality readings are currently unavailable for this location.',
    }
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      badgeClass: 'aqi-good',
      advice: 'Air quality is clean and poses little or no risk. Great for outdoor activities.',
    }
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      badgeClass: 'aqi-moderate',
      advice: 'Acceptable air quality; unusually sensitive individuals should limit prolonged exertion.',
    }
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive Groups',
      badgeClass: 'aqi-sensitive',
      advice: 'Sensitive groups may experience effects. Reduce prolonged heavy outdoor exertion.',
    }
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      badgeClass: 'aqi-unhealthy',
      advice: 'Everyone may begin to experience health effects. Limit outdoor activities.',
    }
  }
  if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      badgeClass: 'aqi-very-unhealthy',
      advice: 'Health alert: avoid prolonged outdoor exertion and keep windows closed.',
    }
  }
  return {
    label: 'Hazardous',
    badgeClass: 'aqi-hazardous',
    advice: 'Emergency conditions: stay indoors and use air filtration if available.',
  }
}

function getUvLevel(uv?: number) {
  if (uv === undefined || uv === null || !Number.isFinite(uv)) return '--'
  if (uv < 3) return `${uv.toFixed(1)} (Low)`
  if (uv < 6) return `${uv.toFixed(1)} (Moderate)`
  if (uv < 8) return `${uv.toFixed(1)} (High)`
  if (uv < 11) return `${uv.toFixed(1)} (Very High)`
  return `${uv.toFixed(1)} (Extreme)`
}

function getCurrentHourlyIndex(weather: WeatherData): number {
  const hourlyTimes = weather.hourly_forecast?.time ?? []
  if (hourlyTimes.length === 0) return 0

  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: weather.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date())

    const part = (type: string) =>
      parts.find((item) => item.type === type)?.value ?? ''

    const currentHourKey =
      `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:00`
    const index = hourlyTimes.findIndex((time) => time >= currentHourKey)
    return index >= 0 ? index : 0
  } catch {
    return 0
  }
}

function getRainfallPrediction(weather: WeatherData) {
  const hourlyProb = weather.hourly_forecast?.precipitation_probability ?? []
  const hourlyPrecip = weather.hourly_forecast?.precipitation ?? []
  const dailyPrecip = weather.daily_forecast?.precipitation_sum ?? []
  const dailyProb = weather.daily_forecast?.precipitation_probability_max ?? []
  const hourlyStart = getCurrentHourlyIndex(weather)
  const next24Prob = hourlyProb.slice(hourlyStart, hourlyStart + 24)
  const next24Precip = hourlyPrecip.slice(hourlyStart, hourlyStart + 24)

  const next24hPeakProb = next24Prob.length
    ? Math.max(...next24Prob)
    : dailyProb[0] ?? 0
  const next24hTotalMm = next24Precip.reduce((sum, val) => sum + (val || 0), 0)
  const todayMaxProb = dailyProb[0] ?? next24hPeakProb
  const weekTotalMm = dailyPrecip.reduce((sum, val) => sum + (val || 0), 0)

  const rainyCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]
  const rainyDays = weather.daily_forecast?.time?.filter((_, idx) => {
    const sum = dailyPrecip[idx] ?? 0
    const code = weather.daily_forecast.weather_code[idx]
    return sum >= 0.2 || rainyCodes.includes(code)
  }).length ?? 0

  let outlook = 'Dry & Clear'
  let summary = 'Minimal chance of rain over the next 24 hours. Ideal for travel and outdoor plans.'

  if (next24hTotalMm >= 10 || next24hPeakProb >= 75) {
    outlook = 'Heavy Rain Likely'
    summary = `Peak rain probability reaches ${next24hPeakProb}% with ~${next24hTotalMm.toFixed(1)} mm expected in the next 24h. Plan indoor backups.`
  } else if (next24hTotalMm >= 2 || next24hPeakProb >= 45) {
    outlook = 'Moderate Rain Chance'
    summary = `Up to ${next24hPeakProb}% chance of showers (${next24hTotalMm.toFixed(1)} mm in 24h). Keep an umbrella handy.`
  } else if (next24hTotalMm > 0 || next24hPeakProb >= 20) {
    outlook = 'Light Drizzle Possible'
    summary = `Slight chance of light rain (${next24hPeakProb}% peak probability). Mostly manageable outdoors.`
  }

  return {
    outlook,
    summary,
    next24hPeakProb,
    next24hTotalMm: Number(next24hTotalMm.toFixed(1)),
    todayMaxProb,
    weekTotalMm: Number(weekTotalMm.toFixed(1)),
    rainyDays,
  }
}

const REALISTIC_ICONS = {
  air: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Wind%20face/3D/wind_face_3d.png',
    fallback: '🌬️',
  },
  bubbles: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Bubbles/3D/bubbles_3d.png',
    fallback: '🫧',
  },
  fog: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Fog/3D/fog_3d.png',
    fallback: '🌫️',
  },
  sun: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Sun/3D/sun_3d.png',
    fallback: '☀️',
  },
  rain: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Cloud%20with%20rain/3D/cloud_with_rain_3d.png',
    fallback: '🌧️',
  },
  droplet: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Droplet/3D/droplet_3d.png',
    fallback: '💧',
  },
  umbrella: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Umbrella/3D/umbrella_3d.png',
    fallback: '☔',
  },
  calendar: {
    url: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Calendar/3D/calendar_3d.png',
    fallback: '📅',
  },
  shirt: {
    url: '/icons/tshirt.jpg',
    fallback: '👕',
  },
  sweater: {
    url: '/icons/sweater.png',
    fallback: '🧶',
  },
  coat: {
    url: '/icons/windbreaker.jpg',
    fallback: '🧥',
  },
  rainUmbrella: {
    url: '/icons/umbrella.jpg',
    fallback: '☔',
  },
  shoe: {
    url: '/icons/sneakers.jpg',
    fallback: '👟',
  },
  mask: {
    url: '/icons/mask.jpg',
    fallback: '😷',
  },
  cap: {
    url: '/icons/tshirt.jpg',
    fallback: '🧢',
  },
  sunglasses: {
    url: '/icons/sunglasses.jpg',
    fallback: '🕶️',
  },
} as const

type RealisticIconName = keyof typeof REALISTIC_ICONS

function RealisticIcon({
  name,
  className = 'realistic-icon',
}: {
  name: RealisticIconName
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const asset = REALISTIC_ICONS[name]

  if (failed) {
    return <span className={className}>{asset.fallback}</span>
  }

  return (
    <img
      src={asset.url}
      alt=""
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

function getClothingRecommendations(weather: WeatherData) {
  const current = weather.current_weather
  const temp = current.temperature_2m
  const feelsLike = current.apparent_temperature
  const humidity = current.relative_humidity_2m
  const wind = current.wind_speed_10m
  const rainfall = getRainfallPrediction(weather)
  const uv = weather.air_quality?.uv_index ?? 0
  const aqi = weather.air_quality?.us_aqi ?? 0

  const items: { icon: RealisticIconName; category: string; title: string; detail: string }[] = []

  // 1. Primary Outfit
  if (temp >= 30 || feelsLike >= 32) {
    items.push({
      icon: 'shirt',
      category: 'Base Outfit',
      title: 'Light & Breathable',
      detail: 'Wear loose cotton or linen T-shirts and shorts to stay cool in the heat.',
    })
  } else if (temp >= 22) {
    items.push({
      icon: 'shirt',
      category: 'Base Outfit',
      title: 'Casual & Comfortable',
      detail: 'Light shirts, breathable tops, or chinos work great for pleasant temperatures.',
    })
  } else if (temp >= 15) {
    items.push({
      icon: 'sweater',
      category: 'Base Outfit',
      title: 'Light Knit / Layering',
      detail: 'Pair a comfortable knit sweater or light layer with jeans or trousers.',
    })
  } else if (temp >= 8) {
    items.push({
      icon: 'sweater',
      category: 'Base Outfit',
      title: 'Warm Knit Layers',
      detail: 'Wear a warm knit sweater or fleece layer over a base tee.',
    })
  } else {
    items.push({
      icon: 'coat',
      category: 'Base Outfit',
      title: 'Heavy Winter Wear',
      detail: 'Bundle up with thermal innerwear, a warm jacket, scarf, and gloves.',
    })
  }

  // 2. Rain & Wind Protection
  if (rainfall.next24hPeakProb >= 45 || current.precipitation > 0) {
    items.push({
      icon: 'rainUmbrella',
      category: 'Weather Shield',
      title: 'Waterproof Gear',
      detail: 'Carry an umbrella or wear a water-resistant jacket and grip-sole shoes.',
    })
  } else if (wind >= 22) {
    items.push({
      icon: 'coat',
      category: 'Weather Shield',
      title: 'Windbreaker Advisable',
      detail: `Breezy at ${wind} km/h — a fitted windcheater will keep you comfortable.`,
    })
  } else {
    items.push({
      icon: 'shoe',
      category: 'Footwear',
      title: 'Everyday Footwear',
      detail: 'Sneakers or breathable walking shoes are ideal for current dry conditions.',
    })
  }

  // 3. Accessories & Health
  if (aqi > 100) {
    items.push({
      icon: 'mask',
      category: 'Accessories',
      title: 'Protective Mask',
      detail: `AQI is ${Math.round(aqi)} — consider wearing an N95 mask for outdoor commutes.`,
    })
  } else if (uv >= 6) {
    items.push({
      icon: 'sunglasses',
      category: 'Accessories',
      title: 'Sun Protection',
      detail: 'Wear UV-blocking sunglasses, a cap, and apply SPF 30+ sunscreen.',
    })
  } else if (humidity >= 75) {
    items.push({
      icon: 'cap',
      category: 'Comfort Tip',
      title: 'Moisture-Wicking Fabric',
      detail: `High humidity (${humidity}%) — avoid heavy denim and pick quick-dry fabrics.`,
    })
  } else {
    items.push({
      icon: 'sunglasses',
      category: 'Accessories',
      title: 'Light Accessories',
      detail: 'Conditions are balanced — sunglasses for daytime glare are plenty.',
    })
  }

  return items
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
  lastNotifiedCityRef: React.MutableRefObject<string>,
  notificationsEnabled: boolean
) {
  if (
    !notificationsEnabled ||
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
    const [authUser, setAuthUser] = useState<User | null>(null)
    const [authLoading, setAuthLoading] = useState(true)
    console.log('AUTH STATUS:', { authLoading, authUser })

  useEffect(() => {
    let mounted = true

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()

      if (error) {
        console.error('Session check failed:', error.message)
      }

      if (mounted) {
        setAuthUser(data.session?.user ?? null)
        setAuthLoading(false)
      }
    }

    checkSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])
  const [city, setCity] = useState('Bengaluru')
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [locationLoading, setLocationLoading] = useState(false)

  const [compareCity, setCompareCity] = useState('')
  const [compareWeathers, setCompareWeathers] = useState<WeatherData[]>([])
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

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('weatherverse_notifications_enabled') === 'true'
    } catch {
      return false
    }
  })

  const [vennelaStatus, setVennelaStatus] = useState('Vennela is preparing...')
  const [vennelaLang, setVennelaLang] = useState<VennelaLangCode>(() => {
    try {
      const saved = localStorage.getItem('weatherverse_vennela_lang') as VennelaLangCode | null
      return saved && VENNELA_LANGUAGES.some((l) => l.code === saved) ? saved : 'en-IN'
    } catch {
      return 'en-IN'
    }
  })
  const [isSpeaking, setIsSpeaking] = useState(false)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const listeningRef = useRef(false)
  const speakingRef = useRef(false)
  const shouldListenRef = useRef(true)
  const lastTriggerTimeRef = useRef(0)
  const restartAttemptRef = useRef(0)
  const voicesRef = useRef<SpeechSynthesisVoice[]>([])
  const lastNotifiedCityRef = useRef('')
  const weatherRef = useRef<WeatherData | null>(null)
  const unitRef = useRef<'C' | 'F'>('C')
  const vennelaLangRef = useRef<VennelaLangCode>(vennelaLang)
  const notificationsEnabledRef = useRef<boolean>(notificationsEnabled)
  const defaultCoordsRef = useRef<{ latitude: number; longitude: number } | null>(null)

  const searchWeatherRef = useRef<(city: string) => Promise<WeatherData | null>>(
    async () => null
  )
  const startVennelaListeningRef = useRef<() => void>(() => {})

  useEffect(() => {
    weatherRef.current = weather
    unitRef.current = unit
  }, [weather, unit])

  useEffect(() => {
    vennelaLangRef.current = vennelaLang
    try {
      localStorage.setItem('weatherverse_vennela_lang', vennelaLang)
    } catch {
      console.warn('Unable to save Vennela language preference.')
    }
  }, [vennelaLang])

  useEffect(() => {
    notificationsEnabledRef.current = notificationsEnabled
  }, [notificationsEnabled])

  const [recentCities, setRecentCities] = useState<string[]>([])

const userId = authUser?.id
useEffect(() => {
  if (!userId) return

  let cancelled = false

  async function loadSearchHistory() {
    const { data, error } = await supabase
      .from('search_history')
      .select('city_name')
      .eq('user_id', userId)
      .order('searched_at', { ascending: false })
      .limit(20)

    if (error) {
      console.error('Unable to load search history:', error.message)
      return
    }

    if (!cancelled) {
      const uniqueCities = Array.from(
        new Set((data ?? []).map((item) => item.city_name))
      ).slice(0, 5)

      setRecentCities(uniqueCities)
    }
  }

  void loadSearchHistory()

  return () => {
    cancelled = true
  }
}, [userId])


  async function enableWeatherNotifications() {
    // OFF: stop future notifications immediately.
    if (notificationsEnabled) {
      setNotificationsEnabled(false)
      try {
        localStorage.setItem('weatherverse_notifications_enabled', 'false')
      } catch {
        console.warn('Unable to save notification preference.')
      }
      return
    }

    if (!('Notification' in window)) {
      setNotificationPermission('unsupported')
      return
    }

    try {
      const permission =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission

      setNotificationPermission(permission)

      if (permission === 'granted') {
        setNotificationsEnabled(true)
        notificationsEnabledRef.current = true
        try {
          localStorage.setItem('weatherverse_notifications_enabled', 'true')
        } catch {
          console.warn('Unable to save notification preference.')
        }

        if (weatherRef.current) {
          lastNotifiedCityRef.current = ''
          sendWeatherNotification(weatherRef.current, lastNotifiedCityRef, true)
        }
      } else {
        setNotificationsEnabled(false)
        try {
          localStorage.setItem('weatherverse_notifications_enabled', 'false')
        } catch {
          console.warn('Unable to save notification preference.')
        }
      }
    } catch (err) {
      console.error('Unable to enable notifications:', err)
    }
  }

  async function fetchWeatherByCoordinates(
    latitude: number,
    longitude: number,
    options: { saveAsDefault?: boolean; showLocationSpinner?: boolean; forceNotify?: boolean } = {}
  ): Promise<WeatherData | null> {
    const { saveAsDefault = false, showLocationSpinner = false, forceNotify = false } = options

    setLoading(true)
    if (showLocationSpinner) setLocationLoading(true)
    setError('')

    try {
      const response = await fetch(
  `https://weatherverse-django-api.onrender.com/api/current/?latitude=${latitude}&longitude=${longitude}`
)

      const data: WeatherData & { error?: string } = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to fetch location weather.')
      }

      setWeather(data)
      weatherRef.current = data
      setCity(data.city)

      if (saveAsDefault) {
        defaultCoordsRef.current = { latitude, longitude }
        try {
          localStorage.setItem(
            'weatherverse_default_location',
            JSON.stringify({ latitude, longitude })
          )
        } catch {
          console.warn('Unable to save default location.')
        }
      }

      if (
        notificationsEnabledRef.current &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        if (forceNotify) lastNotifiedCityRef.current = ''
        sendWeatherNotification(data, lastNotifiedCityRef, true)
      }

      setRecentCities((previous) => {
        const updatedCities = [
          data.city,
          ...previous.filter(
            (item) => item.toLowerCase() !== data.city.toLowerCase()
          ),
        ].slice(0, 5)

        try {
          localStorage.setItem(
            'weatherverse_recent_cities',
            JSON.stringify(updatedCities)
          )
        } catch {
          console.warn('Unable to save recent city history.')
        }

        return updatedCities
      })

      return data
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to get weather for your location.'
      )
      return null
    } finally {
      setLoading(false)
      if (showLocationSpinner) setLocationLoading(false)
    }
  }

  async function saveSearchHistory(cityName: string) {
  if (!authUser) return

  const { error } = await supabase
    .from('search_history')
    .insert({
      user_id: authUser.id,
      city_name: cityName,
    })

  if (error) {
    console.error('Unable to save search history:', error.message)
  }
}

  async function searchWeather(searchCity = city): Promise<WeatherData | null> {
    const query = searchCity.trim()

    if (!query) {
      setError('Please enter a city name.')
      return null
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
  `https://weatherverse-django-api.onrender.com/api/current/?city=${encodeURIComponent(query)}`
)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to fetch weather.')
      }

      setWeather(data)
      weatherRef.current = data
      setCity(data.city)

      void saveSearchHistory(data.city)

      if (
        notificationsEnabledRef.current &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        sendWeatherNotification(data, lastNotifiedCityRef, true)
      }

      setRecentCities((previous) => {
        const updatedCities = [
          data.city,
          ...previous.filter(
            (item) => item.toLowerCase() !== data.city.toLowerCase()
          ),
        ].slice(0, 5)

        try {
          localStorage.setItem(
            'weatherverse_recent_cities',
            JSON.stringify(updatedCities)
          )
        } catch {
          console.warn('Unable to save recent city history.')
        }

        return updatedCities
      })

      const matchingCity = compareWeathers.some(
        (item) => item.city.toLowerCase() === data.city.toLowerCase()
      )

      if (matchingCity) {
        setCompareWeathers((previous) =>
          previous.filter(
            (item) => item.city.toLowerCase() !== data.city.toLowerCase()
          )
        )

        setCompareError(
          'This city is now your main city and has been removed from comparison.'
        )
      }

      return data
    } catch (err) {
      setWeather(null)
      weatherRef.current = null
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      return null
    } finally {
      setLoading(false)
    }
  }


function useCurrentLocation() {
  if (!navigator.geolocation) {
    setError('Your browser does not support location access.')
    return
  }

  setLoading(true)
  setLocationLoading(true)
  setError('')

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords
      await fetchWeatherByCoordinates(latitude, longitude, {
        saveAsDefault: true,
        showLocationSpinner: true,
      })
    },
    (error) => {
      let message = 'Unable to access your location.'

      if (error.code === 1) {
        message = 'Location permission denied. Please allow location access in your browser.'
      } else if (error.code === 2) {
        message = 'Your current location is unavailable.'
      } else if (error.code === 3) {
        message = 'Location request timed out. Please try again.'
      }

      setError(message)
      setLoading(false)
      setLocationLoading(false)
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    }
  )
}


  const searchCompareWeather = async () => {
      if (!weather) {
    setCompareError('Please search for a main city first.')
    return
  }
  const query = compareCity.trim()

  if (!query) {
    setCompareError('Please enter a city name.')
    return
  }

  if (compareWeathers.length >= 5) {
    setCompareError('You can compare up to 5 additional cities.')
    return
  }

  if (weather.city.toLowerCase() === query.toLowerCase()) {
    setCompareError('This city is already your main city.')
    return
  }

  if (
    compareWeathers.some(
      (item) => item.city.toLowerCase() === query.toLowerCase()
    )
  ) {
    setCompareError('This city is already added.')
    return
  }

  setCompareLoading(true)
  setCompareError('')

  try {
    const response = await fetch(
  `https://weatherverse-django-api.onrender.com/api/current/?city=${encodeURIComponent(query)}`
)

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to fetch city weather.')
    }

    if (
      data.city.toLowerCase() === weather.city.toLowerCase() ||
      compareWeathers.some(
        (item) => item.city.toLowerCase() === data.city.toLowerCase()
      )
    ) {
      throw new Error('This city is already added.')
    }

    setCompareWeathers((previous) => [...previous, data])
    setCompareCity('')
  } catch (error) {
    setCompareError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setCompareLoading(false)
  }
}

  function convertTemperature(value: number) {
    return unit === 'C'
      ? Math.round(value)
      : Math.round((value * 9) / 5 + 32)
  }

  function stopVennelaSpeaking() {
    window.speechSynthesis?.cancel()
    speakingRef.current = false
    setIsSpeaking(false)
    if (shouldListenRef.current) {
      listeningRef.current = false
      startVennelaListening()
    }
  }

  function startVennelaListening(overrideLang?: VennelaLangCode) {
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

    if (listeningRef.current || speakingRef.current || !shouldListenRef.current) return

    const activeLang = overrideLang ?? vennelaLangRef.current
    const recognition = new SpeechRecognitionAPI()
    recognition.lang = activeLang
    recognition.continuous = true
    recognition.interimResults = false

    recognitionRef.current = recognition
    listeningRef.current = true

    recognition.onresult = async (event) => {
      const lastResult = event.results[event.results.length - 1]
      const spokenWords = lastResult?.[0]?.transcript?.trim() || ''
      if (!spokenWords) return

      console.log('Vennela heard:', spokenWords)

      if (isStopCommand(spokenWords) && speakingRef.current) {
        stopVennelaSpeaking()
        return
      }

      if (matchesWakePhrase(spokenWords) && !speakingRef.current) {
        const now = Date.now()
        if (now - lastTriggerTimeRef.current < 2500) return
        lastTriggerTimeRef.current = now

        speakingRef.current = true
        setIsSpeaking(true)
        listeningRef.current = false
        restartAttemptRef.current = 0
        try {
          recognition.stop()
        } catch {
          // ignore if already stopped
        }

        const requestedCity = extractCityCommand(spokenWords)
        const targetLang = vennelaLangRef.current

        if (requestedCity) {
          setVennelaStatus(`Fetching weather for ${requestedCity}...`)
          await searchWeatherRef.current(requestedCity)
        } else {
          setVennelaStatus('Vennela is preparing your weather report...')
        }

        speakVennelaWeather(targetLang, spokenWords)
      }
    }

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return

      console.error('Vennela recognition error:', event.error)

      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        shouldListenRef.current = false
        listeningRef.current = false
        setVennelaStatus('Microphone permission is required. Allow microphone access.')
      } else {
        setVennelaStatus('Reconnecting voice listener...')
      }
    }

    recognition.onend = () => {
      listeningRef.current = false
      if (shouldListenRef.current && !speakingRef.current) {
        const delay = Math.min(250 * Math.pow(2, restartAttemptRef.current), 1500)
        restartAttemptRef.current = Math.min(restartAttemptRef.current + 1, 3)

        window.setTimeout(() => {
          if (!shouldListenRef.current || listeningRef.current || speakingRef.current) return
          startVennelaListening()
        }, delay)
      }
    }

    try {
      recognition.start()
      restartAttemptRef.current = 0
      const langLabel =
        VENNELA_LANGUAGES.find((l) => l.code === activeLang)?.label ?? 'English'
      setVennelaStatus(`Listening (${langLabel})... Say "Hey Vennela!"`)
    } catch (err) {
      listeningRef.current = false
      console.error('Unable to start Vennela:', err)
      setVennelaStatus('Unable to start listening. Please refresh the page.')
    }
  }

  function pickVoiceForLang(lang: VennelaLangCode): SpeechSynthesisVoice | null {
    const voices =
      voicesRef.current.length > 0
        ? voicesRef.current
        : window.speechSynthesis?.getVoices?.() ?? []

    const lowerLang = lang.toLowerCase()
    const prefix = lowerLang.split('-')[0]

    const femaleKeywords = [
      'female', 'woman', 'zira', 'heera', 'priya', 'neerja', 'shruti',
      'vani', 'pallavi', 'kalpana', 'kanya', 'lekha', 'samantha', 'victoria',
      'karen', 'moira', 'tessa', 'aria', 'jenny', 'sonia', 'libby', 'clara',
      'swara', 'ananya', 'aishwarya', 'rekha', 'meera', 'sangeeta', 'chitra',
      'lakshmi', 'sapna', 'kavya', 'hazel', 'monica', 'paulina', 'helena',
      'laura', 'amelie', 'anna', 'katja', 'hedda', 'kyoko', 'haruka',
      'salma', 'mariam', 'rana', 'noor', 'fatima', 'veena',
    ]

    const maleKeywords = [
      'male', 'david', 'mark', 'george', 'daniel', 'ravi', 'prabhat',
      'mohan', 'madhur', 'gagan', 'valluvar', 'raghav', 'sohan', 'aarav',
      'hemant', 'amit', 'rishabh', 'ajay', 'stefan', 'conrad', 'henri',
      'pablo', 'ichiro', 'naayf', 'hamed', 'tarik', 'rishi',
    ]

    const isFemale = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase()
      return femaleKeywords.some((k) => n.includes(k)) && !maleKeywords.some((k) => n.includes(k))
    }

    const isNotMale = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase()
      return !maleKeywords.some((k) => n.includes(k))
    }

    const exactMatches = voices.filter((v) => v.lang.toLowerCase() === lowerLang)
    const prefixMatches = voices.filter(
      (v) =>
        v.lang.toLowerCase().startsWith(`${prefix}-`) ||
        v.lang.toLowerCase().startsWith(prefix)
    )

    return (
      exactMatches.find(isFemale) ||
      prefixMatches.find(isFemale) ||
      exactMatches.find(isNotMale) ||
      prefixMatches.find(isNotMale) ||
      exactMatches[0] ||
      prefixMatches[0] ||
      null
    )
  }

  function speakTextChunks(
    chunks: string[],
    activeLang: VennelaLangCode,
    statusText: string
  ) {
    if (!('speechSynthesis' in window)) {
      speakingRef.current = false
      setIsSpeaking(false)
      setVennelaStatus('Voice output is not supported in this browser.')
      return
    }

    const matchedVoice = pickVoiceForLang(activeLang)
    speakingRef.current = true
    setIsSpeaking(true)
    setVennelaStatus(statusText)

    window.speechSynthesis.cancel()

    let chunkIndex = 0
    const speakNextChunk = () => {
      if (!speakingRef.current || chunkIndex >= chunks.length) {
        speakingRef.current = false
        setIsSpeaking(false)
        listeningRef.current = false
        startVennelaListening(activeLang)
        return
      }

      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex])
      utterance.lang = activeLang
      if (matchedVoice) utterance.voice = matchedVoice
      utterance.rate = 0.98
      utterance.pitch = 1.15

      utterance.onend = () => {
        chunkIndex += 1
        speakNextChunk()
      }

      utterance.onerror = (event) => {
        if (event.error === 'interrupted' || event.error === 'canceled') return
        console.error('Vennela speech error:', event)
        speakingRef.current = false
        setIsSpeaking(false)
        listeningRef.current = false
        setVennelaStatus('Voice response interrupted. Listening again...')
        startVennelaListening(activeLang)
      }

      window.speechSynthesis.speak(utterance)
    }

    speakNextChunk()
  }

  function speakVennelaIntro(lang: VennelaLangCode) {
    listeningRef.current = false
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
    speakVennelaWeather(lang)
  }

  function speakVennelaWeather(
    overrideLang?: VennelaLangCode,
    userTranscript?: string
  ) {
    const currentWeather = weatherRef.current
    const activeLang = overrideLang ?? vennelaLangRef.current

    listeningRef.current = false
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }

    if (!currentWeather) {
      speakTextChunks(
        [getVennelaIntro(activeLang)],
        activeLang,
        'Vennela is preparing...'
      )
      return
    }

    const current = currentWeather.current_weather
    const forecast = currentWeather.daily_forecast
    const hourly = currentWeather.hourly_forecast
    const selectedUnit = unitRef.current
    const rainfall = getRainfallPrediction(currentWeather)

    const hourlyStart = getCurrentHourlyIndex(currentWeather)
    const next24Temps = hourly.temperature_2m.slice(hourlyStart, hourlyStart + 24)
    const next24RainProb = hourly.precipitation_probability.slice(
      hourlyStart,
      hourlyStart + 24
    )

    const dailyForecast = forecast.time.map((date, index) => ({
      day: new Date(`${date}T12:00:00`).toLocaleDateString(activeLang, {
        weekday: 'long',
      }),
      maxTemp: forecast.temperature_2m_max[index],
      minTemp: forecast.temperature_2m_min[index],
      weatherCode: forecast.weather_code[index],
      rainProbability: forecast.precipitation_probability_max?.[index],
    }))

    const reportInput: ReportInput = {
      lang: activeLang,
      city: currentWeather.city,
      country: currentWeather.country,
      temp: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      precipitation: current.precipitation,
      rainProb: rainfall.next24hPeakProb,
      next24hRainMm: rainfall.next24hTotalMm,
      weekRainMm: rainfall.weekTotalMm,
      rainyDays: rainfall.rainyDays,
      weatherCode: current.weather_code,
      aqi: currentWeather.air_quality?.us_aqi,
      uvIndex: currentWeather.air_quality?.uv_index ?? current.uv_index,
      sunrise: forecast.sunrise?.[0] !== undefined
  ? formatSunTime(forecast.sunrise[0], currentWeather.timezone)
  : undefined,

sunset: forecast.sunset?.[0] !== undefined
  ? formatSunTime(forecast.sunset[0], currentWeather.timezone)
  : undefined,
      daylight:
        forecast.daylight_duration?.[0] !== undefined
          ? formatDaylightDuration(forecast.daylight_duration[0])
          : undefined,
      hourlySummary: {
        nextTemp: next24Temps[0] ?? current.temperature_2m,
        peakTemp: next24Temps.length
          ? Math.max(...next24Temps)
          : current.temperature_2m,
        peakRainProb: next24RainProb.length
          ? Math.max(...next24RainProb)
          : rainfall.next24hPeakProb,
      },
      weeklySummary:
        forecast.temperature_2m_max.length > 0 &&
        forecast.temperature_2m_min.length > 0
          ? {
              highTemp: Math.max(...forecast.temperature_2m_max),
              lowTemp: Math.min(...forecast.temperature_2m_min),
            }
          : undefined,
      dailyForecast,
      unit: selectedUnit,
      tomorrow:
        forecast.time.length > 1 &&
        forecast.temperature_2m_max.length > 1 &&
        forecast.temperature_2m_min.length > 1
          ? {
              maxTemp: forecast.temperature_2m_max[1],
              minTemp: forecast.temperature_2m_min[1],
              weatherCode: forecast.weather_code[1],
            }
          : undefined,
    }

    // Always speak the complete report first in the language selected by the user.
    const fullReportChunks = buildVennelaSpeechChunks(reportInput)

    // Preserve the existing focused-answer behavior by adding a specific answer
    // after the full report when the spoken request contains a supported question.
    const queryChunks = userTranscript
      ? buildVennelaQueryChunks(userTranscript, reportInput)
      : []
    const hasSpecificAnswer =
      queryChunks.length > 0 && queryChunks[0] !== fullReportChunks[0]
    const chunks = hasSpecificAnswer
      ? [...fullReportChunks, ...queryChunks]
      : fullReportChunks

    const langLabel =
      VENNELA_LANGUAGES.find((l) => l.code === activeLang)?.label ?? 'English'

    speakTextChunks(chunks, activeLang, `Speaking in ${langLabel}...`)
  }

  // Keep the latest functions available after rendering
  useEffect(() => {
    searchWeatherRef.current = searchWeather
    startVennelaListeningRef.current = startVennelaListening
  })

  // Automatically detect default location, load weather, and start Vennela
  useEffect(() => {
    if (!authUser) return
    let cancelled = false
    shouldListenRef.current = true

    const loadVoices = () => {
      if ('speechSynthesis' in window) {
        voicesRef.current = window.speechSynthesis.getVoices()
      }
    }
    loadVoices()
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices
    }

    async function loadDefaultLocationWeather() {
      const loadSavedOrFallback = async () => {
        try {
          const savedCoords = localStorage.getItem('weatherverse_default_location')
          if (savedCoords) {
            const parsed = JSON.parse(savedCoords) as {
              latitude?: number
              longitude?: number
            }
            if (
              typeof parsed.latitude === 'number' &&
              typeof parsed.longitude === 'number'
            ) {
              await fetchWeatherByCoordinates(parsed.latitude, parsed.longitude, {
                saveAsDefault: true,
              })
              return
            }
          }
        } catch {
          // ignore malformed saved coordinates
        }
        await searchWeatherRef.current('Bengaluru')
      }

      if (navigator.geolocation) {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              if (cancelled) {
                resolve()
                return
              }
              await fetchWeatherByCoordinates(
                position.coords.latitude,
                position.coords.longitude,
                { saveAsDefault: true }
              )
              resolve()
            },
            async () => {
              if (!cancelled) await loadSavedOrFallback()
              resolve()
            },
            {
              enableHighAccuracy: false,
              timeout: 8000,
              maximumAge: 300000,
            }
          )
        })
      } else {
        await loadSavedOrFallback()
      }
    }

    async function activateVennela() {
      await loadDefaultLocationWeather()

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

    // Periodically refresh default-location weather notifications every 15 minutes
    const refreshInterval = window.setInterval(() => {
      if (
        !cancelled &&
        notificationsEnabledRef.current &&
        defaultCoordsRef.current
      ) {
        fetchWeatherByCoordinates(
          defaultCoordsRef.current.latitude,
          defaultCoordsRef.current.longitude,
          { forceNotify: true }
        )
      }
    }, 15 * 60 * 1000)

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        shouldListenRef.current &&
        !listeningRef.current &&
        !speakingRef.current
      ) {
        startVennelaListeningRef.current()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelled = true
      shouldListenRef.current = false
      listeningRef.current = false
      speakingRef.current = false
      window.clearInterval(refreshInterval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      try {
        recognitionRef.current?.stop()
      } catch {
        // ignore cleanup error
      }
      window.speechSynthesis?.cancel()
    }
  }, [authUser])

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
      doc.text(`Sunrise: ${formatSunTime(weather.daily_forecast.sunrise[0], weather.timezone)}`, 14, 146)
      doc.text(`Sunset: ${formatSunTime(weather.daily_forecast.sunset[0], weather.timezone)}`, 14, 155)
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

    if (authLoading) {
    return (
      <main className="auth-page">
        <h2>Loading WeatherVerse...</h2>
      </main>
    )
  }

  if (!authUser) {
    return <Auth onLoginSuccess={() => {}} />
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
          <span>WeatherVerse </span>
          <span className="brand-tagline">Discover your world, one forecast at a time.</span>
        </div>
        <div className="header-actions">
          <span className="live-label">🟢 LIVE WEATHER</span>
          <span className="settings-mark" aria-hidden="true">⚙️</span>
          <button
  type="button"
  onClick={() => supabase.auth.signOut()}
  className="logout-button"
>
  Logout
</button>
        </div>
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
          <button
  type="button"
  className="location-button"
  onClick={useCurrentLocation}
  disabled={loading}
>
  {locationLoading
    ? '📍 Detecting your location...'
    : '📍 Use My Current Location'}
</button>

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
                onClick={async () => {
  if (!authUser) return

  const { error } = await supabase
    .from('search_history')
    .delete()
    .eq('user_id', authUser.id)

  if (error) {
    console.error('Unable to clear search history:', error.message)
    return
  }

  setRecentCities([])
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

        <div className="notification-toggle-row">
          <div className="notification-toggle-copy">
            <strong>{notificationsEnabled ? 'Notifications are ON' : 'Notifications are OFF'}</strong>
            <span>
              {notificationsEnabled
                ? 'You will receive weather updates.'
                : 'Turn them on whenever you want.'}
            </span>
          </div>
          <button
            type="button"
            className={`notification-toggle ${notificationsEnabled ? 'is-on' : ''}`}
            onClick={enableWeatherNotifications}
            disabled={notificationPermission === 'unsupported'}
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label="Toggle weather notifications"
          >
            <span className="notification-toggle-knob" />
          </button>
        </div>

        {notificationsEnabled && notificationPermission === 'granted' && (
          <p className="notification-status">
            ✅ Weather notifications are enabled. Switch OFF anytime.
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
        <div className="vennela-icon">🤖</div>
        <p className="eyebrow">YOUR PERSONAL VOICE ASSISTANT</p>
        <h2>Meet Vennela ✨</h2>
        <p className="vennela-description">
          Say "Hey Vennela" to hear weather, warnings, recommendations &amp;
          tomorrow&apos;s forecast in your language.
        </p>
        <div className="vennela-controls">
          <select
            className="vennela-lang-select"
            aria-label="Vennela voice language"
            value={vennelaLang}
            onChange={(event) => {
              const nextLang = event.target.value as VennelaLangCode
              setVennelaLang(nextLang)
              vennelaLangRef.current = nextLang
              speakVennelaIntro(nextLang)
            }}
          >
            {VENNELA_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label} ({lang.nativeName})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="vennela-action-btn"
            onClick={() => {
              if (isSpeaking) {
                stopVennelaSpeaking()
              } else {
                speakingRef.current = true
                listeningRef.current = false
                try {
                  recognitionRef.current?.stop()
                } catch {
                  // ignore
                }
                speakVennelaWeather(vennelaLang)
              }
            }}
          >
            {isSpeaking ? '⏹ Stop' : '🔊 Speak'}
          </button>
        </div>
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
                  <h3>{formatSunTime(weather.daily_forecast.sunrise[0], weather.timezone)}</h3>
                  <small>Today's sunrise</small>
                </article>
                <article className="sun-time-card">
                  <span className="sun-time-icon">🌇</span>
                  <p>Sunset</p>
                  <h3>{formatSunTime(weather.daily_forecast.sunset[0], weather.timezone)}</h3>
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
    placeholder="Enter city to add..."
    aria-label="City to compare"
    disabled={compareLoading || compareWeathers.length >= 5}
  />

  <button
    type="submit"
    disabled={compareLoading || compareWeathers.length >= 5}
  >
    {compareLoading ? 'Adding...' : '+ Add City'}
  </button>
</form>
            {compareError && (
              <p className="comparison-error" role="alert">{compareError}</p>
            )}

            {compareLoading && (
              <p className="comparison-status">Loading comparison weather...</p>
            )}

            <div className="comparison-grid">
  {/* Main City */}
  <article className="comparison-card">
    <p className="comparison-city-label">Main city</p>

    <h3>{weather.city}, {weather.country}</h3>

    <span className="comparison-weather-icon">
      {getWeatherIcon(
        weather.current_weather.weather_code,
        weather.current_weather.is_day
      )}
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

  {/* Additional Comparison Cities */}
  {compareWeathers.map((cityWeather) => (
    <article className="comparison-card" key={cityWeather.city}>
      <p className="comparison-city-label">Comparison city</p>

      <h3>{cityWeather.city}, {cityWeather.country}</h3>

      <span className="comparison-weather-icon">
        {getWeatherIcon(
          cityWeather.current_weather.weather_code,
          cityWeather.current_weather.is_day
        )}
      </span>

      <strong className="comparison-temperature">
        {convertTemperature(cityWeather.current_weather.temperature_2m)}°{unit}
      </strong>

      <p className="comparison-condition">
        {getWeatherDescription(cityWeather.current_weather.weather_code)}
      </p>

      <div className="comparison-details">
        <span>💧 Humidity: {cityWeather.current_weather.relative_humidity_2m}%</span>
        <span>💨 Wind: {cityWeather.current_weather.wind_speed_10m} km/h</span>
      </div>
    </article>
  ))}
</div>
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

          {/* Air Quality Index */}
          {(() => {
            const aqiData = weather.air_quality
            const aqiValue = aqiData?.us_aqi
            const aqiInfo = getAirQualityInfo(aqiValue)

            return (
              <section className="aqi-section" aria-label="Air Quality Index">
                <div className="aqi-header">
                  <div>
                    <p className="eyebrow">AIR &amp; UV MONITORING</p>
                    <h2 className="realistic-heading">
                      Air Quality Index <RealisticIcon name="air" className="realistic-title-icon" />
                    </h2>
                  </div>
                  <span className={`aqi-badge ${aqiInfo.badgeClass}`}>
                    {aqiValue !== undefined && aqiValue !== null
                      ? `AQI ${Math.round(aqiValue)} · ${aqiInfo.label}`
                      : aqiInfo.label}
                  </span>
                </div>
                <p className="aqi-advice">{aqiInfo.advice}</p>
                <div className="aqi-metrics-grid">
                  <article className="detail-card">
                    <span className="realistic-icon-wrap">
                      <RealisticIcon name="bubbles" />
                    </span>
                    <p>PM2.5</p>
                    <h3>
                      {aqiData?.pm2_5 !== undefined && aqiData?.pm2_5 !== null
                        ? `${aqiData.pm2_5.toFixed(1)} µg/m³`
                        : '--'}
                    </h3>
                  </article>
                  <article className="detail-card">
                    <span className="realistic-icon-wrap">
                      <RealisticIcon name="fog" />
                    </span>
                    <p>PM10</p>
                    <h3>
                      {aqiData?.pm10 !== undefined && aqiData?.pm10 !== null
                        ? `${aqiData.pm10.toFixed(1)} µg/m³`
                        : '--'}
                    </h3>
                  </article>
                  <article className="detail-card">
                    <span className="realistic-icon-wrap">
                      <RealisticIcon name="sun" />
                    </span>
                    <p>UV Index</p>
                    <h3>{getUvLevel(aqiData?.uv_index)}</h3>
                  </article>
                </div>
              </section>
            )
          })()}

          {/* Rainfall Prediction */}
          {(() => {
            const rainfall = getRainfallPrediction(weather)

            return (
              <section className="rainfall-section" aria-label="Rainfall Prediction">
                <div className="rainfall-header">
                  <div>
                    <p className="eyebrow">PRECIPITATION OUTLOOK</p>
                    <h2 className="realistic-heading">
                      Rainfall Prediction <RealisticIcon name="rain" className="realistic-title-icon" />
                    </h2>
                  </div>
                  <span className="rainfall-badge">{rainfall.outlook}</span>
                </div>
                <p className="rainfall-summary">{rainfall.summary}</p>
                <div className="rainfall-metrics-grid">
                  <article className="detail-card">
                    <span className="realistic-icon-wrap">
                      <RealisticIcon name="droplet" />
                    </span>
                    <p>24h Peak Chance</p>
                    <h3>{rainfall.next24hPeakProb}%</h3>
                  </article>
                  <article className="detail-card">
                    <span className="realistic-icon-wrap">
                      <RealisticIcon name="umbrella" />
                    </span>
                    <p>Next 24h Rain</p>
                    <h3>{rainfall.next24hTotalMm} mm</h3>
                  </article>
                  <article className="detail-card">
                    <span className="realistic-icon-wrap">
                      <RealisticIcon name="calendar" />
                    </span>
                    <p>7-Day Total</p>
                    <h3>
                      {rainfall.weekTotalMm} mm ({rainfall.rainyDays}d)
                    </h3>
                  </article>
                </div>
              </section>
            )
          })()}

          {/* Smart Clothing Recommendations */}
          <section className="clothing-section" aria-label="Smart Clothing Recommendations">
            <p className="eyebrow">WHAT TO WEAR TODAY</p>
            <h2 className="realistic-heading">
              Smart Clothing Recommendations <RealisticIcon name="shirt" className="realistic-title-icon" />
            </h2>
            <div className="clothing-grid">
              {getClothingRecommendations(weather).map((item) => (
                <article className="clothing-card" key={item.category}>
                  <span className="clothing-icon">
                    <RealisticIcon name={item.icon} className="realistic-clothing-icon" />
                  </span>
                  <div>
                    <span className="clothing-category">{item.category}</span>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <p className="data-note">
            Weather data provided by Open-Meteo.
          </p>
        </section>
      )}

      {/* Footer */}
      <footer>
        <span>☁️ &nbsp; WeatherVerse · Discover your world, one forecast at a time.</span>
        <span className="footer-motto">❤️ Stay Safe &nbsp; | &nbsp; ⭐ Be Prepared &nbsp; | &nbsp; 🌿 Go Green</span>
      </footer>
    </main>
  )
}

export default App
