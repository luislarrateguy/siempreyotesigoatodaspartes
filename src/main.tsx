import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Vacio } from './components/ui';
import { Home } from './pages/Home';
import { Buscar } from './pages/Buscar';
import { CategoriaPage } from './pages/Categoria';
import { EquipoPage } from './pages/Equipo';
import { JugadorPage } from './pages/Jugador';
import { ClubPage } from './pages/Club';
import { PartidoPage } from './pages/Partido';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      gcTime: 30 * 60_000,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="buscar" element={<Buscar />} />
            <Route path="categoria/:id" element={<CategoriaPage />} />
            <Route path="equipo/:id" element={<EquipoPage />} />
            <Route path="jugador/:id" element={<JugadorPage />} />
            <Route path="club/:id" element={<ClubPage />} />
            <Route path="partido/:id" element={<PartidoPage />} />
            <Route path="*" element={<Vacio>Página no encontrada.</Vacio>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
