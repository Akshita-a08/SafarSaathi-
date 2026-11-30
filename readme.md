# ✈️ SafarSaathi — Your Journey, Planned Together

SafarSaathi is a full-stack travel planning platform designed to make travelling easier, smarter, more affordable, and more collaborative. It brings destination exploration, travel comparisons, trip planning, traveller matching, and real-time group collaboration together in a single platform.

---

## 🌍 About the Project

Planning a trip often requires switching between multiple platforms to search for destinations, compare transportation options, find accommodation, plan routes, and coordinate with travel companions.

**SafarSaathi** aims to simplify this process by integrating essential travel planning features into one unified platform. Users can explore destinations, compare simulated travel options, calculate estimated expenses, connect with like-minded travellers, collaborate in group rooms, and receive AI-powered travel assistance.

---

## ✨ Key Features

### 🗺️ Explore Destinations
- Discover popular travel destinations.
- Explore curated destination information.
- Browse visually interactive destination sections.
- Explore travel inspiration for different locations.

### ✈️ Flight Comparison & Booking Simulation
- Search flights between supported airports.
- Compare flights based on price, duration, and departure time.
- Explore different cabin classes.
- Interactive seat selection.
- Simulated booking confirmation with a booking reference.

### 🏨 Hotel & Stay Planning
- Explore accommodation options.
- Filter stays by location and preferences.
- Select room types and additional services.
- Calculate estimated accommodation costs.
- Generate a simulated digital stay pass.

### 🚕 Cab Comparison
- Compare estimated cab options from providers such as Uber, Ola, and Rapido.
- Compare estimated fares and travel durations.
- Calculate fare splitting for group travel.
- Explore different vehicle categories.
- Simulate ride booking and PIN-based confirmation.

### 🚇 Delhi Metro Route Planner
- Explore a schematic representation of the Delhi Metro.
- Calculate routes between selected stations.
- Estimate route fares and travel information.
- Explore metro travel as a cost-effective alternative.

### 🤝 Find My Saathi
- Discover travellers with similar travel preferences.
- Match travellers based on destination, budget, dates, interests, and travel style.
- Explore weighted preference-based matching.
- Connect with potential travel companions.
- Initiate conversations with matched travellers.

### 👥 Collaborative Group Travel
- Create or join travel planning rooms.
- Join rooms using unique six-character room codes.
- Collaborate with other travellers.
- Exchange messages in real time.
- Track online participants.
- Coordinate group travel activities.

### 🤖 AI Travel Assistant — TripBot
- AI-powered travel assistance using the Gemini API.
- Context-aware responses to travel-related queries.
- Group chat integration.
- Direct interaction using `@TripBot`.
- Proactive travel suggestions.
- Fallback responses when AI services are unavailable.

### 🧳 My Trips
- Organize simulated bookings and trip-related information.
- Maintain a centralized travel planning dashboard.
- Access trip-related details in one place.

### 🆘 Emergency & Safety Utilities
- Access travel-related emergency utilities.
- Find essential emergency information.
- Explore safety-oriented features while planning trips.

---

## 🛠️ Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB
- Mongoose
- MongoDB Memory Server (fallback)

### Real-Time Communication
- Socket.IO

### Authentication & Security
- JSON Web Tokens (JWT)
- bcryptjs

### AI Integration
- Google Gemini API

### Development Tools
- Visual Studio Code
- Git
- GitHub
- npm

---

## 🏗️ System Architecture

SafarSaathi follows a modular client-server architecture.

- **Frontend Layer:** Provides the interactive user interface and travel planning functionalities.
- **Backend Layer:** Handles API requests, application logic, authentication, and module integration.
- **Database Layer:** Manages user profiles, group rooms, and application-related data.
- **Real-Time Layer:** Enables collaborative communication using Socket.IO.
- **AI Layer:** Integrates Gemini-powered travel assistance.

---

## 📂 Project Structure

```text
SafarSaathi/
│
├── public/
│   ├── index.html
│   ├── css/
│   └── js/
│       ├── app.js
│       ├── flights.js
│       ├── saathi.js
│       ├── group.js
│       ├── comparison.js
│       └── emergency.js
│
├── server.js
├── package.json
├── .env
└── README.md
```

*The structure above is illustrative. Update it to reflect your actual project folders and filenames.*

---

## 

---

## 🔐 Security & Reliability

- Password hashing using bcryptjs.
- Token-based authentication using JWT.
- Environment-based configuration for sensitive credentials.
- Modular backend implementation.
- Database fallback support using MongoDB Memory Server.
- Fallback responses for AI service availability.

---

## 📌 Important Note

SafarSaathi is an academic and demonstration project.

Flight listings, hotel options, cab fares, metro calculations, bookings, passes, and related workflows may use simulated or estimated data. The platform demonstrates travel planning workflows and integrations and does not represent a live commercial travel booking system.

---

## 🔮 Future Scope

- Integration with real-time flight and hotel APIs.
- Live cab service integrations.
- Secure online payment integration.
- Advanced AI-based itinerary generation.
- Enhanced traveller identity verification.
- Advanced travel safety features.
- Expansion to additional cities and destinations.
- Mobile application development.
- Machine-learning-based traveller recommendations.
- Cloud deployment and scalability improvements.

---

## 👩‍💻 Developer

Developed as a full-stack travel planning and collaboration project.

**SafarSaathi — Your Journey, Planned Together.** ✈️🌍

---

⭐ If you find this project interesting, consider starring the repository!