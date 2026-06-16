import os
import urllib.request
import xml.etree.ElementTree as ET
import time
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Constants
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 600  # Cache for 10 minutes in seconds

# In-memory cache
feed_cache = {
    "data": None,
    "last_fetched": 0
}

def fetch_and_parse_feed():
    req = urllib.request.Request(
        FEED_URL,
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityBigQueryNotes/1.0'}
    )
    with urllib.request.urlopen(req, timeout=15) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    
    # Detect XML namespace
    ns = ""
    if root.tag.startswith("{"):
        ns = root.tag.split("}")[0] + "}"
        
    entries = []
    for entry in root.findall(f"{ns}entry"):
        title_elem = entry.find(f"{ns}title")
        updated_elem = entry.find(f"{ns}updated")
        content_elem = entry.find(f"{ns}content")
        id_elem = entry.find(f"{ns}id")
        
        entries.append({
            "id": id_elem.text if id_elem is not None else "",
            "title": title_elem.text if title_elem is not None else "Unknown Date",
            "updated": updated_elem.text if updated_elem is not None else "",
            "content": content_elem.text if content_elem is not None else ""
        })
    
    return entries

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def get_releases():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    current_time = time.time()
    
    # Use cached data if it exists and is not expired, unless force_refresh is requested
    if not force_refresh and feed_cache["data"] is not None and (current_time - feed_cache["last_fetched"]) < CACHE_DURATION:
        return jsonify({
            "source": "cache",
            "cached_at": feed_cache["last_fetched"],
            "releases": feed_cache["data"]
        })
        
    try:
        releases = fetch_and_parse_feed()
        feed_cache["data"] = releases
        feed_cache["last_fetched"] = current_time
        return jsonify({
            "source": "live",
            "cached_at": current_time,
            "releases": releases
        })
    except Exception as e:
        # If live fetch fails, return cached data if available as a fallback
        if feed_cache["data"] is not None:
            return jsonify({
                "source": "cache_fallback",
                "cached_at": feed_cache["last_fetched"],
                "releases": feed_cache["data"],
                "error": str(e)
            })
        return jsonify({
            "error": f"Failed to fetch release notes: {str(e)}"
        }), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)
