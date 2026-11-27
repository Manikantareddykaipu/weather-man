# Weather Man

A cinematic weather app. Type a city and Weather Man flies in on his jet, lands on a cloud, and reports the current temperature and conditions. The sky, rain, snow, fog or lightning changes to match the weather.

## Features

- Cinematic intro with a title card and a jet flyby
- Type any city name to get its current temperature and weather condition
- Full-page scenes for sunny, cloudy, fog, rain, snow and thunderstorm, with day and night
- Animated particles for rain, snow, fog, lightning and the jet's trail
- Spoken lines from Weather Man, plus subtitles in the speech bubble
- Generated sound effects (jet engine, wind, rain, thunder) with no audio files

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure, the jet and Weather Man artwork, and the credit line |
| `style.css` | Scene colours, animations, layout and the credit styling |
| `fx.js` | Animations, sound, speech and the story from intro to weather report |
| `script.js` | Weather logic: city lookup, coordinates, weather code to condition |

## How it works

1. You type a city name.
2. `script.js` asks the Open-Meteo Geocoding API for that city's latitude and longitude.
3. It asks the Open-Meteo Forecast API for the current temperature and weather code.
4. A `switch` turns the weather code into a condition such as sunny, rain or snow.
5. `fx.js` changes the scene and shows the result.

No API key is needed.

## Running it

1. Download or clone this repository.
2. Keep `index.html`, `style.css`, `fx.js` and `script.js` in the same folder.
3. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
4. Tap **Tap to take off**. Browsers only allow sound after a tap.

An internet connection is needed to look up cities and weather.

## Controls

- **Fly!** (or Enter) searches for the city you typed.
- **🔊 / 🔇** turns all sound on or off.
- **Voice: Speech / Voice: Cartoon** switches between spoken lines and sound effects only.
- **Test voice** plays a short line so you can check the sound.

Refresh the page to check another city.

## Credits

- Weather data and geocoding by [Open-Meteo](https://open-meteo.com/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Place names from [GeoNames](https://www.geonames.org/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Fonts from [Google Fonts](https://fonts.google.com/): Bangers and Nunito.

## License

This project's code is released under the MIT License (see `LICENSE`). The weather and place-name data above remain under their own CC BY 4.0 licenses and must be credited as shown.

## Live demo

https://github.com/Manikantareddykaipu/weather-man/
