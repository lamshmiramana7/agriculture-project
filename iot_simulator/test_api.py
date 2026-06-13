import urllib.request, json

url = (
    "https://api.open-meteo.com/v1/forecast"
    "?latitude=28.6139&longitude=77.2090"
    "&current=temperature_2m,relative_humidity_2m,weather_code,precipitation"
    "&hourly=soil_moisture_0_to_1cm"
    "&timezone=auto&forecast_days=1"
)

print("Fetching from Open-Meteo...")
with urllib.request.urlopen(url, timeout=10) as r:
    d = json.loads(r.read())

cur = d["current"]
sm  = d["hourly"]["soil_moisture_0_to_1cm"][0]

print("=== Live Data from Open-Meteo ===")
print("Temperature :", cur["temperature_2m"], "C")
print("Humidity    :", cur["relative_humidity_2m"], "%")
print("Soil Moist. :", round(sm * 175, 2), "% (raw:", sm, "m3/m3)")
print("Weather Code:", cur["weather_code"])
print("Precipitation:", cur.get("precipitation", 0), "mm")
print("==> API is working perfectly!")
