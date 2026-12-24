MI.data("chokepoints", {
 "meta": {
  "status": "sample",
  "as_of": "2026-12-20",
  "source": "Demonstration scores, no external source. Traffic comes from IMF PortWatch.",
  "frequency": "weekly"
 },
 "weights": {
  "geopolitical": 0.35,
  "security": 0.25,
  "traffic": 0.2,
  "weather": 0.1,
  "infrastructure": 0.1
 },
 "points": [
  {
   "id": "babelmandeb",
   "name": "Bab el-Mandeb",
   "driver": "Geopolitical instability",
   "summary": "Attacks on merchant ships keep most container lines away.",
   "alternative": "Cape of Good Hope",
   "security": 90,
   "weather": 20,
   "infrastructure": 25,
   "geopolitical": [95,94,95,95,94,94,92,95,93,94,93,92,92,92,93,92,93,92,93,93,93,94,93,93,93,93,93,92,93,92,91,94,90,93,91,90,91,92,93,92,91,92,91,92,91,90,90,91,91,92,92,91]
  },
  {
   "id": "hormuz",
   "name": "Strait of Hormuz",
   "driver": "Geopolitical instability",
   "summary": "Recorded transits fell in March 2026 and stay very low. Ships that hide their signal are not counted.",
   "alternative": "None by sea for Gulf ports",
   "security": 62,
   "weather": 15,
   "infrastructure": 45,
   "geopolitical": [71,73,74,73,74,74,73,75,74,75,76,76,75,77,77,78,78,78,79,78,80,79,80,79,82,80,81,81,83,83,82,83,83,85,84,84,84,85,85,86,85,85,86,88,87,88,87,88,89,89,90,91]
  },
  {
   "id": "suez",
   "name": "Suez Canal",
   "driver": "Geopolitical instability",
   "summary": "Traffic depends on security further south in the Red Sea.",
   "alternative": "Cape of Good Hope",
   "security": 60,
   "weather": 10,
   "infrastructure": 40,
   "geopolitical": [79,79,80,80,80,79,79,80,80,80,79,80,79,79,80,78,79,79,80,80,79,80,79,79,78,80,78,79,78,78,78,78,79,78,78,79,77,77,79,78,78,77,78,76,78,77,77,77,78,77,77,78]
  },
  {
   "id": "malacca",
   "name": "Strait of Malacca",
   "driver": "Piracy",
   "summary": "Opportunistic boardings and very dense traffic.",
   "alternative": "Sunda or Lombok Strait",
   "security": 40,
   "weather": 25,
   "infrastructure": 45,
   "geopolitical": [29,29,29,29,29,29,29,29,29,29,30,29,29,29,30,30,30,30,30,30,30,30,29,30,30,30,30,30,30,30,30,30,30,30,31,30,30,30,31,30,30,31,31,31,31,31,31,31,31,31,31,31]
  },
  {
   "id": "panama",
   "name": "Panama Canal",
   "driver": "Draft restrictions",
   "summary": "Water levels limit ship draft and daily slots.",
   "alternative": "Suez Canal or Cape Horn",
   "security": 10,
   "weather": 55,
   "infrastructure": 62,
   "geopolitical": [36,36,35,36,35,36,36,36,36,36,35,36,35,35,35,35,36,35,36,35,36,35,35,35,35,35,35,34,35,35,35,34,35,35,35,35,34,34,35,34,35,34,35,34,34,34,35,34,34,34,34,34]
  },
  {
   "id": "turkish",
   "name": "Bosporus",
   "driver": "Navigation safety",
   "summary": "Narrow bends, tanker queues and Black Sea security.",
   "alternative": "None by sea for Black Sea ports",
   "security": 36,
   "weather": 35,
   "infrastructure": 62,
   "geopolitical": [58,58,58,58,58,59,58,57,57,58,58,56,57,57,57,56,57,56,56,57,56,56,57,56,56,56,56,55,55,56,55,56,55,55,55,55,55,55,55,56,55,55,55,55,54,54,54,55,54,54,54,54]
  },
  {
   "id": "gibraltar",
   "name": "Strait of Gibraltar",
   "driver": "Navigation safety",
   "summary": "Dense crossing traffic with ferries.",
   "alternative": "None by sea for the western Mediterranean",
   "security": 10,
   "weather": 32,
   "infrastructure": 20,
   "geopolitical": [20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20]
  },
  {
   "id": "channel",
   "name": "Dover Strait",
   "driver": "Weather",
   "summary": "Fog, gales and dense two-way traffic.",
   "alternative": "North of Scotland",
   "security": 8,
   "weather": 48,
   "infrastructure": 25,
   "geopolitical": [15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15]
  },
  {
   "id": "cape",
   "name": "Cape of Good Hope",
   "driver": "Weather",
   "summary": "Winter swell, with extra ships diverted from the Red Sea.",
   "alternative": "Suez Canal",
   "security": 14,
   "weather": 84,
   "infrastructure": 32,
   "geopolitical": [14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,15,14,14,14,14,14,15,14,15,14,15,15,15,15,15,14,15,14,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15]
  }
 ]
});
