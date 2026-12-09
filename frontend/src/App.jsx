import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Auth from './pages/Auth'
import AdvancedFeatures from './pages/AdvancedFeatures'
import Booking from './pages/Booking'
import EventDetail from './pages/EventDetail'
import EventList from './pages/EventList'
import Home from './pages/Home'
import MapDiscovery from './pages/MapDiscovery'
import PortalDashboard from './pages/PortalDashboard'
import Profile from './pages/Profile'
import TicketView from './pages/TicketView'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<EventList />} />
        <Route path="/advanced" element={<AdvancedFeatures />} />
        <Route path="/events/:slug" element={<EventDetail />} />
        <Route path="/events/:slug/book" element={<Booking />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/map" element={<MapDiscovery />} />
        <Route path="/admin/*" element={<PortalDashboard portal="admin" />} />
        <Route path="/host/*" element={<PortalDashboard portal="host" />} />
        <Route path="/booking/:id/ticket" element={<TicketView />} />
      </Routes>
    </Layout>
  )
}
