document.getElementById("cityform").addEventListener("submit", (e) => {
  e.preventDefault();
  getcity().catch(() =>
    showError("My radio is down! Check your internet and try again."),
  );
});

async function getcity() {
  let userinput = document.getElementById("userinput").value.trim();
  if (!userinput) return;

  startFlight(userinput); // animation hook

  let res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(userinput)}&count=1`,
  );
  let data = await res.json();

  if (!data.results) {
    cityNotFound(); // animation hook
    return;
  }

  let latitude = data.results[0].latitude;
  let longitude = data.results[0].longitude;
  let place = data.results[0].name + ", " + data.results[0].country;
  await getdata(latitude, longitude, place);
}

async function getdata(latitude, longitude, place) {
  let res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day`,
  );
  let data = await res.json();

  let temperature = data.current.temperature_2m;
  let weathercode = data.current.weather_code;
  let isDay = data.current.is_day === 1;
  let weathercondition;

  switch (weathercode) {
    case 0:
      weathercondition = "sunny";
      break;
    case 1:
    case 2:
    case 3:
      weathercondition = "cloudy";
      break;
    case 45:
    case 48:
      weathercondition = "fog";
      break;
    case 51:
    case 52:
    case 53:
    case 54:
    case 55:
    case 56:
    case 57:
      weathercondition = "drizzle";
      break;
    case 61:
    case 62:
    case 63:
    case 64:
    case 65:
    case 66:
    case 67:
      weathercondition = "rain";
      break;
    case 71:
    case 72:
    case 73:
    case 74:
    case 75:
    case 76:
    case 77:
      weathercondition = "snow";
      break;
    case 80:
    case 81:
    case 82:
      weathercondition = "rain showers";
      break;
    case 85:
    case 86:
      weathercondition = "snow showers";
      break;
    case 95:
    case 96:
    case 97:
    case 98:
    case 99:
      weathercondition = "thunderstorm";
      break;
    default:
      weathercondition = "unknown";
  }

  showWeather(weathercondition, temperature, place, isDay); // animation hook
}
