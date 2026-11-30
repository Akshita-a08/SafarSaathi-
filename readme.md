<div align="center">

# 🧭 SafarSaathi — Your Journey, Planned Together

**A full-stack, multi-modal travel aggregation, fare comparison, social companion-matching, and real-time group trip-planning platform powered by Socket.IO & Google Gemini AI.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--Time-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Google%20Gemini-TripBot%20AI-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)

</div>

---

## 📖 Project Overview

**SafarSaathi** (*"Your Journey, Planned Together"*) is a full-stack, multi-modal travel aggregation, fare comparison, social companion-matching, and real-time group trip-planning web platform. Designed primarily around Delhi NCR transit and popular Indian weekend and intercity getaways (such as Rishikesh, Jaipur, Agra, Manali, Mussoorie, Nainital, and Goa), the platform brings destination discovery, flight/hotel/cab/metro booking workflows, AI-assisted itinerary generation, and collaborative group chat into a single unified interface.

---

## 🏗️ Core Architecture & Technology Stack

* **Frontend Architecture:** Built with semantic HTML5, custom CSS3 variables (supporting seamless **Light and Dark themes**), and a modular vanilla JavaScript architecture separated by domain responsibility:
  * `app.js`: Core authentication state, navigation router, Explore catalog, multi-turn AI chatbot, DMRC SVG map renderer, Hotels studio, Cabs console, and Flights module.
  * `flights.js` / `renderFlightsModule`: Dedicated flight search, sorting, interactive aircraft seat map, and demo booking flow.
  * `saathi.js`: Tinder-inspired travel companion matching engine and compatibility scoring.
  * `group.js`: Real-time Socket.IO group chat interface, room creation/joining, and member presence tracking.
  * `comparison.js`: Multi-tier (`Cheapest`, `Affordable`, `Premium`) and route/provider comparison utilities.
  * `emergency.js`: Integrated safety/SOS shield module for travellers.
* **Backend & Real-Time Server (`server.js`):**
  * Built on **Node.js** and **Express.js**, listening on `0.0.0.0:3005` so multiple laptops and mobile devices on the same Wi-Fi/LAN (or deployed cloud host) can connect simultaneously.
  * **Socket.IO** powers bi-directional, low-latency group messaging, live online/offline member presence indicators, and automated AI bot triggers.
* **Database & Authentication:**
  * **MongoDB** via **Mongoose** (`User` and `Room` schemas), engineered with an automatic **`MongoMemoryServer`** fallback so the application boots and persists data cleanly in-memory even on machines without a local MongoDB service installed.
  * Stateless session security using **JWT (`jsonwebtoken`)** and password hashing via **`bcryptjs`** (`/api/auth/register`, `/api/auth/login`, `/api/me`).
* **AI Engine (Dual-Layer):**
  * **Google Gemini API (`gemini-2.5-flash` with `gemini-2.0-flash` fallback)** integrated into the backend to power **TripBot 🤖** inside live group discussions, backed by a context-aware rule-based fallback engine for offline reliability.
  * **SafarSaathi Conversational Assistant** on the frontend supporting **English, Hindi, and Hinglish** queries alongside guided multi-step booking flows.

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3 (Light/Dark Theme Variables), Vanilla JavaScript (Modular Architecture) |
| **Backend** | Node.js, Express.js |
| **Real-Time Engine** | Socket.IO |
| **Database** | MongoDB, Mongoose, `mongodb-memory-server` (automatic zero-config fallback) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **AI Integration** | Google Gemini REST API (`gemini-2.5-flash` / `gemini-2.0-flash`) |

---

## 🚀 Detailed Functional Modules

### A. Explore & Destination Discovery Dashboard
* **Dynamic 6-Slide Hero Banner:** Full-width auto-rotating showcase featuring high-resolution photography for **Taj Mahal (Agra)**, **Red Fort (Delhi)**, **Amber Fort (Jaipur)**, **Rishikesh**, **Solang Valley (Manali)**, and **India Gate**, complete with live `Featured:` location badges, slide indicators, and one-click trip planning triggers.
* **Categorized Discovery Rows:** Five curated horizontal carousels containing 5–6 destinations per row—**History & Monuments**, **Food & Street Food**, **Shopping & Markets**, **Temples & Spiritual**, and **Weekend Getaways from Delhi**.
* **Multi-Layer Self-Healing Image Loader:** Combines curated Wikimedia Commons URLs, live Wikipedia REST API summary thumbnail fetching, and custom vector SVG fallback scenes so destination cards never display broken or blank gray placeholders.

### B. Interactive Flights Module
* **Horizontal Search & Filtering Bar:** Allows users to choose origin and destination airports (`BOM`, `DEL`, `BLR`, `HYD`, `CCU`, `MAA`, `JAI`, `GOI`), swap cities with one click (`⇄`), pick travel dates, set passenger counts (`1–6`), and switch cabin classes (`Economy`, `Premium Economy`, `Business`) with automatic fare multipliers.
* **Live Sorting & Airline Cards:** Displays schedules across major carriers (**IndiGo**, **Air India**, **Akasa Air**, **SpiceJet**, **Vistara**) sortable by **Lowest price**, **Earliest departure**, or **Shortest duration**, showing flight codes, aircraft models, non-stop durations, baggage allowances, per-passenger fares, and group totals.
* **Interactive Aircraft Seat Map Modal:** Lets users visually select up to *N* seats on a `1A–8F` cabin layout (`Available`, `Selected`, `Unavailable`) and attach seat preferences directly to their trip.
* **Expandable Details & Demo Booking Flow:** Includes an inline drawer for meal and cancellation policies, an **Add to Trip** budget logger, and a **Book Demo Flight** modal that collects lead traveller details and issues a unique confirmation reference (`SS-DEMO-YYYY-XXXX`) saved to **My Trips**.

### C. Hotels Module — "Stay-Vibe & Digital Keycard" Split Studio
* **Asymmetric Split-Screen Workspace:** Replaces small modal pop-ups with a full-width two-column layout—property cards on the left and a sticky **SafarSaathi Digital Stay Keycard** on the right.
* **Vibe-Based Filtering & Inline Customization:** Users filter Delhi NCR neighbourhoods (Connaught Place, Hauz Khas Village, Saket, Aerocity, Karol Bagh, Majnu Ka Tilla) by stay vibe (*Metro-Connected*, *Budget Backpacker*, *Couple / Boutique*, *Group Suite*). Inside each card, clickable pills let users switch room tiers (*Standard*, *Deluxe View*, *Executive Suite*) and toggle add-ons (*+ Breakfast*, *+ Station Pickup*) while calculating both total stay cost and **per-person split cost** in real time.
* **Live Stay Keycard & Dual Booking:** Selecting any property updates the right-hand keycard with DMRC metro gate walking distances, check-in details, instant **Digital Stay Pass (`SS-STAY-XXXXX`)** generation, and direct external booking links (**MakeMyTrip**, **Goibibo**, **Booking.com**, **Agoda**).

### D. Cabs & Rides Module — "Safar-Meter & Route Radar" Console
* **Traffic & Surge Simulator:** Interactive switcher allowing users to simulate **Normal Traffic (1.0x)**, **Peak Rush Hour (1.25x)**, and **Late Night Safe-Ride (1.15x)** conditions, dynamically recalculating ETAs and fares across providers.
* **Multi-Rider Fare Splitter & Vehicle Sizing:** Compares **Rapido Bike**, **Rapido / Ola Auto**, **Ola Mini / Uber Go**, and **Uber Premier Sedan**, automatically calculating the number of vehicles required for larger groups and displaying the exact **per-rider split (`₹X / rider`)**.
* **Right Sticky Route Radar & Metro Savings Meter:** Visualizes the pickup-to-drop road corridor, distance, and travel time alongside a **Smart Commute Tip** showing how much money the user saves by taking the Delhi Metro instead, plus a **Book Demo Ride** generator (issuing a 4-digit boarding PIN and simulated cab plate) and deep links to official ride apps.

### E. Delhi Metro (DMRC) Interactive Network Map
* **Schematic SVG Network Renderer:** Renders a dark-mode vector map of the Delhi Metro network featuring color-coded corridors (**Yellow**, **Blue**, **Violet**, **Airport Express Orange**, **Magenta**, and **Red** lines), key interchange hubs (Rajiv Chowk, New Delhi, Hauz Khas, Kalkaji Mandir), dynamic **START / END** station pins, route fare calculation, and a link to the official DMRC map.

### F. "Find My Saathi" — Social Travel Partner Matching
* **Tinder-Inspired Traveller Discovery:** A dedicated matching module where solo travellers and small groups enter their **Destination**, **Max Budget (₹)**, **Travel Dates**, **Primary Interest** (*Adventure*, *Sightseeing*, *Food & Cafes*, *Nature & Hills*, *Shopping*), **Travel Style** (*Group Travel*, *Exploring*, *Relaxed*, *Adventure*), and custom lifestyle notes.
* **Weighted Compatibility Engine (`% Match`):** Ranks traveller profile cards based on destination overlap, budget proximity, shared interests, and travel style.
* **Connect & Launch Group Chat:** Users can **Pass (`✕`)** or **Connect (`🤝`)** with matching travellers, and then click **"Start Group Chat Together"** to immediately open a shared Group Room pre-loaded with their connected partners and a TripBot welcome prompt.

### G. Real-Time Group Rooms & Context-Aware AI TripBot
* **Multi-Device Live Collaboration:** Users create private rooms with shareable 6-character codes (`SS-XXXX`) and one-click **WhatsApp invite links**, enabling friends on separate laptops or phones to chat in real time with live green/gray online presence badges.
* **Smart Non-Intrusive AI Moderation:**
  * **Silent Observation (Messages 1 & 2):** TripBot stays quiet while friends converse naturally so it never interrupts normal banter.
  * **Proactive Recommendations (Every 3rd Message):** Once 3 consecutive group messages pass without a bot tag, TripBot reads the recent chat history via the Gemini API and suggests 2–3 matching destinations with estimated per-person budgets.
  * **Direct On-Demand Q&A (`@TripBot`):** Whenever any member mentions `@TripBot` or `tripbot`, it immediately answers their specific question using the group's conversation context.

### H. Personalization, Trip Ledger & Safety Utilities
* **Saved Trip Estimates (`My Trips`):** Centralized ledger storing all saved flight plans, seat preferences, stay passes, cab rides, and chatbot estimates with unique reference IDs.
* **Conversational AI Assistant & Chotu Helper:** Slide-out AI planner with quick-reply chips, confetti animations on booking confirmations, unread notification badges, user profile metrics, and an integrated Emergency/SOS shield.

---

## 📁 Project Structure

```text
safarsathi/
├── public/
│   ├── css/
│   │   └── style.css          # Theme variables, responsive grids & component styles
│   ├── js/
│   │   ├── app.js             # Router, Explore Hero, Flights, Hotels, Cabs, Metro & Chatbot
│   │   ├── group.js           # Socket.IO Group Rooms & TripBot UI
│   │   ├── saathi.js          # Travel Companion Matching & Compatibility Engine
│   │   ├── comparison.js      # Multi-tier fare & provider comparison utilities
│   │   └── emergency.js       # Traveller safety & SOS shield module
│   └── index.html             # Single-page entry point
├── server.js                  # Express API, JWT Auth, Socket.IO & Gemini TripBot engine
├── package.json
├── .env                       # Environment configuration (excluded from Git)
└── README.md#   S a f a r S a a t h i -  
 