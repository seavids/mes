YOUR BRAND VIDEO THEME — GITHUB PAGES

1. Upload all files and the assets folder to the root of your GitHub repository.
2. In GitHub: Settings > Pages > Deploy from a branch > choose main and /(root).
3. Edit config.js to change the brand name, logo symbol, videos per page and ad settings.
4. Edit videos.json to add or update videos.

VIDEO JSON EXAMPLE
{
  "id": "my-video-001",
  "title": "My Video",
  "description": "Short description",
  "category": "Latest",
  "thumbnail": "https://example.com/thumb.jpg",
  "type": "mp4",
  "src": "https://cdn.example.com/video.mp4",
  "tags": ["latest"],
  "views": 100
}

For an embed player, set:
"type": "embed",
"src": "https://video-provider.example/embed/VIDEO_ID"

NOTES
- Use direct MP4 URLs for type "mp4"; the sample uses a public demo video.
- For embed, use the provider's official embed URL, not an ordinary watch-page URL.
- Replace YOUR-DOMAIN.example in canonical, sitemap.xml and robots.txt with your real domain.
- Replace placeholder thumbnails and sample video data before publishing.
- Keep ad image and destination URLs in config.js. Set showTopAd/showBottomAd/showWatchAd to true to display them.
- GitHub Pages is static hosting; it does not include a private database or admin dashboard.
