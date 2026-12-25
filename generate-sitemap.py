
import json
from datetime import datetime, timezone
from pathlib import Path
from xml.etree.ElementTree import Element, SubElement, ElementTree

BASE_URL = "https://blackvids.org"
VIDEO_FILE = Path("videos.json")
OUTPUT_FILE = Path("sitemap.xml")

NS = "http://www.sitemaps.org/schemas/sitemap/0.9"

urlset = Element("{" + NS + "}urlset")
today = datetime.now(timezone.utc).date().isoformat()

def add_url(url):
    entry = SubElement(urlset, "{" + NS + "}url")
    SubElement(entry, "{" + NS + "}loc").text = url
    SubElement(entry, "{" + NS + "}lastmod").text = today

# Homepage
add_url(BASE_URL + "/")

# Only include owned, public YouTube videos
if VIDEO_FILE.exists():
    videos = json.loads(VIDEO_FILE.read_text(encoding="utf-8"))

    for video in videos:
        if video.get("category", "").lower() != "youtube":
            continue

        video_id = str(video.get("id", "")).strip()

        if not video_id:
            continue

        add_url(
            BASE_URL + "/watch.html?id=" + video_id
        )

ElementTree(urlset).write(
    OUTPUT_FILE,
    encoding="utf-8",
    xml_declaration=True
)

print("Sitemap generated successfully.")
