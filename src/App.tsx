import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { AppProvider } from './contexts/AppContext'
import { AnalysisPage } from './pages/AnalysisPage'
import { NavigationPage } from './pages/NavigationPage'
import { PlanningPage } from './pages/PlanningPage'
import { RoutesPage } from './pages/RoutesPage'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<PlanningPage />} />
            <Route path="routes" element={<RoutesPage />} />
            <Route path="analysis" element={<AnalysisPage />} />
            <Route path="navigation" element={<NavigationPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
