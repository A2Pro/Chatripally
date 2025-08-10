# Chatripally Frontend

A comprehensive cancer care platform built with Next.js, connecting patients with specialists, providing AI-powered screening, appointment management, and community support.

## Features

### 🔐 Authentication System
- User registration and login
- JWT-based authentication
- Protected routes with role-based access
- Password management and account security

### 🏥 Health Screening
- **AI-Powered Cancer Risk Assessment**: 7-question comprehensive screening
- **OpenAI Integration**: Personalized risk analysis and recommendations
- **Risk Scoring Algorithm**: Intelligent scoring based on multiple risk factors
- **Screening History**: Track and view previous assessments

### 🩺 Specialist Matching
- **Geographic Search**: Find specialists using Google Maps API
- **Vector-Based Matching**: AI-powered matching based on cancer type and profile
- **Real-time Availability**: View specialist availability and ratings
- **Emergency Alerts**: Send urgent alerts to nearby specialists

### 📅 Appointment Management
- **Booking System**: Schedule appointments with specialists
- **Appointment Tracking**: View upcoming, past, and cancelled appointments
- **Rescheduling**: Easy appointment rescheduling with available time slots
- **Status Management**: Track appointment status (scheduled, confirmed, completed)

### 📚 Resources & Education
- **Personalized Articles**: Content tailored to user's cancer type and profile
- **Lifestyle Tips**: Diet, exercise, and mental health guidance
- **Emergency Resources**: 24/7 hotlines and emergency contacts
- **Treatment Centers**: Directory of leading cancer treatment facilities

### 💬 Communication System
- **Direct Messaging**: Chat with specialists and support staff
- **Video Call Requests**: Request video consultations
- **Emergency Chat**: 24/7 emergency medical chat support
- **Real-time Notifications**: Stay updated on messages and alerts

### 👥 Support Groups
- **Community Building**: Join cancer-type specific support groups
- **Group Messaging**: Participate in group discussions
- **Ride Sharing**: Coordinate transportation to medical appointments
- **Peer Support**: Connect with others on similar journeys

### 👤 Profile Management
- **Personal Information**: Manage contact details and preferences
- **Medical Profile**: Secure storage of medical history and records
- **Privacy Controls**: Manage data sharing and account security
- **Location Services**: Enable location-based specialist matching

## Technology Stack

### Frontend
- **Next.js 14** with App Router
- **React 18** with Hooks and Context
- **Tailwind CSS** for styling and responsive design
- **React Hook Form** for form management
- **Axios** for API communication
- **Date-fns** for date manipulation
- **React Hot Toast** for notifications
- **Zustand** for state management

### Authentication & Security
- **JWT Authentication** with automatic token refresh
- **Protected Routes** using HOC pattern
- **Secure API Communication** with request interceptors
- **Input Validation** and sanitization

### External Integrations
- **OpenAI API** for AI-powered health analysis
- **Google Maps API** for specialist location services
- **Geolocation API** for user location services

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── dashboard/         # Main dashboard
│   ├── login/            # Authentication pages
│   ├── register/
│   ├── screening/        # Health screening system
│   ├── specialists/      # Specialist search and matching
│   ├── appointments/     # Appointment management
│   ├── resources/        # Educational resources
│   ├── messages/         # Communication system
│   ├── support-groups/   # Community support
│   ├── profile/          # Profile management
│   └── emergency/        # Emergency access
├── components/
│   └── layout/           # Shared layout components
├── hooks/
│   └── use-auth.js       # Authentication hook
├── services/
│   └── api.js           # API service layer
└── styles/
    └── globals.css       # Global styles and utility classes
```

## Getting Started

### Prerequisites
- Node.js 18 or higher
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd chatripally/frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env.local` file:
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Access the application**
   Open [http://localhost:3000](http://localhost:3000) in your browser

### Build for Production

```bash
npm run build
npm start
```

## API Integration

The frontend integrates seamlessly with the Python Flask backend:

- **Authentication**: JWT-based secure authentication
- **Health Data**: Secure medical information management
- **AI Services**: OpenAI integration for health analysis
- **Location Services**: Google Maps API for specialist location
- **Real-time Communication**: WebSocket support for messaging

## Key Features Deep Dive

### 🎯 AI-Powered Screening
- Comprehensive 7-question health assessment
- Machine learning risk analysis
- Personalized recommendations based on OpenAI
- Historical tracking and trend analysis

### 🗺️ Intelligent Specialist Matching
- Vector-based similarity matching
- Geographic proximity algorithms
- Rating and availability integration
- Emergency alert system

### 📱 Responsive Design
- Mobile-first responsive design
- Touch-friendly interfaces
- Optimized for all screen sizes
- Progressive Web App capabilities

### 🔒 Security & Privacy
- HIPAA-compliant data handling
- Encrypted medical information
- Secure authentication flows
- Privacy-first design principles

## Development Guidelines

### Code Organization
- **Components**: Reusable UI components in `/components`
- **Pages**: Next.js pages in `/app` directory
- **Hooks**: Custom React hooks in `/hooks`
- **Services**: API and external service integrations
- **Utilities**: Helper functions and utilities

### State Management
- **Authentication**: Global auth context
- **Form State**: React Hook Form for complex forms
- **API State**: Direct API integration with loading states
- **Local State**: Component-level useState for UI state

### Styling Approach
- **Utility-First**: Tailwind CSS for consistent styling
- **Component Classes**: Predefined component styles in globals.css
- **Responsive Design**: Mobile-first breakpoint system
- **Accessibility**: WCAG 2.1 AA compliance

## Testing Strategy

### Frontend Testing
- **Component Testing**: React Testing Library
- **Integration Testing**: API integration tests
- **E2E Testing**: Cypress for user workflows
- **Accessibility Testing**: axe-core integration

## Deployment

### Vercel Deployment (Recommended)
```bash
npm install -g vercel
vercel
```

### Docker Deployment
```bash
docker build -t chatripally-frontend .
docker run -p 3000:3000 chatripally-frontend
```

## Contributing

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- **Documentation**: Check the inline code documentation
- **Issues**: Create issues for bugs or feature requests
- **Discussions**: Use GitHub Discussions for questions

---

**Built with ❤️ for cancer care and support**