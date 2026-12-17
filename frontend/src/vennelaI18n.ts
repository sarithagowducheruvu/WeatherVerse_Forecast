export type VennelaLangCode =
  | 'en-IN'
  | 'te-IN'
  | 'hi-IN'
  | 'kn-IN'
  | 'ta-IN'
  | 'ml-IN'
  | 'mr-IN'
  | 'bn-IN'
  | 'es-ES'
  | 'fr-FR'
  | 'de-DE'
  | 'ja-JP'
  | 'ar-SA'

export const VENNELA_LANGUAGES: {
  code: VennelaLangCode
  label: string
  nativeName: string
}[] = [
  { code: 'en-IN', label: 'English', nativeName: 'English' },
  { code: 'te-IN', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'hi-IN', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'kn-IN', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ta-IN', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'ml-IN', label: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'mr-IN', label: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn-IN', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'es-ES', label: 'Spanish', nativeName: 'Español' },
  { code: 'fr-FR', label: 'French', nativeName: 'Français' },
  { code: 'de-DE', label: 'German', nativeName: 'Deutsch' },
  { code: 'ja-JP', label: 'Japanese', nativeName: '日本語' },
  { code: 'ar-SA', label: 'Arabic', nativeName: 'العربية' },
]

export function detectSpokenLanguage(
  transcript: string,
  currentLang: VennelaLangCode
): VennelaLangCode | null {
  const text = transcript.trim()
  const lower = text.toLowerCase()

  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN'
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN'
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN'
  if (/[\u0900-\u097F]/.test(text)) return currentLang === 'mr-IN' ? 'mr-IN' : 'hi-IN'
  if (/[\u0600-\u06FF]/.test(text)) return 'ar-SA'
  if (/[\u3040-\u30FF\u4E00-\u9FAF]/.test(text)) return 'ja-JP'

  if (/\b(telugu|తెలుగు)\b/.test(lower)) return 'te-IN'
  if (/\b(hindi|हिन्दी)\b/.test(lower)) return 'hi-IN'
  if (/\b(kannada|ಕನ್ನಡ)\b/.test(lower)) return 'kn-IN'
  if (/\b(tamil|தமிழ்)\b/.test(lower)) return 'ta-IN'
  if (/\b(malayalam|മലയാളം)\b/.test(lower)) return 'ml-IN'
  if (/\b(marathi|मराठी)\b/.test(lower)) return 'mr-IN'
  if (/\b(bengali|bangla|বাংলা)\b/.test(lower)) return 'bn-IN'
  if (/\b(spanish|espanol|español)\b/.test(lower)) return 'es-ES'
  if (/\b(french|francais|français)\b/.test(lower)) return 'fr-FR'
  if (/\b(german|deutsch)\b/.test(lower)) return 'de-DE'
  if (/\b(japanese|nihongo)\b/.test(lower)) return 'ja-JP'
  if (/\b(arabic)\b/.test(lower)) return 'ar-SA'
  if (/\b(english)\b/.test(lower)) return 'en-IN'

  return null
}

export function matchesWakePhrase(transcript: string): boolean {
  const lower = transcript.toLowerCase().trim()
  return (
    lower.includes('hey vennela') ||
    lower.includes('hi vennela') ||
    lower.includes('hello vennela') ||
    lower.includes('vennela') ||
    lower.includes('వెన్నెల') ||
    lower.includes('वेन्नेला') ||
    lower.includes('ವೆನ್ನೆಲ') ||
    lower.includes('வென்னெலா')
  )
}

export function isStopCommand(transcript: string): boolean {
  const lower = transcript.toLowerCase().trim()
  return /\b(stop|quiet|silence|cancel|shut up|ఆపు|रुको|ನಿಲ್ಲಿಸು|நிறுத்து)\b/.test(lower)
}

export function extractCityCommand(transcript: string): string | null {
  const cleaned = transcript
    .replace(/hey vennela|hi vennela|hello vennela|vennela/gi, '')
    .trim()

  const match = cleaned.match(
    /(?:weather\s+(?:in|for|at)|check|forecast\s+(?:in|for))\s+([a-zA-Z\s]{2,32})/i
  )
  if (!match?.[1]) return null

  const candidate = match[1]
    .replace(/\b(in telugu|in hindi|in kannada|in tamil|in english|please|now)\b/gi, '')
    .trim()

  return candidate.length >= 2 ? candidate : null
}

export function getVennelaIntro(lang: VennelaLangCode): string {
  const intros: Record<VennelaLangCode, string> = {
    'en-IN':
      "Hello! I'm Vennela, your personal WeatherVerse assistant. I'm ready to help you in English.",
    'te-IN':
      'నమస్కారం! నేను వెన్నెల, మీ వ్యక్తిగత వెదర్‌వర్స్ సహాయకురాలిని. తెలుగులో నేటి వాతావరణ వివరాలు చెప్పడానికి సిద్ధంగా ఉన్నాను.',
    'hi-IN':
      'नमस्ते! मैं वेन्नेला हूँ, आपकी व्यक्तिगत वेदरवर्स सहायक। मैं हिन्दी में आज के मौसम की जानकारी देने के लिए तैयार हूँ।',
    'kn-IN':
      'ನಮಸ್ಕಾರ! ನಾನು ವೆನ್ನೆಲ, ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ವೆದರ್‌ವರ್ಸ್ ಸಹಾಯಕಿ. ಕನ್ನಡದಲ್ಲಿ ಇಂದಿನ ಹವಾಮಾನ ವರದಿ ನೀಡಲು ಸಿದ್ಧಳಿದ್ದೇನೆ.',
    'ta-IN':
      'வணக்கம்! நான் வென்னெலா, உங்கள் தனிப்பட்ட வெதர்வர்ஸ் உதவியாளர். தமிழில் இன்றைய வானிலை அறிக்கையைச் சொல்லத் தயாராக இருக்கிறேன்.',
    'ml-IN':
      'നമസ്കാരം! ഞാൻ വെണ്ണല, നിങ്ങളുടെ വ്യക്തിഗത വെതർവേഴ്സ് സഹായി. മലയാളത്തിൽ ഇന്നത്തെ കാലാവസ്ഥാ വിവരങ്ങൾ നൽകാൻ ഞാൻ തയ്യാറാണ്.',
    'mr-IN':
      'नमस्कार! मी वेन्नेला, तुमची वैयक्तिक वेदरव्हर्स सहाय्यक. मी मराठीत आजचा हवामान अहवाल सांगण्यासाठी तयार आहे.',
    'bn-IN':
      'নমস্কার! আমি ভেন্নেলা, আপনার ব্যক্তিগত ওয়েদারভার্স সহকারী। বাংলায় আজকের আবহাওয়ার খবর জানাতে আমি প্রস্তুত।',
    'es-ES':
      '¡Hola! Soy Vennela, tu asistente personal de WeatherVerse. Estoy lista para ayudarte en español.',
    'fr-FR':
      'Bonjour ! Je suis Vennela, votre assistante personnelle WeatherVerse. Je suis prête à vous aider en français.',
    'de-DE':
      'Hallo! Ich bin Vennela, deine persönliche WeatherVerse-Assistentin. Ich bin bereit, dir auf Deutsch zu helfen.',
    'ja-JP':
      'こんにちは！ウェザーバースのパーソナルアシスタント、ベネラです。日本語で今日の天気をご案内します。',
    'ar-SA':
      'مرحباً! أنا فينيلا، مساعدتك الشخصية في ويذر فيرس. أنا جاهزة لمساعدتك باللغة العربية.',
  }
  return intros[lang]
}

type WeatherTextKey =
  | 'clear'
  | 'partly_cloudy'
  | 'overcast'
  | 'foggy'
  | 'drizzle'
  | 'rainy'
  | 'snowy'
  | 'rain_showers'
  | 'snow_showers'
  | 'thunderstorm'
  | 'unavailable'

export function getWeatherCodeKey(code: number): WeatherTextKey {
  if (code === 0) return 'clear'
  if ([1, 2].includes(code)) return 'partly_cloudy'
  if (code === 3) return 'overcast'
  if ([45, 48].includes(code)) return 'foggy'
  if ([51, 53, 55, 56, 57].includes(code)) return 'drizzle'
  if ([61, 63, 65, 66, 67].includes(code)) return 'rainy'
  if ([71, 73, 75, 77].includes(code)) return 'snowy'
  if ([80, 81, 82].includes(code)) return 'rain_showers'
  if ([85, 86].includes(code)) return 'snow_showers'
  if ([95, 96, 99].includes(code)) return 'thunderstorm'
  return 'unavailable'
}

const CONDITION_TRANSLATIONS: Record<VennelaLangCode, Record<WeatherTextKey, string>> = {
  'en-IN': {
    clear: 'Clear sky',
    partly_cloudy: 'Partly cloudy',
    overcast: 'Overcast',
    foggy: 'Foggy',
    drizzle: 'Drizzle',
    rainy: 'Rainy',
    snowy: 'Snowy',
    rain_showers: 'Rain showers',
    snow_showers: 'Snow showers',
    thunderstorm: 'Thunderstorm',
    unavailable: 'Weather conditions unavailable',
  },
  'te-IN': {
    clear: 'నిర్మలమైన ఆకాశం',
    partly_cloudy: 'పాక్షికంగా మేఘావృతం',
    overcast: 'మేఘావృతం',
    foggy: 'పొగమంచు',
    drizzle: 'జల్లులు',
    rainy: 'వర్షం',
    snowy: 'మంచు',
    rain_showers: 'వర్షపు జల్లులు',
    snow_showers: 'మంచు జల్లులు',
    thunderstorm: 'ఉరుములతో కూడిన వర్షం',
    unavailable: 'వాతావరణ వివరాలు అందుబాటులో లేవు',
  },
  'hi-IN': {
    clear: 'साफ आसमान',
    partly_cloudy: 'आंशिक रूप से बादल',
    overcast: 'घने बादल',
    foggy: 'कोहरा',
    drizzle: 'बूंदाबांदी',
    rainy: 'बारिश',
    snowy: 'बर्फबारी',
    rain_showers: 'बौछारें',
    snow_showers: 'बर्फ की बौछारें',
    thunderstorm: 'आंधी और बिजली',
    unavailable: 'मौसम की जानकारी उपलब्ध नहीं है',
  },
  'kn-IN': {
    clear: 'ಸ್ಪಷ್ಟ ಆಕಾಶ',
    partly_cloudy: 'ಭಾಗಶಃ ಮೋಡ ಕವಿದಿದೆ',
    overcast: 'ಮೋಡ ಕವಿದ ವಾತಾವರಣ',
    foggy: 'ಮಂಜು',
    drizzle: 'ತುಂತುರು ಮಳೆ',
    rainy: 'ಮಳೆ',
    snowy: 'ಹಿಮಪಾತ',
    rain_showers: 'ಮಳೆಯ ಸಿಂಚನ',
    snow_showers: 'ಹಿಮದ ಸಿಂಚನ',
    thunderstorm: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ',
    unavailable: 'ಹವಾಮಾನ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',
  },
  'ta-IN': {
    clear: 'தெளிவான வானம்',
    partly_cloudy: 'பகுதி மேகமூட்டம்',
    overcast: 'மேகமூட்டம்',
    foggy: 'பனிமூட்டம்',
    drizzle: 'தூறல்',
    rainy: 'மழை',
    snowy: 'பனிப்பொழிவு',
    rain_showers: 'மழைத்தூறல்',
    snow_showers: 'பனித்தூறல்',
    thunderstorm: 'இடியுடன் கூடிய மழை',
    unavailable: 'வானிலை தகவல் இல்லை',
  },
  'ml-IN': {
    clear: 'തെളിഞ്ഞ ആകാശം',
    partly_cloudy: 'ഭാഗികമായി മേഘാവൃതം',
    overcast: 'മേഘാവൃതം',
    foggy: 'മൂടൽമഞ്ഞ്',
    drizzle: 'ചാറ്റൽമഴ',
    rainy: 'മഴ',
    snowy: 'മഞ്ഞുവീഴ്ച',
    rain_showers: 'മഴച്ചാറ്റൽ',
    snow_showers: 'മഞ്ഞുവീഴ്ച',
    thunderstorm: 'ഇടിമിന്നലോട് കൂടിയ മഴ',
    unavailable: 'കാലാവസ്ഥാ വിവരം ലഭ്യമല്ല',
  },
  'mr-IN': {
    clear: 'स्वच्छ आकाश',
    partly_cloudy: 'अंशतः ढगाळ',
    overcast: 'ढगाळ वातावरण',
    foggy: 'धुके',
    drizzle: 'रिमझिम पाऊस',
    rainy: 'पाऊस',
    snowy: 'हिमवर्षाव',
    rain_showers: 'पावसाच्या सरी',
    snow_showers: 'हिम सरी',
    thunderstorm: 'वादळी पाऊस',
    unavailable: 'हवामान माहिती उपलब्ध नाही',
  },
  'bn-IN': {
    clear: 'পরিষ্কার আকাশ',
    partly_cloudy: 'আংশিক মেঘলা',
    overcast: 'মেঘলা আকাশ',
    foggy: 'কুয়াশা',
    drizzle: 'গুঁড়ি গুঁড়ি বৃষ্টি',
    rainy: 'বৃষ্টি',
    snowy: 'তুষারপাত',
    rain_showers: 'বৃষ্টির ঝাপটা',
    snow_showers: 'তুষার ঝাপটা',
    thunderstorm: 'বজ্রসহ বৃষ্টি',
    unavailable: 'আবহাওয়ার তথ্য নেই',
  },
  'es-ES': {
    clear: 'Cielo despejado',
    partly_cloudy: 'Parcialmente nublado',
    overcast: 'Nublado',
    foggy: 'Niebla',
    drizzle: 'Llovizna',
    rainy: 'Lluvioso',
    snowy: 'Nevado',
    rain_showers: 'Chubascos',
    snow_showers: 'Chubascos de nieve',
    thunderstorm: 'Tormenta eléctrica',
    unavailable: 'Condiciones no disponibles',
  },
  'fr-FR': {
    clear: 'Ciel dégagé',
    partly_cloudy: 'Partiellement nuageux',
    overcast: 'Couvert',
    foggy: 'Brouillard',
    drizzle: 'Bruine',
    rainy: 'Pluvieux',
    snowy: 'Neigeux',
    rain_showers: 'Averses',
    snow_showers: 'Averses de neige',
    thunderstorm: 'Orage',
    unavailable: 'Conditions indisponibles',
  },
  'de-DE': {
    clear: 'Klarer Himmel',
    partly_cloudy: 'Teilweise bewölkt',
    overcast: 'Bedeckt',
    foggy: 'Neblig',
    drizzle: 'Nieselregen',
    rainy: 'Regnerisch',
    snowy: 'Schneefall',
    rain_showers: 'Regenschauer',
    snow_showers: 'Schneeschauer',
    thunderstorm: 'Gewitter',
    unavailable: 'Wetterdaten nicht verfügbar',
  },
  'ja-JP': {
    clear: '快晴',
    partly_cloudy: '晴れ時々曇り',
    overcast: '曇り',
    foggy: '霧',
    drizzle: '霧雨',
    rainy: '雨',
    snowy: '雪',
    rain_showers: 'にわか雨',
    snow_showers: 'にわか雪',
    thunderstorm: '雷雨',
    unavailable: '天気情報なし',
  },
  'ar-SA': {
    clear: 'سماء صافية',
    partly_cloudy: 'غائم جزئياً',
    overcast: 'غائم',
    foggy: 'ضباب',
    drizzle: 'رذاذ',
    rainy: 'ممطر',
    snowy: 'مثلج',
    rain_showers: 'زخات مطر',
    snow_showers: 'زخات ثلج',
    thunderstorm: 'عاصفة رعدية',
    unavailable: 'بيانات الطقس غير متوفرة',
  },
}

export interface ReportInput {
  lang: VennelaLangCode
  city: string
  country: string
  temp: number
  feelsLike: number
  humidity: number
  windSpeed: number
  precipitation: number
  rainProb: number
  next24hRainMm: number
  weekRainMm: number
  rainyDays: number
  weatherCode: number
  aqi?: number
  uvIndex?: number
  sunrise?: string
  sunset?: string
  daylight?: string
  hourlySummary?: {
    nextTemp: number
    peakTemp: number
    peakRainProb: number
  }
  weeklySummary?: {
    highTemp: number
    lowTemp: number
  }
  dailyForecast?: {
    day: string
    maxTemp: number
    minTemp: number
    weatherCode: number
    rainProbability?: number
  }[]
  unit: 'C' | 'F'
  tomorrow?: {
    maxTemp: number
    minTemp: number
    weatherCode: number
  }
}

interface LocalizedPhrases {
  unitWord: string
  noWarning: string
  rainWarn: string
  heatWarn: string
  coldWarn: string
  windWarn: string
  rainTip: string
  heatTip: string
  coldTip: string
  normalTip: string
  clothingHot: string
  clothingCool: string
  clothingMild: string
  clothingRain: string
}

function getLocalizedPhrases(lang: VennelaLangCode, unit: 'C' | 'F'): LocalizedPhrases {
  switch (lang) {
    case 'te-IN':
      return {
        unitWord: unit === 'C' ? 'డిగ్రీల సెల్సియస్' : 'డిగ్రీల ఫారెన్‌హీట్',
        noWarning: 'నేటి వాతావరణంలో ఎటువంటి ప్రమాదకరమైన హెచ్చరికలు లేవు.',
        rainWarn: 'వర్షం పడే అవకాశం ఉంది, బయటకు వెళ్లేటప్పుడు గొడుగు తీసుకెళ్లండి.',
        heatWarn: 'ఎండ తీవ్రత ఎక్కువగా ఉంది, నీరు ఎక్కువగా తాగండి.',
        coldWarn: 'చలి ఎక్కువగా ఉంది, వెచ్చని దుస్తులు ధరించండి.',
        windWarn: 'బలమైన గాలులు వీస్తున్నాయి, జాగ్రత్తగా ఉండండి.',
        rainTip: 'వర్షం నుండి రక్షణకు గొడుగు లేదా రెయిన్ కోట్ సిద్ధంగా ఉంచండి.',
        heatTip: 'వడదెబ్బ తగలకుండా నీడలో ఉండండి.',
        coldTip: 'చలి నుండి రక్షణకు స్వెటర్ లేదా జాకెట్ ధరించండి.',
        normalTip: 'నేటి వాతావరణం ఆహ్లాదకరంగా ఉంది.',
        clothingHot: 'తేలికపాటి కాటన్ దుస్తులు ధరించడం మంచిది.',
        clothingCool: 'చల్లని వాతావరణానికి స్వెటర్ లేదా జాకెట్ ధరించండి.',
        clothingMild: 'సౌకర్యవంతమైన సాధారణ దుస్తులు సరిపోతాయి.',
        clothingRain: 'వర్షం అవకాశం ఉన్నందున గొడుగు తప్పకుండా తీసుకెళ్లండి.',
      }
    case 'hi-IN':
      return {
        unitWord: unit === 'C' ? 'डिग्री सेल्सियस' : 'डिग्री फ़ारेनहाइट',
        noWarning: 'आज के मौसम में कोई बड़ी चेतावनी नहीं है।',
        rainWarn: 'बारिश की संभावना है, बाहर जाते समय छाता साथ रखें।',
        heatWarn: 'तेज़ गर्मी है, पर्याप्त पानी पिएं और धूप से बचें।',
        coldWarn: 'ठंड अधिक है, गर्म कपड़े पहनें।',
        windWarn: 'तेज़ हवाएं चल रही हैं, सावधानी बरतें।',
        rainTip: 'बारिश से बचने के लिए छाता या रेनकोट साथ रखें।',
        heatTip: 'हाइड्रेटेड रहें और हल्के कपड़े पहनें।',
        coldTip: 'ठंड से बचने के लिए स्वेटर या जैकेट पहनें।',
        normalTip: 'आज का मौसम सुहावना और आरामदायक है।',
        clothingHot: 'हल्के और सूती कपड़े पहनें।',
        clothingCool: 'गर्म स्वेटर या जैकेट पहनना बेहतर रहेगा।',
        clothingMild: 'आरामदायक कैज़ुअल कपड़े पहनें।',
        clothingRain: 'बारिश के कारण छाता और वाटरप्रूफ जूते साथ रखें।',
      }
    case 'kn-IN':
      return {
        unitWord: unit === 'C' ? 'ಡಿಗ್ರಿ ಸೆಲ್ಸಿಯಸ್' : 'ಡಿಗ್ರಿ ಫ್ಯಾರನ್‌ಹೀಟ್',
        noWarning: 'ಇಂದಿನ ಹವಾಮಾನದಲ್ಲಿ ಯಾವುದೇ ಪ್ರಮುಖ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ.',
        rainWarn: 'ಮಳೆಯ ಸಾಧ್ಯತೆ ಇದೆ, ಹೊರಗೆ ಹೋಗುವಾಗ ಛತ್ರಿ ತೆಗೆದುಕೊಂಡು ಹೋಗಿ.',
        heatWarn: 'ಬಿಸಿಲು ಹೆಚ್ಚಾಗಿದೆ, ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ.',
        coldWarn: 'ಚಳಿ ಹೆಚ್ಚಾಗಿದೆ, ಬೆಚ್ಚಗಿನ ಬಟ್ಟೆ ಧರಿಸಿ.',
        windWarn: 'ಬಲವಾದ ಗಾಳಿ ಬೀಸುತ್ತಿದೆ, ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ.',
        rainTip: 'ಮಳೆಯಿಂದ ರಕ್ಷಣೆಗಾಗಿ ಛತ್ರಿ ಕೊಂಡೊಯ್ಯಿರಿ.',
        heatTip: 'ದೇಹವನ್ನು ತಂಪಾಗಿರಿಸಿಕೊಳ್ಳಿ ಮತ್ತು ನೀರು ಕುಡಿಯಿರಿ.',
        coldTip: 'ಚಳಿಗಾಗಿ ಸ್ವೆಟರ್ ಅಥವಾ ಜಾಕೆಟ್ ಧರಿಸಿ.',
        normalTip: 'ಇಂದಿನ ಹವಾಮಾನ ಆಹ್ಲಾದಕರವಾಗಿದೆ.',
        clothingHot: 'ಹಗುರವಾದ ಹತ್ತಿ ಬಟ್ಟೆಗಳನ್ನು ಧರಿಸಿ.',
        clothingCool: 'ಸ್ವೆಟರ್ ಅಥವಾ ಜಾಕೆಟ್ ಧರಿಸುವುದು ಉತ್ತಮ.',
        clothingMild: 'ಸಾಮಾನ್ಯ ಆರಾಮದಾಯಕ ಬಟ್ಟೆಗಳು ಸೂಕ್ತವಾಗಿವೆ.',
        clothingRain: 'ಮಳೆ ಸಾಧ್ಯತೆ ಇರುವುದರಿಂದ ಛತ್ರಿ ಕೊಂಡೊಯ್ಯಿರಿ.',
      }
    case 'ta-IN':
      return {
        unitWord: unit === 'C' ? 'டிகிரி செல்சியஸ்' : 'டிகிரி பாரன்ஹீட்',
        noWarning: 'இன்றைய வானிலையில் பெரிய எச்சரிக்கைகள் எதுவும் இல்லை.',
        rainWarn: 'மழை பெய்ய வாய்ப்புள்ளது, வெளியே செல்லும்போது குடை எடுத்துச் செல்லுங்கள்.',
        heatWarn: 'வெயில் அதிகமாக உள்ளது, நிறைய தண்ணீர் குடியுங்கள்.',
        coldWarn: 'குளிர் அதிகமாக உள்ளது, கதகதப்பான உடை அணியுங்கள்.',
        windWarn: 'பலத்த காற்று வீசுகிறது, கவனமாக இருங்கள்.',
        rainTip: 'மழையிலிருந்து பாதுகாக்க குடை அல்லது மழைக்கோட் வைத்திருங்கள்.',
        heatTip: 'நீர்ச்சத்துடன் இருங்கள் மற்றும் நிழலில் செல்லுங்கள்.',
        coldTip: 'குளிர்கால உடை அல்லது ஸ்வெட்டர் அணியுங்கள்.',
        normalTip: 'இன்றைய வானிலை மிகவும் இனிமையாக உள்ளது.',
        clothingHot: 'லேசான பருத்தி ஆடைகளை அணியுங்கள்.',
        clothingCool: 'ஸ்வெட்டர் அல்லது ஜாக்கெட் அணிவது நல்லது.',
        clothingMild: 'சாதாரண வசதியான ஆடைகள் போதுமானது.',
        clothingRain: 'மழை வாய்ப்பு உள்ளதால் குடை எடுத்துச் செல்லுங்கள்.',
      }
    case 'ml-IN':
      return {
        unitWord: unit === 'C' ? 'ഡിഗ്രി സെൽഷ്യസ്' : 'ഡിഗ്രി ഫാരൻഹീറ്റ്',
        noWarning: 'ഇന്നത്തെ കാലാവസ്ഥയിൽ പ്രധാന മുന്നറിയിപ്പുകളൊന്നുമില്ല.',
        rainWarn: 'മഴയ്ക്ക് സാധ്യതയുണ്ട്, പുറത്തുപോകുമ്പോൾ കുട കരുതുക.',
        heatWarn: 'ചൂട് കൂടുതലാണ്, ധാരാളം വെള്ളം കുടിക്കുക.',
        coldWarn: 'തണുപ്പ് കൂടുതലാണ്, ചൂടുള്ള വസ്ത്രങ്ങൾ ധരിക്കുക.',
        windWarn: 'ശക്തമായ കാറ്റുണ്ട്, ജാഗ്രത പാലിക്കുക.',
        rainTip: 'മഴയിൽ നിന്ന് രക്ഷനേടാൻ കുട കരുതുക.',
        heatTip: 'വെള്ളം കുടിച്ച് ശരീരം തണുപ്പിക്കുക.',
        coldTip: 'സ്വെറ്ററോ ജാക്കറ്റോ ധരിക്കുക.',
        normalTip: 'ഇന്നത്തെ കാലാവസ്ഥ സുഖകരമാണ്.',
        clothingHot: 'ലഘുവായ കോട്ടൺ വസ്ത്രങ്ങൾ ധരിക്കുക.',
        clothingCool: 'സ്വെറ്റർ അല്ലെങ്കിൽ ജാക്കറ്റ് ധരിക്കുക.',
        clothingMild: 'സാധാരണ സുഖപ്രദമായ വസ്ത്രങ്ങൾ ധരിക്കാം.',
        clothingRain: 'മഴയുള്ളതിനാൽ കുടയും റെയിൻകോട്ടും കരുതുക.',
      }
    case 'mr-IN':
      return {
        unitWord: unit === 'C' ? 'अंश सेल्सिअस' : 'अंश फॅरेनहाइट',
        noWarning: 'आजच्या हवामानात कोणतेही मोठे इशारे नाहीत.',
        rainWarn: 'पावसाची शक्यता आहे, बाहेर जाताना छत्री सोबत ठेवा.',
        heatWarn: 'उष्णता जास्त आहे, भरपूर पाणी प्या.',
        coldWarn: 'थंडी जास्त आहे, उबदार कपडे घाला.',
        windWarn: 'जोरदार वारे वाहत आहेत, काळजी घ्या.',
        rainTip: 'पावसापासून बचावासाठी छत्री सोबत ठेवा.',
        heatTip: 'उन्हापासून बचाव करा आणि पाणी प्या.',
        coldTip: 'थंडीसाठी स्वेटर किंवा जॅकेट घाला.',
        normalTip: 'आजचे हवामान आल्हाददायक आहे.',
        clothingHot: 'हलके सुती कपडे घाला.',
        clothingCool: 'स्वेटर किंवा जॅकेट घालणे योग्य राहील.',
        clothingMild: 'आरामदायी दैनंदिन कपडे पुरेसे आहेत.',
        clothingRain: 'पावसामुळे छत्री सोबत ठेवा.',
      }
    case 'bn-IN':
      return {
        unitWord: unit === 'C' ? 'ডিগ্রি সেলসিয়াস' : 'ডিগ্রি ফারেনহাইট',
        noWarning: 'আজকের আবহাওয়ায় কোনো বড় সতর্কতা নেই।',
        rainWarn: 'বৃষ্টির সম্ভাবনা রয়েছে, বাইরে গেলে ছাতা সাথে রাখুন।',
        heatWarn: 'তাপমাত্রা বেশি, প্রচুর পানি পান করুন।',
        coldWarn: 'ঠান্ডা বেশি, গরম কাপড় পরুন।',
        windWarn: 'জোরালো বাতাস বইছে, সাবধানে থাকুন।',
        rainTip: 'বৃষ্টির জন্য ছাতা সাথে রাখুন।',
        heatTip: 'রোদ এড়িয়ে চলুন এবং পানি পান করুন।',
        coldTip: 'শীতের জন্য সোয়েটার বা জ্যাকেট পরুন।',
        normalTip: 'আজকের আবহাওয়া বেশ আরামদায়ক।',
        clothingHot: 'হালকা সুতির পোশাক পরুন।',
        clothingCool: 'সোয়েটার বা জ্যাকেট পরা ভালো।',
        clothingMild: 'আরামদায়ক সাধারণ পোশাক পরুন।',
        clothingRain: 'বৃষ্টির সম্ভাবনা থাকায় ছাতা নিন।',
      }
    case 'es-ES':
      return {
        unitWord: unit === 'C' ? 'grados Celsius' : 'grados Fahrenheit',
        noWarning: 'No hay alertas meteorológicas importantes para hoy.',
        rainWarn: 'Se espera lluvia; lleva paraguas si sales.',
        heatWarn: 'Temperatura alta; mantente hidratado.',
        coldWarn: 'Hace frío; usa ropa abrigada.',
        windWarn: 'Vientos fuertes; ten precaución al aire libre.',
        rainTip: 'Lleva un paraguas o impermeable.',
        heatTip: 'Bebe agua con frecuencia.',
        coldTip: 'Usa suéter o abrigo.',
        normalTip: 'El clima de hoy es muy agradable.',
        clothingHot: 'Usa ropa ligera y transpirable.',
        clothingCool: 'Usa un suéter o chaqueta abrigada.',
        clothingMild: 'Ropa cómoda y casual es ideal.',
        clothingRain: 'Lleva paraguas y calzado impermeable.',
      }
    case 'fr-FR':
      return {
        unitWord: unit === 'C' ? 'degrés Celsius' : 'degrés Fahrenheit',
        noWarning: 'Aucune alerte météo majeure pour aujourd’hui.',
        rainWarn: 'Pluie probable ; prenez un parapluie.',
        heatWarn: 'Forte chaleur ; hydratez-vous régulièrement.',
        coldWarn: 'Temps froid ; portez des vêtements chauds.',
        windWarn: 'Vents forts ; soyez prudent dehors.',
        rainTip: 'Gardez un parapluie à portée de main.',
        heatTip: 'Buvez beaucoup d’eau.',
        coldTip: 'Portez un pull ou un manteau.',
        normalTip: 'Les conditions d’aujourd’hui sont agréables.',
        clothingHot: 'Portez des vêtements légers en coton.',
        clothingCool: 'Portez un pull ou une veste chaude.',
        clothingMild: 'Une tenue décontractée est idéale.',
        clothingRain: 'Prenez un parapluie ou un imperméable.',
      }
    case 'de-DE':
      return {
        unitWord: unit === 'C' ? 'Grad Celsius' : 'Grad Fahrenheit',
        noWarning: 'Für heute liegen keine größeren Wetterwarnungen vor.',
        rainWarn: 'Regen möglich; nimm einen Regenschirm mit.',
        heatWarn: 'Hohe Temperaturen; trinke ausreichend Wasser.',
        coldWarn: 'Kaltes Wetter; zieh dich warm an.',
        windWarn: 'Starker Wind; sei draußen vorsichtig.',
        rainTip: 'Nimm einen Regenschirm mit.',
        heatTip: 'Bleib hydriert und meide direkte Sonne.',
        coldTip: 'Trage einen Pullover oder eine Jacke.',
        normalTip: 'Das heutige Wetter ist angenehm.',
        clothingHot: 'Trage leichte, atmungsaktive Kleidung.',
        clothingCool: 'Ein Pullover oder eine Jacke ist empfehlenswert.',
        clothingMild: 'Bequeme Alltagskleidung passt perfekt.',
        clothingRain: 'Nimm einen Regenschirm mit.',
      }
    case 'ja-JP':
      return {
        unitWord: unit === 'C' ? '度' : '華氏度',
        noWarning: '本日の大きな気象警報はありません。',
        rainWarn: '雨の可能性があります。傘をお持ちください。',
        heatWarn: '気温が高いです。こまめに水分補給をしてください。',
        coldWarn: '寒いです。暖かい服装でお出かけください。',
        windWarn: '風が強いです。外出時はご注意ください。',
        rainTip: '傘やレインコートをご準備ください。',
        heatTip: '水分補給を心がけましょう。',
        coldTip: 'セーターやジャケットを着用してください。',
        normalTip: '本日は過ごしやすい天気です。',
        clothingHot: '通気性の良い軽い服装がおすすめです。',
        clothingCool: 'セーターや上着がおすすめです。',
        clothingMild: '快適な普段着で問題ありません。',
        clothingRain: '傘を忘れずにお持ちください。',
      }
    case 'ar-SA':
      return {
        unitWord: unit === 'C' ? 'درجة مئوية' : 'درجة فهرنهايت',
        noWarning: 'لا توجد تنبيهات جوية خطيرة لهذا اليوم.',
        rainWarn: 'توجد فرصة لهطول الأمطار، يُنصح بحمل مظلة.',
        heatWarn: 'درجات الحرارة مرتفعة، اشرب الكثير من الماء.',
        coldWarn: 'الطقس بارد، ارتدِ ملابس دافئة.',
        windWarn: 'رياح قوية، يرجى توخي الحذر.',
        rainTip: 'احمل مظلة عند الخروج.',
        heatTip: 'حافظ على ترطيب جسمك.',
        coldTip: 'ارتدِ سترة دافئة.',
        normalTip: 'طقس اليوم معتدل ومناسب للأنشطة.',
        clothingHot: 'ارتدِ ملابس قطنية خفيفة.',
        clothingCool: 'ارتدِ سترة أو معطفاً دافئاً.',
        clothingMild: 'الملابس اليومية المريحة مناسبة.',
        clothingRain: 'احمل مظلة للحماية من المطر.',
      }
    case 'en-IN':
    default:
      return {
        unitWord: unit === 'C' ? 'degrees Celsius' : 'degrees Fahrenheit',
        noWarning: 'No major weather warnings were detected for today.',
        rainWarn: 'Rain is expected today, so carry an umbrella when heading out.',
        heatWarn: 'High temperatures today, stay hydrated and avoid direct sun.',
        coldWarn: 'Cold temperatures today, wear warm layers outdoors.',
        windWarn: 'Strong winds are reported today, take care outdoors.',
        rainTip: 'Carry an umbrella or waterproof jacket.',
        heatTip: 'Drink water regularly and stay cool.',
        coldTip: 'Wear a warm sweater or jacket.',
        normalTip: 'Today looks comfortable for regular outdoor activities.',
        clothingHot: 'Wear light, breathable cotton or linen clothing.',
        clothingCool: 'A warm knit sweater or jacket is recommended today.',
        clothingMild: 'Comfortable casual wear is ideal for today.',
        clothingRain: 'Carry an umbrella and wear water-resistant footwear.',
      }
  }
}

function getLocalizedClothingText(input: ReportInput, phrases: LocalizedPhrases): string {
  const base =
    input.temp >= 28
      ? phrases.clothingHot
      : input.temp < 18
        ? phrases.clothingCool
        : phrases.clothingMild
  return input.rainProb >= 45 || input.precipitation > 0
    ? `${base} ${phrases.clothingRain}`
    : base
}

interface FullLangTemplates {
  unitWord: string
  intro: (city: string, country: string) => string
  current: (
    t: number,
    unitWord: string,
    condition: string,
    fl: number,
    humidity: number,
    windSpeed: number,
    precipitation: number
  ) => string
  warningsHeader: string
  noWarnings: string
  warnThunderstorm: string
  warnRain: string
  warnHeat: string
  warnCold: string
  warnWind: string
  recsHeader: string
  recThunderstorm: string
  recUmbrella: (rainProb: number) => string
  recHydrate: string
  recWarmClothes: string
  recHighHumidity: string
  recLowHumidity: string
  recWindy: string
  recUv: string
  recEnjoy: string
  sunriseSunset: (sunrise: string, sunset: string, daylight: string) => string
  hourlyForecast: (nextTemp: number, peakTemp: number, peakRainProb: number, unitWord: string) => string
  rainfallPrediction: (peakProb: number, next24hMm: number, weekMm: number, rainyDays: number) => string
  aqiAndUv: (aqi: number | undefined, uv: number | undefined) => string
  weeklyForecast: (highTemp: number, lowTemp: number, unitWord: string) => string
  clothingPrefix: string
  clothingHot: string
  clothingCool: string
  clothingMild: string
  clothingRain: string
  tomorrow: (
    tMax: number,
    tMin: number,
    unitWord: string,
    tomorrowCondition: string
  ) => string
  closing: string
}

function getFullLangTemplates(
  lang: VennelaLangCode,
  unit: 'C' | 'F'
): FullLangTemplates {
  switch (lang) {
    case 'te-IN':
      return {
        unitWord: unit === 'C' ? 'డిగ్రీల సెల్సియస్' : 'డిగ్రీల ఫారెన్‌హీట్',
        intro: (city, country) =>
          `నమస్కారం! నేను వెన్నెల, మీ వ్యక్తిగత వెదర్‌వర్స్ సహాయకురాలిని. ఇది ${city}, ${country} కోసం నేటి పూర్తి వాతావరణ నివేదిక.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `ప్రస్తుత ఉష్ణోగ్రత ${t} ${u}. వాతావరణ పరిస్థితి ${cond}. అనుభూతి ఉష్ణోగ్రత ${fl} ${u}. తేమ ${hum} శాతం. గాలి వేగం గంటకు ${wind} కిలోమీటర్లు. వర్షపాతం ${precip} మిల్లీమీటర్లు.`,
        warningsHeader: 'వాతావరణ హెచ్చరికలు:',
        noWarnings: 'నేటి వాతావరణంలో ఎటువంటి ప్రధాన హెచ్చరికలు గుర్తించబడలేదు.',
        warnThunderstorm: 'ప్రస్తుతం ఉరుములతో కూడిన గాలివాన పరిస్థితులు ఉన్నాయి. లోపలే సురక్షితంగా ఉండండి.',
        warnRain: 'వర్షం పడే అవకాశం ఉంది. బయటకు వెళ్లేటప్పుడు గొడుగు తీసుకెళ్లండి.',
        warnHeat: 'అధిక ఉష్ణోగ్రత ఉంది! నీరు ఎక్కువగా తాగండి మరియు ఎండలో ఎక్కువ సమయం ఉండకండి.',
        warnCold: 'చాలా తక్కువ ఉష్ణోగ్రత ఉంది. వెచ్చని దుస్తులు ధరించండి.',
        warnWind: 'బలమైన గాలులు వీస్తున్నాయి. బయట జాగ్రత్తగా ఉండండి.',
        recsHeader: 'స్మార్ట్ సూచనలు:',
        recThunderstorm: 'ఉరుముల హెచ్చరిక. ఉరుములతో కూడిన వర్షంలో బయటి పనులు మానుకోండి.',
        recUmbrella: (p) =>
          `గొడుగు తీసుకెళ్లండి. రాబోయే గంటల్లో వర్షం పడే అవకాశం ${p} శాతం ఉంది.`,
        recHydrate: 'నీరు ఎక్కువగా తాగండి. బయట వేడిగా ఉంది, నేరుగా ఎండలో ఎక్కువసేపు ఉండకండి.',
        recWarmClothes: 'వెచ్చని దుస్తులు ధరించండి. ఉష్ణోగ్రత తక్కువగా ఉంది, జాకెట్ ధరించండి.',
        recHighHumidity: 'అధిక తేమ. తేలికపాటి గాలి తగిలే దుస్తులు ధరించండి.',
        recLowHumidity: 'తక్కువ తేమ. గాలి పొడిగా ఉంది, తగినంత నీరు తాగండి.',
        recWindy: 'గాలులు ఎక్కువగా ఉన్నాయి. చెట్లు మరియు వదులుగా ఉన్న వస్తువుల దగ్గర జాగ్రత్తగా ఉండండి.',
        recUv: 'యూవీ కిరణాల నుండి రక్షణ పొందండి. సన్‌స్క్రీన్ మరియు సన్‌గ్లాసెస్ వాడండి.',
        recEnjoy: 'మీ రోజును ఆనందించండి. నేటి వాతావరణం బయటి పనులకు అనుకూలంగా ఉంది.',
        sunriseSunset: (sr, ss, dl) =>
          `సూర్యోదయం ${sr} గంటలకు, సూర్యాస్తమయం ${ss} గంటలకు, పగటి సమయం ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `గంటలవారీ అంచనా: తదుపరి గంటలో ${nextT} ${u}, రాబోయే 24 గంటల్లో గరిష్టంగా ${peakT} ${u} మరియు వర్షపు అవకాశం ${peakRain} శాతం.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `వర్షపాత అంచనా: రాబోయే 24 గంటల్లో వర్షం అవకాశం ${p} శాతం, సుమారు ${mm24} మిల్లీమీటర్లు. ఈ వారంలో ${days} రోజులు వర్షంతో మొత్తం ${mmWeek} మిల్లీమీటర్లు.`,
        aqiAndUv: (aqi, uv) =>
          `గాలి నాణ్యత సూచిక ${aqi !== undefined ? Math.round(aqi) : 'అందుబాటులో లేదు'}, యూవీ సూచిక ${uv !== undefined ? uv.toFixed(1) : 'అందుబాటులో లేదు'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `ఏడు రోజుల అంచనా: ఈ వారంలో గరిష్ట ఉష్ణోగ్రత ${highT} ${u}, కనిష్ట ఉష్ణోగ్రత ${lowT} ${u} ఉంటుంది.`,
        clothingPrefix: 'దుస్తుల సూచన:',
        clothingHot: 'తేలికపాటి కాటన్ దుస్తులు ధరించడం మంచిది.',
        clothingCool: 'చల్లని వాతావరణానికి స్వెటర్ లేదా జాకెట్ ధరించండి.',
        clothingMild: 'సౌకర్యవంతమైన సాధారణ దుస్తులు సరిపోతాయి.',
        clothingRain: 'వర్షం అవకాశం ఉన్నందున గొడుగు తప్పకుండా తీసుకెళ్లండి.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `రేపటి అంచనా: రేపటి గరిష్ట ఉష్ణోగ్రత ${tMax} ${u}, కనిష్ట ఉష్ణోగ్రత ${tMin} ${u}, ఆశించిన వాతావరణం ${tomCond}.`,
        closing: 'సురక్షితంగా ఉండండి మరియు శుభదినం!',
      }
    case 'hi-IN':
      return {
        unitWord: unit === 'C' ? 'डिग्री सेल्सियस' : 'डिग्री फ़ारेनहाइट',
        intro: (city, country) =>
          `नमस्ते! मैं वेन्नेला हूँ, आपकी व्यक्तिगत वेदरवर्स सहायक। यह ${city}, ${country} के लिए आज की पूरी मौसम रिपोर्ट है।`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `वर्तमान तापमान ${t} ${u} है। मौसम की स्थिति ${cond} है। महसूस होने वाला तापमान ${fl} ${u} है। नमी ${hum} प्रतिशत है। हवा की गति ${wind} किलोमीटर प्रति घंटा और वर्षा ${precip} मिलीमीटर है।`,
        warningsHeader: 'मौसम चेतावनियाँ:',
        noWarnings: 'उपलब्ध पूर्वानुमान में कोई बड़ी मौसम चेतावनी नहीं मिली।',
        warnThunderstorm: 'आंधी और बिजली की स्थिति बनी हुई है। घर के अंदर सुरक्षित रहें।',
        warnRain: 'बारिश की संभावना है। बाहर जाते समय छाता साथ रखें।',
        warnHeat: 'उच्च तापमान! पर्याप्त पानी पिएं और तेज़ धूप से बचें।',
        warnCold: 'बहुत कम तापमान है। गर्म कपड़े पहनें।',
        warnWind: 'तेज़ हवाएं चल रही हैं। बाहर सावधानी बरतें।',
        recsHeader: 'स्मार्ट सुझाव:',
        recThunderstorm: 'आंधी चेतावनी। आंधी के दौरान बाहरी गतिविधियों से बचें।',
        recUmbrella: (p) =>
          `छाता साथ रखें। अगले कुछ घंटों में बारिश की अधिकतम संभावना ${p} प्रतिशत है।`,
        recHydrate: 'हाइड्रेटेड रहें। बाहर गर्मी है, नियमित रूप से पानी पिएं।',
        recWarmClothes: 'गर्म कपड़े पहनें। तापमान कम है, बाहर जाते समय जैकेट पहनें।',
        recHighHumidity: 'अधिक नमी। सांस लेने योग्य हल्के कपड़े पहनें।',
        recLowHumidity: 'कम नमी। हवा शुष्क है, पर्याप्त पानी पिएं।',
        recWindy: 'तेज़ हवाएं। पेड़ों और खुली वस्तुओं के पास सावधान रहें।',
        recUv: 'यूवी से बचें। सनस्क्रीन और धूप का चश्मा लगाएं।',
        recEnjoy: 'अपना दिन आनंद से बिताएं। आज का मौसम बाहरी गतिविधियों के लिए आरामदायक है।',
        sunriseSunset: (sr, ss, dl) =>
          `सूर्योदय ${sr}, सूर्यास्त ${ss}, और दिन की अवधि ${dl} है।`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `प्रति घंटा पूर्वानुमान: अगले घंटे तापमान ${nextT} ${u}, अगले 24 घंटों में अधिकतम ${peakT} ${u} और बारिश की संभावना ${peakRain} प्रतिशत है।`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `वर्षा पूर्वानुमान: अगले 24 घंटों में बारिश की संभावना ${p} प्रतिशत और अनुमानित वर्षा ${mm24} मिलीमीटर है। सप्ताह में ${days} दिन बारिश के साथ कुल ${mmWeek} मिलीमीटर वर्षा होगी।`,
        aqiAndUv: (aqi, uv) =>
          `वायु गुणवत्ता सूचकांक ${aqi !== undefined ? Math.round(aqi) : 'उपलब्ध नहीं'} और यूवी इंडेक्स ${uv !== undefined ? uv.toFixed(1) : 'उपलब्ध नहीं'} है।`,
        weeklyForecast: (highT, lowT, u) =>
          `सात दिनों का पूर्वानुमान: इस सप्ताह अधिकतम तापमान ${highT} ${u} और न्यूनतम तापमान ${lowT} ${u} रहेगा।`,
        clothingPrefix: 'कपड़ों का सुझाव:',
        clothingHot: 'हल्के और सूती कपड़े पहनें।',
        clothingCool: 'गर्म स्वेटर या जैकेट पहनना बेहतर रहेगा।',
        clothingMild: 'आरामदायक कैज़ुअल कपड़े पहनें।',
        clothingRain: 'बारिश के कारण छाता और वाटरप्रूफ जूते साथ रखें।',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `कल का पूर्वानुमान: कल का अधिकतम तापमान ${tMax} ${u}, न्यूनतम तापमान ${tMin} ${u}, और मौसम ${tomCond} रहेगा।`,
        closing: 'सुरक्षित रहें और आपका दिन शुभ हो!',
      }
    case 'kn-IN':
      return {
        unitWord: unit === 'C' ? 'ಡಿಗ್ರಿ ಸೆಲ್ಸಿಯಸ್' : 'ಡಿಗ್ರಿ ಫ್ಯಾರನ್‌ಹೀಟ್',
        intro: (city, country) =>
          `ನಮಸ್ಕಾರ! ನಾನು ವೆನ್ನೆಲ, ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ವೆದರ್‌ವರ್ಸ್ ಸಹಾಯಕಿ. ಇದು ${city}, ${country} ಗಾಗಿ ಇಂದಿನ ಸಂಪೂರ್ಣ ಹವಾಮಾನ ವರದಿಯಾಗಿದೆ.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `ಪ್ರಸ್ತುತ ತಾಪಮಾನ ${t} ${u}. ಹವಾಮಾನ ಸ್ಥಿತಿ ${cond}. ಅನುಭವವಾಗುವ ತಾಪಮಾನ ${fl} ${u}. ತೇವಾಂಶ ${hum} ಶೇಕಡಾ. ಗಾಳಿಯ ವೇಗ ಗಂಟೆಗೆ ${wind} ಕಿಲೋಮೀಟರ್. ಮಳೆ ಪ್ರಮಾಣ ${precip} ಮಿಲಿಮೀಟರ್.`,
        warningsHeader: 'ಹವಾಮಾನ ಎಚ್ಚರಿಕೆಗಳು:',
        noWarnings: 'ಲಭ್ಯವಿರುವ ಮುನ್ಸೂಚನೆಯಲ್ಲಿ ಯಾವುದೇ ಪ್ರಮುಖ ಹವಾಮಾನ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ.',
        warnThunderstorm: 'ಗುಡುಗು ಸಹಿತ ಮಳೆಯ ಪರಿಸ್ಥಿತಿ ಇದೆ. ಒಳಾಂಗಣದಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿರಿ.',
        warnRain: 'ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ. ಹೊರಗೆ ಹೋಗುವಾಗ ಛತ್ರಿ ತೆಗೆದುಕೊಂಡು ಹೋಗಿ.',
        warnHeat: 'ಹೆಚ್ಚಿನ ತಾಪಮಾನ! ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ ಮತ್ತು ಬಿಸಿಲಿನಿಂದ ದೂರವಿರಿ.',
        warnCold: 'ಅತಿ ಕಡಿಮೆ ತಾಪಮಾನ. ಬೆಚ್ಚಗಿನ ಬಟ್ಟೆಗಳನ್ನು ಧರಿಸಿ.',
        warnWind: 'ಬಲವಾದ ಗಾಳಿ ಬೀಸುತ್ತಿದೆ. ಹೊರಗೆ ಜಾಗರೂಕರಾಗಿರಿ.',
        recsHeader: 'ಸ್ಮಾರ್ಟ್ ಸಲಹೆಗಳು:',
        recThunderstorm: 'ಗುಡುಗು ಎಚ್ಚರಿಕೆ. ಗುಡುಗು ಮಳೆಯ ಸಮಯದಲ್ಲಿ ಹೊರಗಿನ ಚಟುವಟಿಕೆಗಳನ್ನು ತಪ್ಪಿಸಿ.',
        recUmbrella: (p) => `ಛತ್ರಿ ಕೊಂಡೊಯ್ಯಿರಿ. ಮುಂದಿನ ಗಂಟೆಗಳಲ್ಲಿ ಮಳೆ ಸಾಧ್ಯತೆ ${p} ಶೇಕಡಾ ಇದೆ.`,
        recHydrate: 'ನೀರು ಕುಡಿಯುತ್ತಿರಿ. ಹೊರಗೆ ಬಿಸಿಲಿದೆ, ನಿಯಮಿತವಾಗಿ ನೀರು ಕುಡಿಯಿರಿ.',
        recWarmClothes: 'ಬೆಚ್ಚಗಿನ ಬಟ್ಟೆ ಧರಿಸಿ. ತಾಪಮಾನ ಕಡಿಮೆ ಇದೆ, ಜಾಕೆಟ್ ಧರಿಸಿ.',
        recHighHumidity: 'ಹೆಚ್ಚಿನ ತೇವಾಂಶ. ಹಗುರವಾದ ಬಟ್ಟೆಗಳನ್ನು ಧರಿಸಿ.',
        recLowHumidity: 'ಕಡಿಮೆ ತೇವಾಂಶ. ಗಾಳಿ ಒಣಗಿದೆ, ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ.',
        recWindy: 'ಗಾಳಿಯ ವಾತಾವರಣ. ಮರಗಳ ಹತ್ತಿರ ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ.',
        recUv: 'ಯುವಿ ಕಿರಣಗಳಿಂದ ರಕ್ಷಿಸಿಕೊಳ್ಳಿ. ಸನ್‌ಸ್ಕ್ರೀನ್ ಮತ್ತು ಸನ್‌ಗ್ಲಾಸ್ ಬಳಸಿ.',
        recEnjoy: 'ನಿಮ್ಮ ದಿನವನ್ನು ಆನಂದಿಸಿ. ಇಂದಿನ ಹವಾಮಾನ ಆರಾಮದಾಯಕವಾಗಿದೆ.',
        sunriseSunset: (sr, ss, dl) =>
          `ಸೂರ್ಯೋದಯ ${sr}, ಸೂರ್ಯಾಸ್ತ ${ss}, ಹಗಲಿನ ಅವಧಿ ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `ಗಂಟೆಯ ಮುನ್ಸೂಚನೆ: ಮುಂದಿನ ಗಂಟೆ ${nextT} ${u}, 24 ಗಂಟೆಗಳಲ್ಲಿ ಗರಿಷ್ಠ ${peakT} ${u} ಮತ್ತು ಮಳೆ ಸಾಧ್ಯತೆ ${peakRain} ಶೇಕಡಾ.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `ಮಳೆ ಮುನ್ಸೂಚನೆ: 24 ಗಂಟೆಗಳಲ್ಲಿ ಮಳೆ ಸಾಧ್ಯತೆ ${p} ಶೇಕಡಾ, ${mm24} ಮಿಲಿಮೀಟರ್. ವಾರದಲ್ಲಿ ${days} ದಿನ ಮಳೆಯೊಂದಿಗೆ ಒಟ್ಟು ${mmWeek} ಮಿಲಿಮೀಟರ್.`,
        aqiAndUv: (aqi, uv) =>
          `ವಾಯು ಗುಣಮಟ್ಟ ಸೂಚ್ಯಂಕ ${aqi !== undefined ? Math.round(aqi) : 'ಲಭ್ಯವಿಲ್ಲ'}, ಯುವಿ ಸೂಚ್ಯಂಕ ${uv !== undefined ? uv.toFixed(1) : 'ಲಭ್ಯವಿಲ್ಲ'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `ಏಳು ದಿನಗಳ ಮುನ್ಸೂಚನೆ: ಈ ವಾರ ಗರಿಷ್ಠ ${highT} ${u}, ಕನಿಷ್ಠ ${lowT} ${u}.`,
        clothingPrefix: 'ಬಟ್ಟೆ ಸಲಹೆ:',
        clothingHot: 'ಹಗುರವಾದ ಹತ್ತಿ ಬಟ್ಟೆಗಳನ್ನು ಧರಿಸಿ.',
        clothingCool: 'ಸ್ವೆಟರ್ ಅಥವಾ ಜಾಕೆಟ್ ಧರಿಸುವುದು ಉತ್ತಮ.',
        clothingMild: 'ಸಾಮಾನ್ಯ ಆರಾಮದಾಯಕ ಬಟ್ಟೆಗಳು ಸೂಕ್ತವಾಗಿವೆ.',
        clothingRain: 'ಮಳೆ ಸಾಧ್ಯತೆ ಇರುವುದರಿಂದ ಛತ್ರಿ ಕೊಂಡೊಯ್ಯಿರಿ.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `ನಾಳೆಯ ಮುನ್ಸೂಚನೆ: ಗರಿಷ್ಠ ತಾಪಮಾನ ${tMax} ${u}, ಕನಿಷ್ಠ ತಾಪಮಾನ ${tMin} ${u}, ನಿರೀಕ್ಷಿತ ಹವಾಮಾನ ${tomCond}.`,
        closing: 'ಸುರಕ್ಷಿತವಾಗಿರಿ ಮತ್ತು ಶುಭ ದಿನವಾಗಲಿ!',
      }
    case 'ta-IN':
      return {
        unitWord: unit === 'C' ? 'டிகிரி செல்சியஸ்' : 'டிகிரி பாரன்ஹீட்',
        intro: (city, country) =>
          `வணக்கம்! நான் வென்னெலா, உங்கள் தனிப்பட்ட வெதர்வர்ஸ் உதவியாளர். இது ${city}, ${country} நகரத்திற்கான இன்றைய முழு வானிலை அறிக்கை.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `தற்போதைய வெப்பநிலை ${t} ${u}. வானிலை நிலை ${cond}. உணரப்படும் வெப்பநிலை ${fl} ${u}. ஈரப்பதம் ${hum} சதவீதம். காற்றின் வேகம் மணிக்கு ${wind} கிலோமீட்டர். மழைப்பொழிவு ${precip} மில்லிமீட்டர்.`,
        warningsHeader: 'வானிலை எச்சரிக்கைகள்:',
        noWarnings: 'பெரிய வானிலை எச்சரிக்கைகள் எதுவும் கண்டறியப்படவில்லை.',
        warnThunderstorm: 'இடியுடன் கூடிய மழை பெய்கிறது. வீட்டிற்குள் பாதுகாப்பாக இருங்கள்.',
        warnRain: 'மழை பெய்ய வாய்ப்புள்ளது. வெளியே செல்லும்போது குடை எடுத்துச் செல்லுங்கள்.',
        warnHeat: 'அதிக வெப்பம்! நிறைய தண்ணீர் குடியுங்கள், வெயிலை தவிர்க்கவும்.',
        warnCold: 'மிகக் குறைந்த வெப்பநிலை. கதகதப்பான உடை அணியுங்கள்.',
        warnWind: 'பலத்த காற்று வீசுகிறது. வெளியே கவனமாக இருங்கள்.',
        recsHeader: 'ஸ்மார்ட் பரிந்துரைகள்:',
        recThunderstorm: 'இடி எச்சரிக்கை. இடியுடன் கூடிய மழையின்போது வெளியே செல்வதை தவிர்க்கவும்.',
        recUmbrella: (p) => `குடை எடுத்துச் செல்லுங்கள். அடுத்த சில மணி நேரங்களில் மழை வாய்ப்பு ${p} சதவீதம்.`,
        recHydrate: 'நீர்ச்சத்துடன் இருங்கள். வெளியே வெப்பமாக உள்ளது, தொடர்ந்து தண்ணீர் குடியுங்கள்.',
        recWarmClothes: 'கதகதப்பான உடை அணியுங்கள். வெப்பநிலை குறைவாக உள்ளது.',
        recHighHumidity: 'அதிக ஈரப்பதம். காற்றோட்டமான உடை அணியுங்கள்.',
        recLowHumidity: 'குறைந்த ஈரப்பதம். காற்று வறண்டுள்ளது, போதிய தண்ணீர் குடியுங்கள்.',
        recWindy: 'பலத்த காற்று. மரங்கள் அருகே கவனமாக இருங்கள்.',
        recUv: 'புற ஊதா கதிர்களில் இருந்து பாதுகாக்கவும். சன்ஸ்கிரீன் மற்றும் சன்கிளாஸ் அணியுங்கள்.',
        recEnjoy: 'உங்கள் நாளை மகிழுங்கள். இன்றைய வானிலை மிகவும் இனிமையாக உள்ளது.',
        sunriseSunset: (sr, ss, dl) =>
          `சூரிய உதயம் ${sr}, சூரிய அஸ்தமனம் ${ss}, பகல் நேரம் ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `மணிநேர முன்னறிவிப்பு: அடுத்த மணி நேரம் ${nextT} ${u}, 24 மணி நேரத்தில் அதிகபட்சம் ${peakT} ${u}, மழை வாய்ப்பு ${peakRain} சதவீதம்.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `மழை கணிப்பு: அடுத்த 24 மணி நேரத்தில் மழை வாய்ப்பு ${p} சதவீதம், ${mm24} மில்லிமீட்டர். வாரத்தில் ${days} நாட்களில் மொத்தம் ${mmWeek} மில்லிமீட்டர் மழை.`,
        aqiAndUv: (aqi, uv) =>
          `காற்றுத் தரக் குறியீடு ${aqi !== undefined ? Math.round(aqi) : 'இல்லை'}, புற ஊதா குறியீடு ${uv !== undefined ? uv.toFixed(1) : 'இல்லை'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `ஏழு நாள் முன்னறிவிப்பு: இந்த வாரம் அதிகபட்சம் ${highT} ${u}, குறைந்தபட்சம் ${lowT} ${u}.`,
        clothingPrefix: 'ஆடை பரிந்துரை:',
        clothingHot: 'லேசான பருத்தி ஆடைகளை அணியுங்கள்.',
        clothingCool: 'ஸ்வெட்டர் அல்லது ஜாக்கெட் அணிவது நல்லது.',
        clothingMild: 'சாதாரண வசதியான ஆடைகள் போதுமானது.',
        clothingRain: 'மழை வாய்ப்பு உள்ளதால் குடை எடுத்துச் செல்லுங்கள்.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `நாளைய வானிலை: நாளைய அதிகபட்ச வெப்பநிலை ${tMax} ${u}, குறைந்தபட்ச வெப்பநிலை ${tMin} ${u}, எதிர்பார்க்கப்படும் வானிலை ${tomCond}.`,
        closing: 'பாதுகாப்பாக இருங்கள், இனிய நாளாக அமையட்டும்!',
      }
    case 'ml-IN':
      return {
        unitWord: unit === 'C' ? 'ഡിഗ്രി സെൽഷ്യസ്' : 'ഡിഗ്രി ഫാരൻഹീറ്റ്',
        intro: (city, country) =>
          `നമസ്കാരം! ഞാൻ വെണ്ണല, നിങ്ങളുടെ വെതർവേഴ്സ് സഹായി. ഇത് ${city}, ${country} നഗരത്തിലെ ഇന്നത്തെ പൂർണ്ണ കാലാവസ്ഥാ റിപ്പോർട്ടാണ്.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `നിലവിലെ താപനില ${t} ${u}. കാലാവസ്ഥ ${cond}. അനുഭവപ്പെടുന്ന താപനില ${fl} ${u}. ഈർപ്പം ${hum} ശതമാനം. കാറ്റിന്റെ വേഗത മണിക്കൂറിൽ ${wind} കിലോമീറ്റർ. മഴ ${precip} മില്ലിമീറ്റർ.`,
        warningsHeader: 'കാലാവസ്ഥാ മുന്നറിയിപ്പുകൾ:',
        noWarnings: 'പ്രധാന കാലാവസ്ഥാ മുന്നറിയിപ്പുകളൊന്നുമില്ല.',
        warnThunderstorm: 'ഇടിമിന്നലോട് കൂടിയ മഴയുണ്ട്. സുരക്ഷിതമായി അകത്തിരിക്കുക.',
        warnRain: 'മഴയ്ക്ക് സാധ്യതയുണ്ട്. പുറത്തുപോകുമ്പോൾ കുട കരുതുക.',
        warnHeat: 'ഉയർന്ന താപനില! ധാരാളം വെള്ളം കുടിക്കുക.',
        warnCold: 'തണുപ്പ് കൂടുതലാണ്. ചൂടുള്ള വസ്ത്രങ്ങൾ ധരിക്കുക.',
        warnWind: 'ശക്തമായ കാറ്റുണ്ട്. പുറത്ത് ജാഗ്രത പാലിക്കുക.',
        recsHeader: 'സ്മാർട്ട് നിർദ്ദേശങ്ങൾ:',
        recThunderstorm: 'ഇടിമിന്നൽ മുന്നറിയിപ്പ്. പുറത്തെ പ്രവർത്തനങ്ങൾ ഒഴിവാക്കുക.',
        recUmbrella: (p) => `കുട കരുതുക. അടുത്ത മണിക്കൂറുകളിൽ മഴ സാധ്യത ${p} ശതമാനമാണ്.`,
        recHydrate: 'ധാരാളം വെള്ളം കുടിക്കുക.',
        recWarmClothes: 'തണുപ്പുള്ളതിനാൽ ചൂടുള്ള വസ്ത്രങ്ങൾ ധരിക്കുക.',
        recHighHumidity: 'ഈർപ്പം കൂടുതലാണ്. ലഘുവായ വസ്ത്രങ്ങൾ ധരിക്കുക.',
        recLowHumidity: 'വായു വരണ്ടതാണ്. ധാരാളം വെള്ളം കുടിക്കുക.',
        recWindy: 'ശക്തമായ കാറ്റുണ്ട്. മരങ്ങൾക്ക് സമീപം ശ്രദ്ധിക്കുക.',
        recUv: 'സൂര്യപ്രകാശത്തിൽ നിന്ന് സംരക്ഷണം നേടുക. സൺസ്ക്രീൻ ഉപയോഗിക്കുക.',
        recEnjoy: 'നിങ്ങളുടെ ദിവസം ആസ്വദിക്കൂ. ഇന്നത്തെ കാലാവസ്ഥ സുഖകരമാണ്.',
        sunriseSunset: (sr, ss, dl) => `സൂര്യോദയം ${sr}, സൂര്യാസ്തമയം ${ss}, പകൽ സമയം ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `മണിക്കൂർ പ്രവചനം: അടുത്ത മണിക്കൂർ ${nextT} ${u}, 24 മണിക്കൂറിൽ പരമാവധി ${peakT} ${u}, മഴ സാധ്യത ${peakRain} ശതമാനം.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `മഴ പ്രവചനം: 24 മണിക്കൂറിൽ മഴ സാധ്യത ${p} ശതമാനം, ${mm24} മില്ലിമീറ്റർ. ആഴ്ചയിൽ ${days} ദിവസങ്ങളിൽ ആകെ ${mmWeek} മില്ലിമീറ്റർ.`,
        aqiAndUv: (aqi, uv) =>
          `വായു ഗുണനിലവാരം ${aqi !== undefined ? Math.round(aqi) : 'ലഭ്യമല്ല'}, യുവി സൂചിക ${uv !== undefined ? uv.toFixed(1) : 'ലഭ്യമല്ല'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `ഏഴ് ദിവസത്തെ പ്രവചനം: ഈ ആഴ്ച പരമാവധി ${highT} ${u}, കുറഞ്ഞത് ${lowT} ${u}.`,
        clothingPrefix: 'വസ്ത്ര നിർദ്ദേശം:',
        clothingHot: 'ലഘുവായ കോട്ടൺ വസ്ത്രങ്ങൾ ധരിക്കുക.',
        clothingCool: 'സ്വെറ്റർ അല്ലെങ്കിൽ ജാക്കറ്റ് ധരിക്കുക.',
        clothingMild: 'സാധാരണ സുഖപ്രദമായ വസ്ത്രങ്ങൾ ധരിക്കാം.',
        clothingRain: 'മഴയുള്ളതിനാൽ കുടയും റെയിൻകോട്ടും കരുതുക.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `നാളത്തെ പ്രവചനം: ഉയർന്ന താപനില ${tMax} ${u}, കുറഞ്ഞ താപനില ${tMin} ${u}, കാലാവസ്ഥ ${tomCond}.`,
        closing: 'സുരക്ഷിതരായിരിക്കുക, നല്ലൊരു ദിവസം ആശംസിക്കുന്നു!',
      }
    case 'mr-IN':
      return {
        unitWord: unit === 'C' ? 'अंश सेल्सिअस' : 'अंश फॅरेनहाइट',
        intro: (city, country) =>
          `नमस्कार! मी वेन्नेला, तुमची वेदरव्हर्स सहाय्यक. हा ${city}, ${country} साठी आजचा संपूर्ण हवामान अहवाल आहे.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `सध्याचे तापमान ${t} ${u} आहे. हवामान ${cond} आहे. जाणवणारे तापमान ${fl} ${u}, आर्द्रता ${hum} टक्के, वाऱ्याचा वेग ${wind} किलोमीटर प्रति तास आणि पाऊस ${precip} मिलीमीटर आहे.`,
        warningsHeader: 'हवामान इशारे:',
        noWarnings: 'आज कोणतेही मोठे हवामान इशारे नाहीत.',
        warnThunderstorm: 'वादळी पावसाची स्थिती आहे. घरात सुरक्षित रहा.',
        warnRain: 'पावसाची शक्यता आहे. बाहेर जाताना छत्री सोबत ठेवा.',
        warnHeat: 'जास्त उष्णता आहे! भरपूर पाणी प्या.',
        warnCold: 'खूप थंडी आहे. उबदार कपडे घाला.',
        warnWind: 'जोरदार वारे वाहत आहेत. बाहेर काळजी घ्या.',
        recsHeader: 'स्मार्ट शिफारसी:',
        recThunderstorm: 'वादळ इशारा. बाहेरची कामे टाळा.',
        recUmbrella: (p) => `छत्री सोबत ठेवा. पावसाची शक्यता ${p} टक्के आहे.`,
        recHydrate: 'भरपूर पाणी प्या आणि उन्हापासून बचाव करा.',
        recWarmClothes: 'थंडीमुळे उबदार जॅकेट किंवा स्वेटर घाला.',
        recHighHumidity: 'जास्त आर्द्रता आहे. हलके सुती कपडे घाला.',
        recLowHumidity: 'हवा कोरडी आहे, भरपूर पाणी प्या.',
        recWindy: 'जोरदार वारा आहे, काळजी घ्या.',
        recUv: 'सूर्यकिरणांपासून संरक्षणासाठी सनस्क्रीन आणि गॉगल वापरा.',
        recEnjoy: 'तुमचा दिवस आनंदात जावो. आजचे हवामान आल्हाददायक आहे.',
        sunriseSunset: (sr, ss, dl) => `सूर्योदय ${sr}, सूर्यास्त ${ss}, दिवसाचा कालावधी ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `तासाभराचा अंदाज: पुढच्या तासात ${nextT} ${u}, २४ तासांत कमाल ${peakT} ${u} आणि पावसाची शक्यता ${peakRain} टक्के.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `पावसाचा अंदाज: २४ तासांत शक्यता ${p} टक्के, ${mm24} मिलीमीटर. आठवड्यात ${days} दिवसांत एकूण ${mmWeek} मिलीमीटर पाऊस.`,
        aqiAndUv: (aqi, uv) =>
          `हवेची गुणवत्ता निर्देशांक ${aqi !== undefined ? Math.round(aqi) : 'उपलब्ध नाही'}, यूव्ही निर्देशांक ${uv !== undefined ? uv.toFixed(1) : 'उपलब्ध नाही'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `सात दिवसांचा अंदाज: या आठवड्यात कमाल ${highT} ${u} आणि किमान ${lowT} ${u}.`,
        clothingPrefix: 'कपड्यांचा सल्ला:',
        clothingHot: 'हलके सुती कपडे घाला.',
        clothingCool: 'स्वेटर किंवा जॅकेट घालणे योग्य राहील.',
        clothingMild: 'आरामदायी दैनंदिन कपडे पुरेसे आहेत.',
        clothingRain: 'पावसामुळे छत्री सोबत ठेवा.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `उद्याचा अंदाज: कमाल तापमान ${tMax} ${u}, किमान तापमान ${tMin} ${u} आणि हवामान ${tomCond} राहील.`,
        closing: 'सुरक्षित रहा आणि तुमचा दिवस शुभ असो!',
      }
    case 'bn-IN':
      return {
        unitWord: unit === 'C' ? 'ডিগ্রি সেলসিয়াস' : 'ডিগ্রি ফারেনহাইট',
        intro: (city, country) =>
          `নমস্কার! আমি ভেন্নেলা, আপনার ওয়েদারভার্স সহকারী। এটি ${city}, ${country}-এর আজকের সম্পূর্ণ আবহাওয়ার প্রতিবেদন।`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `বর্তমান তাপমাত্রা ${t} ${u}। আবহাওয়া ${cond}। অনুভূত তাপমাত্রা ${fl} ${u}, আর্দ্রতা ${hum} শতাংশ, বাতাসের গতি ঘণ্টায় ${wind} কিলোমিটার এবং বৃষ্টিপাত ${precip} মিলিমিটার।`,
        warningsHeader: 'আবহাওয়া সতর্কতা:',
        noWarnings: 'আজ কোনো বড় আবহাওয়া সতর্কতা নেই।',
        warnThunderstorm: 'বজ্রসহ ঝড়বৃষ্টির অবস্থা রয়েছে। ঘরের ভেতরে থাকুন।',
        warnRain: 'বৃষ্টির সম্ভাবনা আছে। বাইরে গেলে ছাতা সাথে নিন।',
        warnHeat: 'অতিরিক্ত গরম! প্রচুর পানি পান করুন।',
        warnCold: 'তীব্র ঠান্ডা। গরম কাপড় পরুন।',
        warnWind: 'জোরালো বাতাস বইছে। বাইরে সাবধানে থাকুন।',
        recsHeader: 'স্মার্ট পরামর্শ:',
        recThunderstorm: 'বজ্রপাতের সতর্কতা। বাইরের কাজ এড়িয়ে চলুন।',
        recUmbrella: (p) => `ছাতা সাথে রাখুন। বৃষ্টির সম্ভাবনা ${p} শতাংশ।`,
        recHydrate: 'নিয়মিত পানি পান করুন এবং রোদ এড়িয়ে চলুন।',
        recWarmClothes: 'ঠান্ডা থাকায় গরম জ্যাকেট পরুন।',
        recHighHumidity: 'বেশি আর্দ্রতা। হালকা সুতির পোশাক পরুন।',
        recLowHumidity: 'বাতাস শুষ্ক, পর্যাপ্ত পানি পান করুন।',
        recWindy: 'দমকা বাতাস বইছে, সতর্ক থাকুন।',
        recUv: 'রোদ থেকে বাঁচতে সানস্ক্রিন ও সানগ্লাস ব্যবহার করুন।',
        recEnjoy: 'দিনটি উপভোগ করুন। আজকের আবহাওয়া বেশ আরামদায়ক।',
        sunriseSunset: (sr, ss, dl) => `সূর্যোদয় ${sr}, সূর্যাস্ত ${ss}, দিনের সময়কাল ${dl}।`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `ঘণ্টার পূর্বাভাস: পরবর্তী ঘণ্টায় ${nextT} ${u}, ২৪ ঘণ্টায় সর্বোচ্চ ${peakT} ${u} এবং বৃষ্টির সম্ভাবনা ${peakRain} শতাংশ।`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `বৃষ্টির পূর্বাভাস: ২৪ ঘণ্টায় সম্ভাবনা ${p} শতাংশ, ${mm24} মিলিমিটার। সপ্তাহে ${days} দিনে মোট ${mmWeek} মিলিমিটার।`,
        aqiAndUv: (aqi, uv) =>
          `বায়ু মান সূচক ${aqi !== undefined ? Math.round(aqi) : 'নেই'}, ইউভি সূচক ${uv !== undefined ? uv.toFixed(1) : 'নেই'}।`,
        weeklyForecast: (highT, lowT, u) =>
          `সাত দিনের পূর্বাভাস: সপ্তাহে সর্বোচ্চ ${highT} ${u} এবং সর্বনিম্ন ${lowT} ${u}।`,
        clothingPrefix: 'পোশাকের পরামর্শ:',
        clothingHot: 'হালকা সুতির পোশাক পরুন।',
        clothingCool: 'সোয়েটার বা জ্যাকেট পরা ভালো।',
        clothingMild: 'আরামদায়ক সাধারণ পোশাক পরুন।',
        clothingRain: 'বৃষ্টির সম্ভাবনা থাকায় ছাতা নিন।',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `আগামীকালের পূর্বাভাস: সর্বোচ্চ তাপমাত্রা ${tMax} ${u}, সর্বনিম্ন ${tMin} ${u} এবং আবহাওয়া ${tomCond} থাকবে।`,
        closing: 'নিরাপদে থাকুন এবং আপনার দিনটি শুভ হোক!',
      }
    case 'es-ES':
      return {
        unitWord: unit === 'C' ? 'grados Celsius' : 'grados Fahrenheit',
        intro: (city, country) =>
          `¡Hola! Soy Vennela, tu asistente personal de WeatherVerse. Este es el informe completo del tiempo de hoy para ${city}, ${country}.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `La temperatura actual es de ${t} ${u}. El estado del tiempo es ${cond}. Sensación térmica de ${fl} ${u}. Humedad del ${hum} por ciento. Viento a ${wind} kilómetros por hora y precipitación de ${precip} milímetros.`,
        warningsHeader: 'Alertas meteorológicas:',
        noWarnings: 'No se detectaron alertas meteorológicas importantes para hoy.',
        warnThunderstorm: 'Hay condiciones de tormenta eléctrica. Permanece en interiores.',
        warnRain: 'Se espera lluvia. Lleva paraguas si sales.',
        warnHeat: 'Temperatura alta. Mantente hidratado.',
        warnCold: 'Temperatura muy baja. Usa ropa abrigada.',
        warnWind: 'Vientos fuertes. Ten precaución al aire libre.',
        recsHeader: 'Recomendaciones inteligentes:',
        recThunderstorm: 'Alerta de tormenta. Evita actividades al aire libre.',
        recUmbrella: (p) => `Lleva paraguas. La probabilidad de lluvia es del ${p} por ciento.`,
        recHydrate: 'Mantente hidratado y bebe agua con frecuencia.',
        recWarmClothes: 'Usa ropa abrigada o una chaqueta.',
        recHighHumidity: 'Humedad alta. Usa ropa ligera y transpirable.',
        recLowHumidity: 'Humedad baja. Bebe suficiente agua.',
        recWindy: 'Condiciones ventosas. Ten cuidado cerca de árboles.',
        recUv: 'Protégete del sol con protector solar y gafas.',
        recEnjoy: 'Disfruta tu día. Las condiciones actuales son agradables.',
        sunriseSunset: (sr, ss, dl) => `Amanecer a las ${sr}, atardecer a las ${ss}, duración del día ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `Pronóstico por horas: próxima hora ${nextT} ${u}, máximo en 24 horas ${peakT} ${u} y probabilidad de lluvia del ${peakRain} por ciento.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `Predicción de lluvia: ${p} por ciento en 24 horas con ${mm24} milímetros. Total semanal de ${mmWeek} milímetros en ${days} días.`,
        aqiAndUv: (aqi, uv) =>
          `Índice de calidad del aire ${aqi !== undefined ? Math.round(aqi) : 'no disponible'}, índice UV ${uv !== undefined ? uv.toFixed(1) : 'no disponible'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `Pronóstico de 7 días: máxima semanal de ${highT} ${u} y mínima de ${lowT} ${u}.`,
        clothingPrefix: 'Recomendación de ropa:',
        clothingHot: 'Usa ropa ligera y transpirable.',
        clothingCool: 'Usa un suéter o chaqueta abrigada.',
        clothingMild: 'Ropa cómoda y casual es ideal.',
        clothingRain: 'Lleva paraguas y calzado impermeable.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `Pronóstico de mañana: máxima de ${tMax} ${u}, mínima de ${tMin} ${u}, con ${tomCond}.`,
        closing: '¡Cuídate y que tengas un excelente día!',
      }
    case 'fr-FR':
      return {
        unitWord: unit === 'C' ? 'degrés Celsius' : 'degrés Fahrenheit',
        intro: (city, country) =>
          `Bonjour ! Je suis Vennela, votre assistante WeatherVerse. Voici le bulletin météo complet d'aujourd'hui pour ${city}, ${country}.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `La température actuelle est de ${t} ${u}. Le temps est ${cond}. Ressenti ${fl} ${u}. Humidité de ${hum} pour cent. Vent à ${wind} kilomètres par heure et précipitations de ${precip} millimètres.`,
        warningsHeader: 'Alertes météo :',
        noWarnings: 'Aucune alerte météo majeure détectée pour aujourd’hui.',
        warnThunderstorm: 'Conditions orageuses en cours. Restez à l’intérieur.',
        warnRain: 'Pluie prévue. Prenez un parapluie.',
        warnHeat: 'Forte chaleur. Hydratez-vous régulièrement.',
        warnCold: 'Température très basse. Couvrez-vous chaudement.',
        warnWind: 'Vents forts. Soyez prudent dehors.',
        recsHeader: 'Recommandations :',
        recThunderstorm: 'Alerte orage. Évitez les sorties.',
        recUmbrella: (p) => `Prenez un parapluie. Risque de pluie de ${p} pour cent.`,
        recHydrate: 'Buvez de l’eau régulièrement.',
        recWarmClothes: 'Portez un manteau ou un pull chaud.',
        recHighHumidity: 'Humidité élevée. Portez des vêtements respirants.',
        recLowHumidity: 'Air sec. Buvez suffisamment d’eau.',
        recWindy: 'Temps venteux. Prudence à l’extérieur.',
        recUv: 'Protégez-vous des UV avec de la crème solaire et des lunettes.',
        recEnjoy: 'Profitez de votre journée. Le temps est agréable.',
        sunriseSunset: (sr, ss, dl) => `Lever du soleil à ${sr}, coucher à ${ss}, durée du jour ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `Prévisions horaires : heure suivante ${nextT} ${u}, maximum sur 24 heures ${peakT} ${u}, risque de pluie ${peakRain} pour cent.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `Prévisions de pluie : ${p} pour cent sur 24 heures avec ${mm24} millimètres. Total sur 7 jours de ${mmWeek} millimètres sur ${days} jours.`,
        aqiAndUv: (aqi, uv) =>
          `Indice de qualité de l'air ${aqi !== undefined ? Math.round(aqi) : 'indisponible'}, indice UV ${uv !== undefined ? uv.toFixed(1) : 'indisponible'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `Prévisions sur 7 jours : maximale de ${highT} ${u} et minimale de ${lowT} ${u}.`,
        clothingPrefix: 'Conseil vestimentaire :',
        clothingHot: 'Portez des vêtements légers en coton.',
        clothingCool: 'Portez un pull ou une veste chaude.',
        clothingMild: 'Une tenue décontractée est idéale.',
        clothingRain: 'Prenez un parapluie ou un imperméable.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `Prévisions pour demain : maximale de ${tMax} ${u}, minimale de ${tMin} ${u}, avec ${tomCond}.`,
        closing: 'Prenez soin de vous et passez une excellente journée !',
      }
    case 'de-DE':
      return {
        unitWord: unit === 'C' ? 'Grad Celsius' : 'Grad Fahrenheit',
        intro: (city, country) =>
          `Hallo! Ich bin Vennela, deine WeatherVerse-Assistentin. Hier ist der vollständige heutige Wetterbericht für ${city}, ${country}.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `Die aktuelle Temperatur beträgt ${t} ${u}. Wetterlage: ${cond}. Gefühlt wie ${fl} ${u}. Luftfeuchtigkeit ${hum} Prozent. Windgeschwindigkeit ${wind} Kilometer pro Stunde, Niederschlag ${precip} Millimeter.`,
        warningsHeader: 'Wetterwarnungen:',
        noWarnings: 'Keine größeren Wetterwarnungen für heute erkannt.',
        warnThunderstorm: 'Gewitterbedingungen gemeldet. Bleib drinnen.',
        warnRain: 'Regen erwartet. Nimm einen Regenschirm mit.',
        warnHeat: 'Hohe Temperaturen! Trinke ausreichend Wasser.',
        warnCold: 'Sehr niedrige Temperaturen. Zieh dich warm an.',
        warnWind: 'Starker Wind. Sei draußen vorsichtig.',
        recsHeader: 'Empfehlungen:',
        recThunderstorm: 'Gewitterwarnung. Vermeide Aktivitäten im Freien.',
        recUmbrella: (p) => `Regenschirm mitnehmen. Regenwahrscheinlichkeit ${p} Prozent.`,
        recHydrate: 'Regelmäßig Wasser trinken.',
        recWarmClothes: 'Warme Kleidung oder Jacke tragen.',
        recHighHumidity: 'Hohe Luftfeuchtigkeit. Atmungsaktive Kleidung tragen.',
        recLowHumidity: 'Trockene Luft. Genug Wasser trinken.',
        recWindy: 'Windiges Wetter. Vorsicht im Freien.',
        recUv: 'UV-Schutz beachten: Sonnencreme und Sonnenbrille verwenden.',
        recEnjoy: 'Genieße deinen Tag. Das Wetter ist angenehm.',
        sunriseSunset: (sr, ss, dl) => `Sonnenaufgang ${sr}, Sonnenuntergang ${ss}, Tageslicht ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `Stundenprognose: nächste Stunde ${nextT} ${u}, 24-Stunden-Maximum ${peakT} ${u}, Regenrisiko ${peakRain} Prozent.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `Regenvorhersage: ${p} Prozent in 24 Stunden mit ${mm24} Millimetern. Wochensumme ${mmWeek} Millimeter an ${days} Tagen.`,
        aqiAndUv: (aqi, uv) =>
          `Luftqualitätsindex ${aqi !== undefined ? Math.round(aqi) : 'nicht verfügbar'}, UV-Index ${uv !== undefined ? uv.toFixed(1) : 'nicht verfügbar'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `7-Tage-Prognose: Wochenmaximum ${highT} ${u} und Minimum ${lowT} ${u}.`,
        clothingPrefix: 'Kleidungsempfehlung:',
        clothingHot: 'Trage leichte, atmungsaktive Kleidung.',
        clothingCool: 'Ein Pullover oder eine Jacke ist empfehlenswert.',
        clothingMild: 'Bequeme Alltagskleidung passt perfekt.',
        clothingRain: 'Nimm einen Regenschirm mit.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `Morgen: Höchsttemperatur ${tMax} ${u}, Tiefsttemperatur ${tMin} ${u}, erwartetes Wetter ${tomCond}.`,
        closing: 'Bleib sicher und hab einen wunderbaren Tag!',
      }
    case 'ja-JP':
      return {
        unitWord: unit === 'C' ? '度' : '華氏度',
        intro: (city, country) =>
          `こんにちは！ウェザーバースのベネラです。${city}、${country}の本日の詳しい天気予報をお伝えします。`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `現在の気温は${t}${u}、天気は${cond}です。体感温度は${fl}${u}、湿度は${hum}パーセント、風速は時速${wind}キロメートル、降水量は${precip}ミリメートルです。`,
        warningsHeader: '気象警報:',
        noWarnings: '本日の大きな気象警報はありません。',
        warnThunderstorm: '雷雨が発生しています。屋内でお過ごしください。',
        warnRain: '雨が予想されます。傘をお持ちください。',
        warnHeat: '高温注意。こまめに水分補給をしてください。',
        warnCold: '厳しい寒さです。暖かい服装でお出かけください。',
        warnWind: '強風注意。外出時はお気をつけください。',
        recsHeader: 'アドバイス:',
        recThunderstorm: '雷雨警報。屋外活動はお控えください。',
        recUmbrella: (p) => `傘をお持ちください。降水確率は${p}パーセントです。`,
        recHydrate: '水分補給を心がけましょう。',
        recWarmClothes: '暖かいジャケットやセーターを着用してください。',
        recHighHumidity: '湿度が高いです。通気性の良い服装がおすすめです。',
        recLowHumidity: '空気が乾燥しています。水分を十分に摂ってください。',
        recWindy: '風が強いです。周囲にご注意ください。',
        recUv: '紫外線対策として日焼け止めやサングラスをご使用ください。',
        recEnjoy: '穏やかな天気です。素敵な一日をお過ごしください。',
        sunriseSunset: (sr, ss, dl) => `日の出は${sr}、日の入りは${ss}、日照時間は${dl}です。`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `時間ごとの予報: 次の時間は${nextT}${u}、24時間の最高は${peakT}${u}、降水確率は${peakRain}パーセントです。`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `降水予測: 24時間以内の降水確率は${p}パーセント、予想降水量は${mm24}ミリメートル、週間では${days}日間で合計${mmWeek}ミリメートルです。`,
        aqiAndUv: (aqi, uv) =>
          `空気質指数は${aqi !== undefined ? Math.round(aqi) : '不明'}、UV指数は${uv !== undefined ? uv.toFixed(1) : '不明'}です。`,
        weeklyForecast: (highT, lowT, u) =>
          `7日間の予報: 週間の最高気温は${highT}${u}、最低気温は${lowT}${u}です。`,
        clothingPrefix: '服装アドバイス:',
        clothingHot: '通気性の良い軽い服装がおすすめです。',
        clothingCool: 'セーターや上着がおすすめです。',
        clothingMild: '快適な普段着で問題ありません。',
        clothingRain: '傘を忘れずにお持ちください。',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `明日の予報: 最高気温は${tMax}${u}、最低気温は${tMin}${u}、天気は${tomCond}の見込みです。`,
        closing: 'お気をつけて、良い一日をお過ごしください！',
      }
    case 'ar-SA':
      return {
        unitWord: unit === 'C' ? 'درجة مئوية' : 'درجة فهرنهايت',
        intro: (city, country) =>
          `مرحباً! أنا فينيلا، مساعدتك الشخصية في ويذر فيرس. هذا هو تقرير الطقس الكامل لليوم في ${city}، ${country}.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `درجة الحرارة الحالية ${t} ${u} والطقس ${cond}. الإحساس الفعلي ${fl} ${u}. الرطوبة ${hum} بالمئة، سرعة الرياح ${wind} كيلومتر في الساعة، والأمطار ${precip} مليمتر.`,
        warningsHeader: 'تنبيهات الطقس:',
        noWarnings: 'لا توجد تنبيهات جوية خطيرة لليوم.',
        warnThunderstorm: 'توجد عواصف رعدية حالياً. ابقَ في الداخل بأمان.',
        warnRain: 'يتوقع هطول أمطار. احمل مظلة عند الخروج.',
        warnHeat: 'درجات حرارة مرتفعة! اشرب الكثير من الماء.',
        warnCold: 'درجات حرارة منخفضة جداً. ارتدِ ملابس دافئة.',
        warnWind: 'رياح قوية. يرجى توخي الحذر في الخارج.',
        recsHeader: 'التوصيات الذكية:',
        recThunderstorm: 'تنبيه عاصفة رعدية. تجنب الأنشطة الخارجية.',
        recUmbrella: (p) => `احمل مظلة. احتمال المطر ${p} بالمئة.`,
        recHydrate: 'حافظ على ترطيب جسمك واشرب الماء بانتظام.',
        recWarmClothes: 'ارتدِ سترة أو ملابس دافئة.',
        recHighHumidity: 'الرطوبة عالية. ارتدِ ملابس قطنية مريحة.',
        recLowHumidity: 'الهواء جاف. اشرب كمية كافية من الماء.',
        recWindy: 'أجواء عاصفة. انتبه أثناء التواجد بالخارج.',
        recUv: 'احمِ نفسك من الأشعة فوق البنفسجية باستخدام واقي الشمس.',
        recEnjoy: 'استمتع بيومك. الأجواء اليوم مريحة ومناسبة للأنشطة.',
        sunriseSunset: (sr, ss, dl) => `الشروق الساعة ${sr}، الغروب الساعة ${ss}، ومدة النهار ${dl}.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `التوقعات الساعية: الساعة القادمة ${nextT} ${u}، وأعلى حرارة خلال 24 ساعة ${peakT} ${u} واحتمال المطر ${peakRain} بالمئة.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `توقعات الأمطار: احتمال ${p} بالمئة خلال 24 ساعة بمقدار ${mm24} مليمتر، وإجمالي الأسبوع ${mmWeek} مليمتر خلال ${days} أيام.`,
        aqiAndUv: (aqi, uv) =>
          `مؤشر جودة الهواء ${aqi !== undefined ? Math.round(aqi) : 'غير متوفر'} ومؤشر الأشعة فوق البنفسجية ${uv !== undefined ? uv.toFixed(1) : 'غير متوفر'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `توقعات 7 أيام: العظمى خلال الأسبوع ${highT} ${u} والصغرى ${lowT} ${u}.`,
        clothingPrefix: 'نصيحة الملابس:',
        clothingHot: 'ارتدِ ملابس قطنية خفيفة.',
        clothingCool: 'ارتدِ سترة أو معطفاً دافئاً.',
        clothingMild: 'الملابس اليومية المريحة مناسبة.',
        clothingRain: 'احمل مظلة للحماية من المطر.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `توقعات الغد: العظمى ${tMax} ${u}، الصغرى ${tMin} ${u}، والطقس المتوقع ${tomCond}.`,
        closing: 'دمتم بأمان وأتمنى لكم يوماً سعيداً!',
      }
    case 'en-IN':
    default:
      return {
        unitWord: unit === 'C' ? 'degrees Celsius' : 'degrees Fahrenheit',
        intro: (city, country) =>
          `Hello! I'm Vennela, your personal WeatherVerse assistant. Here is today's complete weather report for ${city}, ${country}.`,
        current: (t, u, cond, fl, hum, wind, precip) =>
          `The current temperature is ${t} ${u}. The weather condition is ${cond}. Feels like ${fl} ${u}. Humidity is ${hum} percent. Wind speed is ${wind} kilometres per hour. Precipitation is ${precip} millimetres.`,
        warningsHeader: 'Here are your weather warnings.',
        noWarnings: 'No major weather warnings were detected in the available forecast.',
        warnThunderstorm: 'Thunderstorm conditions are currently reported. Stay indoors safely.',
        warnRain: 'Rain is reported or expected. Carry an umbrella.',
        warnHeat: 'High temperature! Stay hydrated and avoid prolonged sun exposure.',
        warnCold: 'Very low temperature. Wear warm clothes.',
        warnWind: 'Strong winds are currently reported. Take care outdoors.',
        recsHeader: 'Here are my smart recommendations.',
        recThunderstorm: 'Thunderstorm alert. Avoid outdoor activities during thunderstorms.',
        recUmbrella: (p) =>
          `Carry an umbrella. Rain is possible with up to ${p} percent probability in the next few hours.`,
        recHydrate: 'Stay hydrated. It is hot outside, drink water regularly.',
        recWarmClothes: 'Wear warm clothes. The temperature is low, wear a jacket outdoors.',
        recHighHumidity: 'High humidity. Wear breathable clothing and stay comfortable.',
        recLowHumidity: 'Low humidity. The air is dry, drink enough water.',
        recWindy: 'Windy conditions. Be careful around trees and loose objects.',
        recUv: 'Protect yourself from UV. Use sunscreen and wear sunglasses outdoors.',
        recEnjoy: 'Enjoy your day. Current weather conditions look comfortable for outdoor activities.',
        sunriseSunset: (sr, ss, dl) =>
          `Sunrise is at ${sr}, sunset is at ${ss}, with ${dl} of daylight.`,
        hourlyForecast: (nextT, peakT, peakRain, u) =>
          `Hourly forecast: next hour is ${nextT} ${u}, peaking at ${peakT} ${u} over 24 hours with ${peakRain} percent peak rain chance.`,
        rainfallPrediction: (p, mm24, mmWeek, days) =>
          `Rainfall prediction: ${p} percent peak chance in the next 24 hours with ${mm24} millimetres expected, and ${mmWeek} millimetres total across ${days} rainy days this week.`,
        aqiAndUv: (aqi, uv) =>
          `Air quality index is ${aqi !== undefined ? Math.round(aqi) : 'unavailable'}, and UV index is ${uv !== undefined ? uv.toFixed(1) : 'unavailable'}.`,
        weeklyForecast: (highT, lowT, u) =>
          `7-day outlook: weekly high of ${highT} ${u} and low of ${lowT} ${u}.`,
        clothingPrefix: 'Smart clothing advice:',
        clothingHot: 'Wear light, breathable cotton or linen clothing.',
        clothingCool: 'A warm knit sweater or jacket is recommended today.',
        clothingMild: 'Comfortable casual wear is ideal for today.',
        clothingRain: 'Carry an umbrella and wear water-resistant footwear.',
        tomorrow: (tMax, tMin, u, tomCond) =>
          `Now, tomorrow's forecast. Tomorrow's maximum temperature will be ${tMax} ${u}. The minimum temperature will be ${tMin} ${u}. The expected weather condition is ${tomCond}.`,
        closing: 'Stay safe and have a wonderful day!',
      }
  }
}


const DAILY_FORECAST_HEADERS: Record<VennelaLangCode, string> = {
  'en-IN': 'Here is the seven-day forecast.',
  'te-IN': 'ఇప్పుడు రాబోయే ఏడు రోజుల వాతావరణ అంచనా.',
  'hi-IN': 'अब अगले सात दिनों का मौसम पूर्वानुमान सुनिए।',
  'kn-IN': 'ಮುಂದಿನ ಏಳು ದಿನಗಳ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ಇಲ್ಲಿದೆ.',
  'ta-IN': 'அடுத்த ஏழு நாட்களுக்கான வானிலை முன்னறிவிப்பு இதோ.',
  'ml-IN': 'അടുത്ത ഏഴ് ദിവസങ്ങളിലെ കാലാവസ്ഥാ പ്രവചനം ഇതാ.',
  'mr-IN': 'पुढील सात दिवसांचा हवामान अंदाज असा आहे.',
  'bn-IN': 'আগামী সাত দিনের আবহাওয়ার পূর্বাভাস শুনুন।',
  'es-ES': 'Este es el pronóstico para los próximos siete días.',
  'fr-FR': 'Voici les prévisions météorologiques pour les sept prochains jours.',
  'de-DE': 'Hier ist die Wettervorhersage für die nächsten sieben Tage.',
  'ja-JP': 'これから7日間の天気予報です。',
  'ar-SA': 'إليك توقعات الطقس للأيام السبعة القادمة.',
}

function getDailyForecastLine(
  lang: VennelaLangCode,
  day: string,
  high: number,
  low: number,
  condition: string,
  rainProbability: number | undefined,
  unitWord: string
): string {
  const rain = rainProbability === undefined
    ? ''
    : {
        'en-IN': ` Rain probability ${rainProbability} percent.`,
        'te-IN': ` వర్షం పడే అవకాశం ${rainProbability} శాతం.`,
        'hi-IN': ` बारिश की संभावना ${rainProbability} प्रतिशत है।`,
        'kn-IN': ` ಮಳೆಯ ಸಾಧ್ಯತೆ ಶೇಕಡಾ ${rainProbability}.`,
        'ta-IN': ` மழை பெய்ய ${rainProbability} சதவீதம் வாய்ப்புள்ளது.`,
        'ml-IN': ` മഴയ്ക്ക് ${rainProbability} ശതമാനം സാധ്യതയുണ്ട്.`,
        'mr-IN': ` पावसाची शक्यता ${rainProbability} टक्के आहे.`,
        'bn-IN': ` বৃষ্টির সম্ভাবনা ${rainProbability} শতাংশ।`,
        'es-ES': ` La probabilidad de lluvia es del ${rainProbability} por ciento.`,
        'fr-FR': ` Le risque de pluie est de ${rainProbability} pour cent.`,
        'de-DE': ` Die Regenwahrscheinlichkeit beträgt ${rainProbability} Prozent.`,
        'ja-JP': ` 降水確率は${rainProbability}パーセントです。`,
        'ar-SA': ` احتمال هطول المطر ${rainProbability} بالمئة.`,
      }[lang]

  const lines: Record<VennelaLangCode, string> = {
    'en-IN': `${day}: ${condition}. High ${high} ${unitWord}, low ${low} ${unitWord}.${rain}`,
    'te-IN': `${day}: ${condition}. గరిష్ఠ ఉష్ణోగ్రత ${high} ${unitWord}, కనిష్ఠ ఉష్ణోగ్రత ${low} ${unitWord}.${rain}`,
    'hi-IN': `${day}: ${condition}। अधिकतम तापमान ${high} ${unitWord}, न्यूनतम तापमान ${low} ${unitWord}।${rain}`,
    'kn-IN': `${day}: ${condition}. ಗರಿಷ್ಠ ತಾಪಮಾನ ${high} ${unitWord}, ಕನಿಷ್ಠ ತಾಪಮಾನ ${low} ${unitWord}.${rain}`,
    'ta-IN': `${day}: ${condition}. அதிகபட்ச வெப்பநிலை ${high} ${unitWord}, குறைந்தபட்ச வெப்பநிலை ${low} ${unitWord}.${rain}`,
    'ml-IN': `${day}: ${condition}. കൂടിയ താപനില ${high} ${unitWord}, കുറഞ്ഞ താപനില ${low} ${unitWord}.${rain}`,
    'mr-IN': `${day}: ${condition}. कमाल तापमान ${high} ${unitWord}, किमान तापमान ${low} ${unitWord}.${rain}`,
    'bn-IN': `${day}: ${condition}। সর্বোচ্চ তাপমাত্রা ${high} ${unitWord}, সর্বনিম্ন তাপমাত্রা ${low} ${unitWord}।${rain}`,
    'es-ES': `${day}: ${condition}. Máxima de ${high} ${unitWord} y mínima de ${low} ${unitWord}.${rain}`,
    'fr-FR': `${day} : ${condition}. Maximum de ${high} ${unitWord} et minimum de ${low} ${unitWord}.${rain}`,
    'de-DE': `${day}: ${condition}. Höchstwert ${high} ${unitWord}, Tiefstwert ${low} ${unitWord}.${rain}`,
    'ja-JP': `${day}は${condition}。最高気温は${high}${unitWord}、最低気温は${low}${unitWord}です。${rain}`,
    'ar-SA': `${day}: ${condition}. العظمى ${high} ${unitWord} والصغرى ${low} ${unitWord}.${rain}`,
  }
  return lines[lang]
}

export function buildVennelaSpeechChunks(input: ReportInput): string[] {
  const {
    lang,
    city,
    country,
    temp,
    feelsLike,
    humidity,
    windSpeed,
    precipitation,
    rainProb,
    next24hRainMm,
    weekRainMm,
    rainyDays,
    weatherCode,
    aqi,
    uvIndex,
    sunrise,
    sunset,
    daylight,
    hourlySummary,
    weeklySummary,
    dailyForecast,
    unit,
    tomorrow,
  } = input

  const convert = (val: number) =>
    unit === 'C' ? Math.round(val) : Math.round((val * 9) / 5 + 32)

  const tpl = getFullLangTemplates(lang, unit)
  const condition = CONDITION_TRANSLATIONS[lang][getWeatherCodeKey(weatherCode)]
  const tomorrowCondition = tomorrow
    ? CONDITION_TRANSLATIONS[lang][getWeatherCodeKey(tomorrow.weatherCode)]
    : ''

  const t = convert(temp)
  const fl = convert(feelsLike)

  const stormyCodes = [95, 96, 99]
  const rainyCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]

  const warnings: string[] = []
  if (stormyCodes.includes(weatherCode)) warnings.push(tpl.warnThunderstorm)
  else if (rainyCodes.includes(weatherCode) || precipitation > 0) warnings.push(tpl.warnRain)
  if (temp >= 35) warnings.push(tpl.warnHeat)
  if (temp <= 10) warnings.push(tpl.warnCold)
  if (windSpeed >= 40) warnings.push(tpl.warnWind)

  const recs: string[] = []
  if (stormyCodes.includes(weatherCode)) recs.push(tpl.recThunderstorm)
  else if (rainyCodes.includes(weatherCode) || precipitation > 0 || rainProb >= 60) {
    recs.push(tpl.recUmbrella(rainProb))
  }
  if (temp >= 32) recs.push(tpl.recHydrate)
  if (temp <= 15) recs.push(tpl.recWarmClothes)
  if (humidity >= 80) recs.push(tpl.recHighHumidity)
  else if (humidity <= 30) recs.push(tpl.recLowHumidity)
  if (windSpeed >= 25) recs.push(tpl.recWindy)
  if (uvIndex !== undefined && uvIndex >= 6) recs.push(tpl.recUv)
  if (recs.length === 0) recs.push(tpl.recEnjoy)

  const clothingBase =
    temp >= 28 ? tpl.clothingHot : temp < 18 ? tpl.clothingCool : tpl.clothingMild
  const clothingFull =
    rainProb >= 45 || precipitation > 0 ? `${clothingBase} ${tpl.clothingRain}` : clothingBase

  const chunks = [
    tpl.intro(city, country),
    tpl.current(t, tpl.unitWord, condition, fl, humidity, windSpeed, precipitation),
  ]

  if (sunrise && sunset && daylight) {
    chunks.push(tpl.sunriseSunset(sunrise, sunset, daylight))
  }

  if (hourlySummary) {
    chunks.push(
      tpl.hourlyForecast(
        convert(hourlySummary.nextTemp),
        convert(hourlySummary.peakTemp),
        hourlySummary.peakRainProb,
        tpl.unitWord
      )
    )
  }

  chunks.push(tpl.rainfallPrediction(rainProb, next24hRainMm, weekRainMm, rainyDays))
  chunks.push(tpl.aqiAndUv(aqi, uvIndex))

  if (weeklySummary) {
    chunks.push(
      tpl.weeklyForecast(
        convert(weeklySummary.highTemp),
        convert(weeklySummary.lowTemp),
        tpl.unitWord
      )
    )
  }

  if (dailyForecast?.length) {
    chunks.push(DAILY_FORECAST_HEADERS[lang])
    dailyForecast.forEach((day) => {
      const dayCondition = CONDITION_TRANSLATIONS[lang][getWeatherCodeKey(day.weatherCode)]
      chunks.push(
        getDailyForecastLine(
          lang,
          day.day,
          convert(day.maxTemp),
          convert(day.minTemp),
          dayCondition,
          day.rainProbability,
          tpl.unitWord
        )
      )
    })
  }

  chunks.push(`${tpl.warningsHeader} ${warnings.length > 0 ? warnings.join(' ') : tpl.noWarnings}`)
  chunks.push(`${tpl.recsHeader} ${recs.join(' ')} ${tpl.clothingPrefix} ${clothingFull}`)

  if (tomorrow) {
    chunks.push(
      `${tpl.tomorrow(convert(tomorrow.maxTemp), convert(tomorrow.minTemp), tpl.unitWord, tomorrowCondition)} ${tpl.closing}`
    )
  } else {
    chunks.push(tpl.closing)
  }

  return chunks
}

export function buildVennelaQueryChunks(
  transcript: string,
  input: ReportInput
): string[] {
  const lower = transcript.toLowerCase()
  const { lang, city, temp, feelsLike, rainProb, precipitation, aqi, uvIndex, unit, tomorrow } = input
  const convert = (val: number) =>
    unit === 'C' ? Math.round(val) : Math.round((val * 9) / 5 + 32)
  const phrases = getLocalizedPhrases(lang, unit)
  const t = convert(temp)
  const fl = convert(feelsLike)

  const asksRain =
    /(rain|umbrella|shower|drizzle|precipitation|వర్షం|గొడుగు|बारिश|छाता|ಮಳೆ|ಛತ್ರಿ|மழை|குடை|മഴ|पाऊस|বৃষ্টি|lluvia|pluie|regen|雨|مطر)/.test(
      lower
    )
  const asksCloth =
    /(wear|cloth|outfit|jacket|sweater|shirt|బట్టలు|దుస్తులు|कपड़े|पहने|ಬಟ್ಟೆ|உடை|വസ്ത്രം|कपडे|পোশাক|ropa|vêtements|kleidung|服|ملابس)/.test(
      lower
    )
  const asksAqi =
    /(air|aqi|pollution|uv|quality|గాలి|కాలుష్యం|हवा|वायु|प्रदूषण|ಗಾಳಿ|காற்று|വായു|বায়ু|aire|luft|空気|هواء)/.test(
      lower
    )
  const asksTemp =
    /(temp|temperature|hot|cold|warm|heat|ఉష్ణోగ్రత|వేడి|చలి|तापमान|गर्मी|ठंड|ತಾಪಮಾನ|வெப்பநிலை|താപനില|तापमान|তাপমাত্রা|temperatura|température|temperatur|気温|حرارة)/.test(
      lower
    )
  const asksTomorrow =
    /(tomorrow|రేపు|कल|ನಾಳೆ|நாளை|നാളെ|उद्या|আগামীকাল|mañana|demain|morgen|明日|غداً)/.test(
      lower
    )

  if (asksRain) {
    switch (lang) {
      case 'te-IN':
        return [
          `${city} లో నేటి వర్షపు అంచనా: రాబోయే 24 గంటల్లో వర్షం పడే అవకాశం ${rainProb} శాతం ఉంది, ప్రస్తుత వర్షపాతం ${precipitation} మిల్లీమీటర్లు. ${rainProb >= 45 ? phrases.rainWarn : phrases.noWarning}`,
        ]
      case 'hi-IN':
        return [
          `${city} में आज बारिश की संभावना ${rainProb} प्रतिशत है और वर्तमान वर्षा ${precipitation} मिलीमीटर है। ${rainProb >= 45 ? phrases.rainWarn : phrases.noWarning}`,
        ]
      case 'kn-IN':
        return [
          `${city} ನಲ್ಲಿ ಇಂದು ಮಳೆ ಬರುವ ಸಾಧ್ಯತೆ ಶೇಕಡಾ ${rainProb} ರಷ್ಟಿದೆ. ${rainProb >= 45 ? phrases.rainWarn : phrases.noWarning}`,
        ]
      case 'ta-IN':
        return [
          `${city} நகரத்தில் இன்று மழை பெய்ய ${rainProb} சதவீதம் வாய்ப்புள்ளது. ${rainProb >= 45 ? phrases.rainWarn : phrases.noWarning}`,
        ]
      default:
        if (lang === 'en-IN') {
          return [
            `Today's rainfall prediction for ${city}: peak rain chance is ${rainProb} percent with ${precipitation} millimetres currently recorded. ${rainProb >= 45 ? phrases.rainWarn : phrases.noWarning}`,
          ]
        }
    }
  }

  if (asksCloth) {
    const prefix: Record<VennelaLangCode, string> = {
      'en-IN': `For ${city} today at ${t} ${phrases.unitWord}:`,
      'te-IN': `${city} లో నేటి ${t} ${phrases.unitWord} వాతావరణానికి:`,
      'hi-IN': `${city} में आज ${t} ${phrases.unitWord} के लिए:`,
      'kn-IN': `${city} ನಲ್ಲಿ ಇಂದಿನ ${t} ${phrases.unitWord} ಹವಾಮಾನಕ್ಕೆ:`,
      'ta-IN': `${city} நகரத்தில் இன்றைய ${t} ${phrases.unitWord} வானிலைக்கு:`,
      'ml-IN': `${city} നഗരത്തിലെ ഇന്നത്തെ വസ്ത്രധാരണ നിർദ്ദേശം:`,
      'mr-IN': `${city} साठी आजच्या कपड्यांची शिफारस:`,
      'bn-IN': `${city}-এর আজকের পোশাকের পরামর্শ:`,
      'es-ES': `Recomendación de ropa para ${city} hoy:`,
      'fr-FR': `Conseil vestimentaire pour ${city} aujourd'hui :`,
      'de-DE': `Kleidungsempfehlung für ${city} heute:`,
      'ja-JP': `${city}の本日の服装アドバイス：`,
      'ar-SA': `نصيحة الملابس لمدينة ${city} اليوم:`,
    }
    return [`${prefix[lang]} ${getLocalizedClothingText(input, phrases)}`]
  }

  if (asksAqi && aqi !== undefined) {
    const aqiRounded = Math.round(aqi)
    const uvVal = uvIndex !== undefined ? uvIndex.toFixed(1) : '0'
    switch (lang) {
      case 'te-IN':
        return [`${city} లో నేటి గాలి నాణ్యత సూచిక ${aqiRounded} మరియు యూవీ సూచిక ${uvVal}.`]
      case 'hi-IN':
        return [`${city} में आज वायु गुणवत्ता सूचकांक ${aqiRounded} और यूवी इंडेक्स ${uvVal} है।`]
      case 'kn-IN':
        return [`${city} ನಲ್ಲಿ ಇಂದಿನ ವಾಯು ಗುಣಮಟ್ಟ ಸೂಚ್ಯಂಕ ${aqiRounded} ಮತ್ತು ಯುವಿ ಸೂಚ್ಯಂಕ ${uvVal}.`]
      case 'ta-IN':
        return [`${city} நகரத்தில் இன்றைய காற்றுத் தரக் குறியீடு ${aqiRounded} மற்றும் புற ஊதா குறியீடு ${uvVal}.`]
      default:
        if (lang === 'en-IN') {
          return [`Today's air quality index in ${city} is ${aqiRounded}, and the UV index is ${uvVal}.`]
        }
    }
  }

  if (asksTemp) {
    switch (lang) {
      case 'te-IN':
        return [`${city} లో నేటి ఉష్ణోగ్రత ${t} ${phrases.unitWord}, అనుభూతి ఉష్ణోగ్రత ${fl} ${phrases.unitWord}.`]
      case 'hi-IN':
        return [`${city} में आज तापमान ${t} ${phrases.unitWord} है और यह ${fl} ${phrases.unitWord} जैसा महसूस हो रहा है।`]
      case 'kn-IN':
        return [`${city} ನಲ್ಲಿ ಇಂದಿನ ತಾಪಮಾನ ${t} ${phrases.unitWord}, ಅನುಭವವಾಗುವ ತಾಪಮಾನ ${fl} ${phrases.unitWord}.`]
      case 'ta-IN':
        return [`${city} நகரத்தில் இன்றைய வெப்பநிலை ${t} ${phrases.unitWord}, உணரப்படும் வெப்பநிலை ${fl} ${phrases.unitWord}.`]
      default:
        if (lang === 'en-IN') {
          return [`Today's temperature in ${city} is ${t} ${phrases.unitWord}, and it feels like ${fl} ${phrases.unitWord}.`]
        }
    }
  }

  if (asksTomorrow && tomorrow) {
    const tMax = convert(tomorrow.maxTemp)
    const tMin = convert(tomorrow.minTemp)
    const tomCond = CONDITION_TRANSLATIONS[lang][getWeatherCodeKey(tomorrow.weatherCode)]
    switch (lang) {
      case 'te-IN':
        return [`${city} లో రేపటి అంచనా: గరిష్టం ${tMax} ${phrases.unitWord}, కనిష్టం ${tMin} ${phrases.unitWord}, వాతావరణం ${tomCond}.`]
      case 'hi-IN':
        return [`${city} में कल का मौसम: अधिकतम ${tMax} ${phrases.unitWord}, न्यूनतम ${tMin} ${phrases.unitWord}, मौसम ${tomCond} रहेगा।`]
      case 'kn-IN':
        return [`${city} ನಲ್ಲಿ ನಾಳೆಯ ಹವಾಮಾನ: ಗರಿಷ್ಠ ${tMax} ${phrases.unitWord}, ಕನಿಷ್ಠ ${tMin} ${phrases.unitWord}, ${tomCond}.`]
      case 'ta-IN':
        return [`${city} நகரத்தில் நாளைய வானிலை: அதிகபட்சம் ${tMax} ${phrases.unitWord}, குறைந்தபட்சம் ${tMin} ${phrases.unitWord}, ${tomCond}.`]
      default:
        if (lang === 'en-IN') {
          return [`Tomorrow in ${city}: high of ${tMax} ${phrases.unitWord}, low of ${tMin} ${phrases.unitWord}, with ${tomCond}.`]
        }
    }
  }

  // Fallback: deliver today's complete weather report strictly in the active language
  return buildVennelaSpeechChunks(input)
}
