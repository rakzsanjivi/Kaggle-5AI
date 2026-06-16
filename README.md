# BigQuery Release Notes Explorer 🚀

A modern, high-performance web application designed to fetch, parse, search, filter, and share Google Cloud BigQuery release notes. Built using Python Flask and plain vanilla web technologies (HTML, CSS, JavaScript).

---

## 🌟 Features

- **💡 In-Memory Backend Caching**: Caches the parsed XML feed for 10 minutes to deliver instant page loads. Auto-falls back to cache if the external feed is unreachable.
- **🔄 Fresh Refresh Bypass**: The "Refresh" action bypasses the cache to fetch real-time updates directly from Google Cloud feeds.
- **⚡ Client-Side DOM Parsing**: Employs the browser's native `DOMParser` to disassemble daily entry blobs into atomic, filterable update cards.
- **🔍 Granular Search & Filtering**: Fast text matching across dates and content, coupled with badges to filter by update types (**Feature**, **Issue**, **Change**, and **Deprecation**).
- **⭐ Saved Bookmarks**: Stash important updates directly to browser `localStorage` for quick tracking.
- **🐦 Custom Twitter/X Composer**:
  - Pre-drafts release note descriptions into a Twitter post.
  - Automatically extracts and formats URLs into interactive link cards.
  - Displays a circular SVG progress indicator tracking the 280-character limit.
  - Shares directly via official Twitter Web Intent.
- **🌌 Glassmorphic Mesh Accent Theme**: A beautiful responsive dark mode dashboard with hover states and micro-animations.

---

## 📁 Project Structure

```text
├── app.py                  # Flask Web Server & Feed Caching Endpoint
├── templates/
│   └── index.html          # Web UI Layout Structure & Modal Composer
├── static/
│   ├── css/
│   │   └── style.css       # Variable colors, Glassmorphism, Animations
│   └── js/
│       └── app.js          # DOMParser, local storage, search, Twitter compositor
├── .gitignore              # Ignores bytecode, venv, secrets, and IDEs
└── README.md               # Setup and project description
```

---

## 🚀 Getting Started

### Prerequisites

Make sure you have **Python 3.8+** installed on your machine.

### Installation

1. Clone or download this project repository:
   ```bash
   git clone https://github.com/rakzsanjivi/Kaggle-5AI.git
   cd Kaggle-5AI
   ```

2. Install **Flask**:
   ```bash
   pip install flask
   ```

### Running the App

1. Launch the Flask development server:
   ```bash
   python app.py
   ```

2. Open your web browser and navigate to:
   **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🛠️ Technology Stack

- **Backend**: Python, Flask
- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Icons**: Lucide Icons CDN
- **Fonts**: Google Fonts (*Outfit*, *Inter*, *JetBrains Mono*)
- **RSS Feed Source**: [Google Cloud BigQuery Feeds](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml)

---

## 📜 License

This project is licensed under the MIT License.
