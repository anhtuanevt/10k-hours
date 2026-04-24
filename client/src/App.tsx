import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Categories from './pages/Categories';
import CategoryDetail from './pages/CategoryDetail';
import Pomodoro from './pages/Pomodoro';
import Tasks from './pages/Tasks';
import Heatmap from './pages/Heatmap';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="categories" element={<Categories />} />
        <Route path="categories/:id" element={<CategoryDetail />} />
        <Route path="pomodoro" element={<Pomodoro />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="heatmap" element={<Heatmap />} />
      </Route>
    </Routes>
  );
}
