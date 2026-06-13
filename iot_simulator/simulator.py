import time
import random
import sys
import json
import urllib.request
import urllib.error
from datetime import datetime

# ─────────────────────────────────────────────
#  CONFIG
# ─────────────────────────────────────────────
API_URL = "http://localhost:5000/api"

# Location for live weather — set to your farm location
# Default: New Delhi, India
LATITUDE  = 28.6139
LONGITUDE = 77.2090
LOCATION_NAME = "New Delhi, India"

OPEN_METEO_URL = (
    "https://api.open-meteo.com/v1/forecast"
    f"?latitude={LATITUDE}&longitude={LONGITUDE}"
    "&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code"
    "&hourly=soil_moisture_0_to_1cm,soil_temperature_0cm"
    "&timezone=auto"
    "&forecast_days=1"
)

# ─────────────────────────────────────────────
#  HELPER: Make request to local backend
# ─────────────────────────────────────────────
def make_request(url, method="GET", data=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req_data = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            return json.loads(res.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            err_json = json.loads(body)
            raise Exception(err_json.get("error", "HTTP Error"))
        except:
            raise Exception(f"HTTP Error {e.code}: {body}")
    except Exception as e:
        raise Exception(f"Connection Error: {e}")

# ─────────────────────────────────────────────
#  LIVE DATA: Open-Meteo weather API
# ─────────────────────────────────────────────
WMO_CODES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Foggy", 48: "Icy fog", 51: "Light drizzle", 53: "Drizzle",
    55: "Heavy drizzle", 61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
    71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow",
    80: "Rain showers", 81: "Moderate showers", 82: "Violent showers",
    95: "Thunderstorm", 96: "Thunderstorm w/ hail", 99: "Heavy thunderstorm"
}

_last_weather_fetch = 0
_cached_weather = None
WEATHER_CACHE_SECONDS = 300

def fetch_live_weather():
    global _last_weather_fetch, _cached_weather
    now = time.time()
    if _cached_weather and (now - _last_weather_fetch) < WEATHER_CACHE_SECONDS:
        return _cached_weather

    try:
        req = urllib.request.Request(
            OPEN_METEO_URL,
            headers={"User-Agent": "TerraSmart-IoT-Simulator/2.0"}
        )
        with urllib.request.urlopen(req, timeout=10) as res:
            data = json.loads(res.read().decode("utf-8"))

        current   = data.get("current", {})
        hourly    = data.get("hourly", {})

        temperature = current.get("temperature_2m", 28.0)
        humidity    = current.get("relative_humidity_2m", 55.0)
        wmo_code    = current.get("weather_code", 0)
        condition   = WMO_CODES.get(wmo_code, f"Code {wmo_code}")

        hour_index  = datetime.now().hour
        sm_list     = hourly.get("soil_moisture_0_to_1cm", [0.25])
        sm_raw      = sm_list[hour_index] if hour_index < len(sm_list) else sm_list[-1]
        soil_moisture_pct = round(min(100.0, max(0.0, sm_raw * 175.0)), 2)

        result = (round(temperature, 2), round(humidity, 2), soil_moisture_pct, condition, True)
        _cached_weather = result
        _last_weather_fetch = now
        return result
    except Exception as e:
        print(f"  [!] Open-Meteo unavailable: {e}. Using simulated fallback.")
        return (None, None, None, None, False)

# ─────────────────────────────────────────────
#  MAIN
# ─────────────────────────────────────────────
def main():
    print("=" * 60)
    print("     TerraSmart IoT Simulator  --  25 Crops Batch Mode")
    print("=" * 60)
    print(f"  [LIVE] Weather source : Open-Meteo (open-meteo.com)")
    print(f"  [RATE] Refresh        : 5 seconds")
    print("=" * 60 + "\n")

    # 1. Authenticate
    farmer_email = "demo@farm.com"
    farmer_pass  = "password123"
    token = None

    print(f"[*] Authenticating as {farmer_email}...")
    try:
        login_res = make_request(
            f"{API_URL}/auth/login",
            method="POST",
            data={"email": farmer_email, "password": farmer_pass}
        )
        token = login_res["token"]
        print("[+] Login successful.")
    except Exception:
        print("[-] Login failed. Registering demo account...")
        try:
            register_res = make_request(
                f"{API_URL}/auth/register",
                method="POST",
                data={
                    "name": "Demo Farmer",
                    "location": LOCATION_NAME,
                    "phone": "+91 98765-43210",
                    "email": farmer_email,
                    "password": farmer_pass
                }
            )
            token = register_res["token"]
            print("[+] Registered and logged in.")
        except Exception as reg_err:
            print(f"[!] CRITICAL: Cannot authenticate. Is the backend running?\n    Error: {reg_err}")
            sys.exit(1)

    # 2. Check & Register 25 Fields/Crops
    print("[*] Verifying crop fields registration...")
    fields = make_request(f"{API_URL}/fields", token=token)
    existing_crop_types = [f["crop_type"].lower() for f in fields]

    target_crops = [
        "Wheat", "Corn", "Soybeans", "Rice", "Barley", "Oats", "Cotton", 
        "Potatoes", "Tomatoes", "Lettuce", "Carrots", "Onions", "Garlic", 
        "Spinach", "Broccoli", "Apples", "Oranges", "Grapes", "Strawberries", 
        "Blueberries", "Sunflowers", "Sugarcane", "Coffee", "Tea", "Cocoa"
    ]

    for crop in target_crops:
        if crop.lower() not in existing_crop_types:
            print(f"[+] Creating field for crop: '{crop}'...")
            try:
                new_field = make_request(
                    f"{API_URL}/fields",
                    method="POST",
                    data={
                        "name": f"{crop} Sector",
                        "crop_type": crop,
                        "area": round(random.uniform(5.0, 30.0), 1)
                    },
                    token=token
                )
                fields.append(new_field)
            except Exception as fe:
                print(f"[!] Error creating field for {crop}: {fe}")

    print(f"[+] Total fields active in directory: {len(fields)}")

    # 3. Check & Map Sensors for all Fields
    print("[*] Mapping IoT device sensors...")
    sensors = make_request(f"{API_URL}/sensors", token=token)
    sensor_map = {s["sensor_id"]: s for s in sensors}

    for f in fields:
        field_id = f["field_id"]
        field_name = f["name"]

        default_sensors = [
            {"sensor_id": f"SEN-MOIST-{field_id}", "type": "soil_moisture"},
            {"sensor_id": f"SEN-TEMP-{field_id}",  "type": "temperature"},
            {"sensor_id": f"SEN-HUM-{field_id}",   "type": "humidity"},
            {"sensor_id": f"SEN-PH-{field_id}",    "type": "ph_level"}
        ]

        for s in default_sensors:
            sid = s["sensor_id"]
            if sid not in sensor_map:
                try:
                    make_request(
                        f"{API_URL}/sensors",
                        method="POST",
                        data={"sensor_id": sid, "type": s["type"], "field_id": field_id},
                        token=token
                    )
                    print(f"[+] Registered sensor: {sid} on field {field_name}")
                except Exception as se:
                    if "already registered" in str(se).lower():
                        try:
                            make_request(
                                f"{API_URL}/sensors/{sid}",
                                method="PUT",
                                data={"field_id": field_id},
                                token=token
                            )
                            print(f"[+] Linked existing sensor {sid} to field ID {field_id}")
                        except Exception as ue:
                            print(f"[!] Warning linking existing sensor {sid}: {ue}")
                    else:
                        print(f"[!] Sensor registration warning ({sid}): {se}")
            else:
                existing = sensor_map[sid]
                if existing.get("field_id") != field_id:
                    try:
                        make_request(
                            f"{API_URL}/sensors/{sid}",
                            method="PUT",
                            data={"field_id": field_id},
                            token=token
                        )
                        print(f"[+] Linked existing sensor {sid} to field ID {field_id}")
                    except Exception as ue:
                        print(f"[!] Warning linking sensor {sid}: {ue}")

    # 4. Initialize dynamic state accumulators for all fields
    print("[*] Syncing initial weather baseline...")
    temp_base, humidity_base, api_moisture, condition, live_ok = fetch_live_weather()

    moisture_accumulators = {}
    ph_accumulators = {}

    for f in fields:
        fid = f["field_id"]
        if live_ok and api_moisture is not None:
            # Seed each field with slight variance around baseline
            moisture_accumulators[fid] = round(max(10.0, min(95.0, api_moisture + random.uniform(-12.0, 12.0))), 2)
        else:
            moisture_accumulators[fid] = round(random.uniform(35.0, 65.0), 2)
        ph_accumulators[fid] = round(6.5 + random.uniform(-0.4, 0.4), 2)

    print("\n[+] Setup complete! Streaming live telemetry for all 25 crops...\n")
    print("-" * 75)

    loop_count = 0
    while True:
        loop_count += 1
        try:
            # ── Check irrigation valve state for all fields ──
            valves_state = {}
            try:
                summary = make_request(f"{API_URL}/dashboard-summary", token=token)
                for f in summary.get("fields", []):
                    valves_state[f["field_id"]] = (f.get("irrigation_status") == "ON")
            except Exception:
                pass

            # ── Fetch current weather baseline ──
            temp_base, humidity_base, api_moisture, condition, live_ok = fetch_live_weather()

            batch_readings = []

            for f in fields:
                fid = f["field_id"]
                irrigation_on = valves_state.get(fid, False)

                # ── Soil Moisture Physics ──
                moist = moisture_accumulators[fid]
                if irrigation_on:
                    moist = min(100.0, moist + random.uniform(3.0, 6.0))
                else:
                    moist = max(0.0, moist - random.uniform(0.5, 1.5))
                moisture_accumulators[fid] = moist

                # ── Temperature Physics (flicker variance) ──
                if live_ok and temp_base is not None:
                    temp = round(temp_base + random.uniform(-0.2, 0.2), 2)
                else:
                    temp = round(28.0 + 8.0 * random.uniform(-1, 1), 2)

                # ── Humidity Physics ──
                if live_ok and humidity_base is not None:
                    humidity = round(max(0.0, min(100.0, humidity_base + random.uniform(-0.5, 0.5))), 2)
                else:
                    humidity = round(random.uniform(40.0, 70.0), 2)

                # ── Soil pH Physics ──
                ph = ph_accumulators[fid]
                ph = max(4.0, min(9.0, ph + random.uniform(-0.02, 0.02)))
                ph_accumulators[fid] = ph

                # Append data points to batch
                batch_readings.append({"sensor_id": f"SEN-MOIST-{fid}", "value": round(moist, 2)})
                batch_readings.append({"sensor_id": f"SEN-TEMP-{fid}",  "value": round(temp, 2)})
                batch_readings.append({"sensor_id": f"SEN-HUM-{fid}",   "value": round(humidity, 2)})
                batch_readings.append({"sensor_id": f"SEN-PH-{fid}",    "value": round(ph, 2)})

            # ── Push batch telemetry ──
            make_request(
                f"{API_URL}/sensor-data/batch",
                method="POST",
                data={"readings": batch_readings}
            )

            # Print concise progress to console
            ts = datetime.now().strftime("%H:%M:%S")
            print(f"[{ts}] Batch upload: pushed {len(batch_readings)} sensor readings across {len(fields)} crop fields.")
            
            # Print sample reading of the first field
            if len(fields) > 0:
                first = fields[0]
                fid = first["field_id"]
                irr_label = "ON " if valves_state.get(fid, False) else "OFF"
                print(f"  -> Sample [{first['name']}]: Moist={round(moisture_accumulators[fid], 1)}% | Valve={irr_label} | pH={round(ph_accumulators[fid], 2)}")

        except Exception as e:
            print(f"[!] Loop Warning: {e}")

        time.sleep(5)

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[-] IoT Simulator stopped.")
        sys.exit(0)
