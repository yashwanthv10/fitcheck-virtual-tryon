# 👗 FitCheck – AI Virtual Try-On Web App

A mobile-friendly, AI-powered virtual outfit try-on app. Upload a photo of anyone, choose from a catalog of outfits or upload your own, and get an instant AI-powered style analysis.

---

## ✨ Features

- 📷 **Upload your photo** — drag & drop or tap to upload
- 👗 **Outfit Catalog** — pre-loaded outfits with category filters (Casual, Formal, Ethnic, Sport)
- 📤 **Custom Outfit Upload** — upload any dress/outfit image from your device
- 🤖 **AI Style Analysis** — Claude AI analyzes the outfit + person and gives:
  - Style analysis paragraph
  - Vibe card
  - Best Occasion card
  - Style Tip card
- 📱 **Mobile-first design** — works beautifully on phones and tablets
- 🌙 **Dark editorial aesthetic**

---

## 🚀 Getting Started

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/fitcheck-virtual-tryon.git
cd fitcheck-virtual-tryon
```

### 2. Open in browser
This is a **pure frontend app** — no build step needed!

```bash
# Option A: Just open index.html directly in your browser
open index.html

# Option B: Use a local server (recommended for camera/file API)
npx serve .
# or
python3 -m http.server 8000
```

### 3. Set up your Claude API Key

The app calls the Anthropic API from the browser. For local dev, you need to either:

**Option A: Use a proxy (recommended for production)**
- Set up a simple Express/FastAPI backend proxy that forwards requests with your API key
- Change the fetch URL in `js/app.js` to point to your proxy

**Option B: Temporarily hardcode for local testing only**
```js
// In js/app.js, inside analyzeWithAI(), add to headers:
'x-api-key': 'sk-ant-YOUR_KEY_HERE',
'anthropic-version': '2023-06-01',
'anthropic-dangerous-direct-browser-access': 'true'
```
> ⚠️ **Never commit your API key to GitHub!** Use environment variables and a backend proxy for production.

---

## 📁 Project Structure

```
fitcheck-virtual-tryon/
├── index.html              # Main app HTML
├── css/
│   └── style.css           # All styles (dark editorial theme)
├── js/
│   ├── app.js              # Main app logic + AI integration
│   └── outfits.js          # Outfit catalog data
├── assets/
│   └── sample-outfits/     # (Optional) local outfit images
└── README.md
```

---

## 🛠️ Customization

### Add your own outfits
Edit `js/outfits.js` and add entries to the `OUTFITS` array:
```js
{
  id: 13,
  name: "My Custom Dress",
  tag: "casual",           // casual | formal | ethnic | sport
  image: "assets/sample-outfits/my-dress.jpg",
  description: "A beautiful summer dress"
}
```

### Change the AI prompt
In `js/app.js`, find `analyzeWithAI()` and edit the `system` string to customize the AI's personality and response format.

### Add new outfit categories
1. Add a filter button in `index.html`:
   ```html
   <button class="filter" data-filter="party">Party</button>
   ```
2. Tag your outfits in `outfits.js` with `"tag": "party"`

---

## 🔧 Backend Proxy (Recommended for Production)

To keep your API key safe, use a simple backend:

```js
// server.js (Node/Express example)
const express = require('express');
const fetch = require('node-fetch');
const app = express();
app.use(express.json({ limit: '20mb' }));

app.post('/api/analyze', async (req, res) => {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(req.body)
  });
  const data = await response.json();
  res.json(data);
});

app.listen(3000);
```

Then in `app.js`, change the fetch URL from `https://api.anthropic.com/v1/messages` to `/api/analyze`.

---

## 📦 Deploy to GitHub Pages

```bash
git add .
git commit -m "Initial commit"
git push origin main
```

Then in your GitHub repo: **Settings → Pages → Branch: main → Save**

Your app will be live at: `https://YOUR_USERNAME.github.io/fitcheck-virtual-tryon/`

> Note: For GitHub Pages deployment, you'll need a backend proxy for the API key. You can deploy the proxy to Railway, Render, or Vercel for free.

---

## 🤖 AI Model

Uses **Claude claude-sonnet-4-20250514** via the Anthropic Messages API with vision capabilities to analyze:
- The uploaded person photo
- The selected or uploaded outfit image
- Returns structured JSON with style analysis

---

## 📄 License

MIT License — free to use, modify, and distribute.
