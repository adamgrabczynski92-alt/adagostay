/* Weather labels and local guides, in the same languages as the apartment pages. */
(() => {
  'use strict';

  const localGuides = {
    pl: { castle: 'nocleg-blisko-zamku-ksiaz', indoors: 'walbrzych-z-dziecmi-w-deszcz', rainy: 'szczawno-zdroj-gdy-pada-deszcz' },
    en: { castle: 'accommodation-near-ksiaz-castle', indoors: 'walbrzych-with-kids-on-a-rainy-day', rainy: 'szczawno-zdroj-on-a-rainy-day' },
    de: { castle: 'unterkunft-nahe-schloss-fuerstenstein', indoors: 'walbrzych-mit-kindern-bei-regen', rainy: 'szczawno-zdroj-bei-regen' },
    cz: { castle: 'ubytovani-u-zamku-ksiaz', indoors: 'valbrich-s-detmi-za-deste', rainy: 'szczawno-zdroj-za-deste' },
    ua: { castle: 'de-zhyty-bilia-zamku-ksionzh', indoors: 'valbzhykh-z-ditmy-u-doshch', rainy: 'shchavno-zdrui-u-doshch' }
  };

  const routeOrigin = {
    'szczawno-zdroj': 'Górna 5, 58-310 Szczawno-Zdrój, Polska',
    walbrzych: 'Bohaterów Getta 11/15, 58-304 Wałbrzych, Polska'
  };
  const places = {
    park: { guide: 'park', walking: true, destination: 'Park Zdrojowy im. Henryka Wieniawskiego, Szczawno-Zdrój, Polska' },
    castle: { guide: 'castle', destination: 'Zamek Książ, Wałbrzych, Polska' },
    palm: { guide: 'rainy', destination: 'Palmiarnia, Wrocławska 158, Wałbrzych, Polska' },
    mine: { guide: 'indoors', destination: 'Stara Kopalnia, Wysockiego 29, Wałbrzych, Polska' },
    pumpRoom: { guide: 'rainy', walking: true, destination: 'Pijalnia Wód Mineralnych, Kościuszki 23, Szczawno-Zdrój, Polska' },
    promenade: { guide: 'rainy', walking: true, destination: 'Hala Spacerowa, Szczawno-Zdrój, Polska' },
    storm: { guide: 'rainy' }
  };

  const versions = {
    pl: {
      locale: 'pl-PL',
      title: { 'szczawno-zdroj': 'Pogoda w Szczawnie-Zdroju', walbrzych: 'Pogoda w Wałbrzychu' },
      today: 'Dziś', tomorrow: 'Jutro', outlook: 'Prognoza na 3 dni', idea: 'Pomysł na dzień',
      rain: 'Opady', chance: 'Szansa opadów', temperature: 'Temperatura', low: 'Minimum', high: 'Maksimum',
      loading: 'Pobieramy prognozę…', unavailable: 'Prognoza chwilowo niedostępna.', retry: 'Spróbuj ponownie',
      updated: 'Aktualizacja', source: 'Dane pogodowe', fullForecast: 'Pełna prognoza',
      directions: 'Pokaż trasę', guides: { park: 'Spacer po uzdrowisku', castle: 'Zaplanuj wizytę w Książu', rainy: 'Co robić, gdy pada?', indoors: 'Porównaj atrakcje' },
      conditions: { clear: 'Pogodnie', cloud: 'Pochmurno', rain: 'Deszcz', snow: 'Śnieg', storm: 'Burze', mixed: 'Przelotne opady', fog: 'Mgła' },
      plans: {
        park: ['Spacer po Parku Zdrojowym', 'Od Pijalni Wód przejdź pod drewnianymi łukami Hali Spacerowej. Dalej parkowe aleje prowadzą w głąb uzdrowiska.'],
        castle: ['Spacer wokół Zamku Książ', 'Zacznij od spaceru w okolicy zamku. W poradniku znajdziesz wskazówki dojazdu z apartamentu Gold.'],
        palm: ['Pod szklanym dachem Palmiarni', 'Między palmami możesz spacerować we własnym tempie. Sprawdź dojazd i godziny zwiedzania.'],
        mine: ['Wizyta w Starej Kopalni', 'Wybierz zwiedzanie z przewodnikiem albo doświadczenia w centrum nauki SOWA. Sprawdź godziny wejść.'],
        pumpRoom: ['Pijalnia Wód i Hala Spacerowa', 'Spróbuj wody w Pijalni, a potem przejdź pod dachem sąsiedniej Hali Spacerowej. Na herbatę zajrzyj na deptak.'],
        promenade: ['Spacer pod dachem Hali Spacerowej', 'Wybierz krótki odcinek przy Pijalni Wód. Kiedy się przejaśni, możesz przedłużyć spacer o park.'],
        storm: ['Zaplanuj zwiedzanie po burzy', 'Porównaj Palmiarnię i Starą Kopalnię. Z wyjściem poczekaj, aż burza minie.']
      }
    },
    en: {
      locale: 'en-GB',
      title: { 'szczawno-zdroj': 'Weather in Szczawno-Zdrój', walbrzych: 'Weather in Wałbrzych' },
      today: 'Today', tomorrow: 'Tomorrow', outlook: '3-day forecast', idea: 'An idea for the day',
      rain: 'Precipitation', chance: 'Chance of precipitation', temperature: 'Temperature', low: 'Low', high: 'High',
      loading: 'Getting the forecast…', unavailable: 'The forecast is temporarily unavailable.', retry: 'Try again',
      updated: 'Updated', source: 'Weather data', fullForecast: 'Full forecast',
      directions: 'Get directions', guides: { park: 'Explore the spa park', castle: 'Plan a castle visit', rainy: 'Explore the rainy-day guide', indoors: 'Compare the two attractions' },
      conditions: { clear: 'Clear skies', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorms', mixed: 'Showers', fog: 'Fog' },
      plans: {
        park: ['A walk through the spa park', 'Start at the Mineral Water Pump Room, follow the covered wooden promenade and continue along the park paths.'],
        castle: ['A walk around Książ Castle', 'Start with a walk near the castle. Our guide includes directions from the Gold apartment.'],
        palm: ['Under glass at the Palm House', 'Take your time among the palms. The guide has directions and a link to opening times.'],
        mine: ['A visit to Stara Kopalnia', 'Choose a guided mine tour or try the hands-on exhibits at SOWA. Check admission times before you go.'],
        pumpRoom: ['The Pump Room and the covered promenade', 'Taste the mineral water at the Pump Room, then stroll under the roof of the neighbouring Hala Spacerowa. Stop for tea on the pedestrian street.'],
        promenade: ['A stroll along the covered promenade', 'Walk the short stretch beside the Mineral Water Pump Room. If the sky clears, carry on into the park.'],
        storm: ['Plan an outing for after the storm', 'Compare the Palm House and Stara Kopalnia while you wait for the storm to pass.']
      }
    },
    de: {
      locale: 'de-DE',
      title: { 'szczawno-zdroj': 'Wetter in Szczawno-Zdrój', walbrzych: 'Wetter in Wałbrzych' },
      today: 'Heute', tomorrow: 'Morgen', outlook: 'Wetter für 3 Tage', idea: 'Tipp für den Tag',
      rain: 'Niederschlag', chance: 'Niederschlagswahrscheinlichkeit', temperature: 'Temperatur', low: 'Tiefstwert', high: 'Höchstwert',
      loading: 'Vorhersage wird geladen…', unavailable: 'Die Vorhersage ist vorübergehend nicht verfügbar.', retry: 'Erneut versuchen',
      updated: 'Stand', source: 'Wetterdaten', fullForecast: 'Zur Wettervorhersage',
      directions: 'Route anzeigen', guides: { park: 'Spazierroute ansehen', castle: 'Schlossbesuch planen', rainy: 'Tipps für Regentage', indoors: 'Ausflugsziele vergleichen' },
      conditions: { clear: 'Heiter', cloud: 'Bewölkt', rain: 'Regen', snow: 'Schnee', storm: 'Gewitter', mixed: 'Schauer', fog: 'Nebel' },
      plans: {
        park: ['Spaziergang durch den Kurpark', 'Gehen Sie von der Trinkhalle durch die hölzerne Wandelhalle und dann unter den alten Bäumen im Kurpark weiter.'],
        castle: ['Ein Spaziergang am Schloss Fürstenstein', 'Beginnen Sie mit einem Spaziergang rund um das Schloss Książ. Unser Reiseführer zeigt die Anfahrt vom Apartment Gold.'],
        palm: ['Unter Glas im Palmenhaus', 'Erkunden Sie die Gewächshäuser in Ihrem eigenen Tempo. Im Reiseführer finden Sie die Anfahrt und die Öffnungszeiten.'],
        mine: ['Zu Besuch in der Stara Kopalnia', 'Wählen Sie eine geführte Tour oder probieren Sie die Experimente im Wissenschaftszentrum SOWA aus. Beachten Sie die Einlasszeiten.'],
        pumpRoom: ['Trinkhalle und Wandelhalle', 'Probieren Sie das Mineralwasser in der Trinkhalle und schlendern Sie unter dem Dach der benachbarten Wandelhalle weiter. In der Fußgängerzone gibt es Tee zum Aufwärmen.'],
        promenade: ['Ein Spaziergang durch die Wandelhalle', 'Folgen Sie dem überdachten Weg neben der Trinkhalle. Wenn es aufklart, können Sie den Spaziergang im Kurpark fortsetzen.'],
        storm: ['Ein Ausflug nach dem Gewitter', 'Vergleichen Sie das Palmenhaus und die Stara Kopalnia. Brechen Sie auf, sobald das Gewitter vorüber ist.']
      }
    },
    cz: {
      locale: 'cs-CZ',
      title: { 'szczawno-zdroj': 'Počasí ve Szczawno-Zdroji', walbrzych: 'Počasí ve Valbřichu' },
      today: 'Dnes', tomorrow: 'Zítra', outlook: 'Předpověď na 3 dny', idea: 'Tip na den',
      rain: 'Srážky', chance: 'Pravděpodobnost srážek', temperature: 'Teplota', low: 'Minimum', high: 'Maximum',
      loading: 'Načítáme předpověď…', unavailable: 'Předpověď je dočasně nedostupná.', retry: 'Zkusit znovu',
      updated: 'Aktualizováno', source: 'Údaje o počasí', fullForecast: 'Podrobná předpověď',
      directions: 'Ukázat trasu', guides: { park: 'Trasa procházky', castle: 'Naplánovat návštěvu zámku', rainy: 'Tipy na deštivý den', indoors: 'Porovnat výlety' },
      conditions: { clear: 'Jasno', cloud: 'Oblačno', rain: 'Déšť', snow: 'Sníh', storm: 'Bouřky', mixed: 'Přeháňky', fog: 'Mlha' },
      plans: {
        park: ['Procházka lázeňským parkem', 'Od pavilonu minerálních pramenů projděte dřevěnou promenádní halou a pokračujte po některé ze stinných parkových cest.'],
        castle: ['Procházka kolem zámku Książ', 'Projděte se v okolí zámku. V průvodci najdete cestu z apartmánu Gold.'],
        palm: ['Pod sklem v palmovém skleníku', 'Mezi palmami se můžete procházet vlastním tempem. V průvodci najdete cestu i odkaz na otevírací dobu.'],
        mine: ['Návštěva areálu Stara Kopalnia', 'Vyberte si prohlídku dolu s průvodcem nebo pokusy ve vědeckém centru SOWA. Předem si ověřte časy vstupů.'],
        pumpRoom: ['Minerální prameny a krytá kolonáda', 'Ochutnejte minerální vodu v lázeňském pavilonu a projděte se sousední krytou kolonádou. Na čaj můžete zajít na pěší zónu.'],
        promenade: ['Procházka krytou kolonádou', 'Začněte u pavilonu minerálních pramenů. Když se vyjasní, můžete pokračovat do lázeňského parku.'],
        storm: ['Naplánujte si výlet po bouřce', 'Porovnejte palmový skleník a areál Stara Kopalnia. S odchodem počkejte, až bouřka přejde.']
      }
    },
    ua: {
      locale: 'uk-UA',
      title: { 'szczawno-zdroj': 'Погода у Щавно-Здруї', walbrzych: 'Погода у Валбжиху' },
      today: 'Сьогодні', tomorrow: 'Завтра', outlook: 'Прогноз на 3 дні', idea: 'Ідея на день',
      rain: 'Опади', chance: 'Імовірність опадів', temperature: 'Температура', low: 'Мінімум', high: 'Максимум',
      loading: 'Завантажуємо прогноз…', unavailable: 'Прогноз тимчасово недоступний.', retry: 'Спробувати ще раз',
      updated: 'Оновлено', source: 'Метеодані', fullForecast: 'Детальний прогноз',
      directions: 'Показати маршрут', guides: { park: 'Маршрут прогулянки', castle: 'Спланувати візит до замку', rainy: 'Ідеї для дощового дня', indoors: 'Порівняти варіанти' },
      conditions: { clear: 'Ясно', cloud: 'Хмарно', rain: 'Дощ', snow: 'Сніг', storm: 'Грози', mixed: 'Короткочасні опади', fog: 'Туман' },
      plans: {
        park: ['Прогулянка курортним парком', 'Від бювету мінеральних вод пройдіть дерев’яною критою галереєю, а далі зверніть на тінисту алею парку.'],
        castle: ['Прогулянка біля замку Ксьонж', 'Прогуляйтеся околицями замку. У путівнику є маршрут від апартаментів Gold.'],
        palm: ['Під скляним дахом оранжереї', 'Огляньте колекцію пальм у власному темпі. У путівнику є маршрут і посилання на години роботи.'],
        mine: ['Екскурсія до Старої копальні', 'Оберіть екскурсію з гідом або спробуйте провести досліди в науковому центрі SOWA. Заздалегідь перевірте час початку.'],
        pumpRoom: ['Бювет і крита галерея', 'Скуштуйте мінеральної води в бюветі та пройдіться під дахом сусідньої галереї Hala Spacerowa. Потім завітайте на чай до кав’ярні на пішохідній вулиці.'],
        promenade: ['Прогулянка критою галереєю', 'Почніть із короткої прогулянки біля бювету мінеральних вод. Якщо розпогодиться, можна продовжити прогулянку парком.'],
        storm: ['Сплануйте екскурсію після грози', 'Порівняйте пальмову оранжерею та Стару копальню. Дочекайтеся, поки гроза мине, перш ніж виходити.']
      }
    }
  };

  function suggestedPlace(city, kind) {
    if (kind === 'storm') return 'storm';
    if (kind === 'clear' || kind === 'cloud') return city === 'walbrzych' ? 'castle' : 'park';
    if (kind === 'mixed' && city === 'szczawno-zdroj') return 'promenade';
    if (kind === 'rain' && city === 'szczawno-zdroj') return 'pumpRoom';
    return city === 'walbrzych' ? 'palm' : 'mine';
  }

  for (const [language, words] of Object.entries(versions)) {
    const extras = {
      pl: ['Ostatnia dostępna prognoza', 'Fot.'],
      en: ['Last available forecast', 'Photo'],
      de: ['Letzte verfügbare Vorhersage', 'Foto'],
      cz: ['Poslední dostupná předpověď', 'Foto'],
      ua: ['Останній доступний прогноз', 'Фото']
    };
    [words.previousForecast, words.photo] = extras[language];
    words.forecast = words.outlook;
    words.minTemp = words.low;
    words.maxTemp = words.high;
    words.precipitationAmount = words.rain;
    words.title.szczawno = words.title['szczawno-zdroj'];
    words.forecastUrls = {
      'szczawno-zdroj': 'https://mampogode.pl/pogoda/szczawno-zdroj',
      szczawno: 'https://mampogode.pl/pogoda/szczawno-zdroj',
      walbrzych: 'https://mampogode.pl/pogoda/walbrzych'
    };
    words.pick = (cityKey, kind) => {
      const city = cityKey === 'szczawno' ? 'szczawno-zdroj' : cityKey;
      const name = suggestedPlace(city, kind);
      const place = places[name];
      const [title, text] = words.plans[name];
      const slug = place.guide === 'park' ? 'co-zobaczyc-w-szczawnie-zdroju' : localGuides[language][place.guide];
      let routeHref = null;
      if (place.destination && routeOrigin[city]) {
        const mode = place.walking ? 'walking' : 'driving';
        const params = new URLSearchParams({ api: '1', origin: routeOrigin[city], destination: place.destination, travelmode: mode });
        routeHref = 'https://www.google.com/maps/dir/?' + params;
      }
      return { title, text, href: '/' + language + '/blog/' + slug + '/', linkLabel: words.guides[place.guide], routeLabel: words.directions, routeHref };
    };
  }
  versions.cs = versions.cz;
  versions.uk = versions.ua;
  window.AdagoWeatherCopy = versions;
})();
