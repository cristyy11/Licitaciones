import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import PortalCiudadano from './pages/PortalCiudadano.jsx';
import Admin from './pages/Admin.jsx';
import NoEncontrado from './pages/NoEncontrado.jsx';

export default function App() {
  return (
    <div className="app">
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <Navbar />
      <main id="contenido" className="app-main">
        <Routes>
          <Route path="/" element={<PortalCiudadano />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
