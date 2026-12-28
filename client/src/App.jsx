import { Link, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { HandoversPage } from './pages/HandoversPage.jsx';
import { ImportPage } from './pages/ImportPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MapPage } from './pages/MapPage.jsx';
import { PeoplePage } from './pages/PeoplePage.jsx';
import { PersonPage } from './pages/PersonPage.jsx';
import { ServiceFormPage } from './pages/ServiceFormPage.jsx';
import { ServicesPage } from './pages/ServicesPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';

export function App() {
  return (
    <>
      <Header />
      <main className="page">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<MapPage />} />
            <Route path="/handovers" element={<HandoversPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/people" element={<PeoplePage />} />
            <Route path="/people/:id" element={<PersonPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/new" element={<ServiceFormPage />} />
            <Route path="/services/:id/edit" element={<ServiceFormPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}

function NotFound() {
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <Link to="/">Back to the map</Link>
    </div>
  );
}
