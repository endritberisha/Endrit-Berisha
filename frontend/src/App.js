import { Navigate, Route, Routes, Link, useLocation } from 'react-router-dom';
import ParentPage from './pages/ParentPage';
import ChildPage from './pages/ChildPage';

function App() {
  const location = useLocation();

  const tabClass = (path) =>
    `rounded-full px-4 py-2 font-semibold ${
      location.pathname === path ? 'bg-sky-500 text-white' : 'bg-white text-sky-700'
    }`;

  return (
    <>
      <nav className="sticky top-0 z-50 border-b bg-sky-100/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-3">
          <Link className={tabClass('/parent')} to="/parent">
            Parent
          </Link>
          <Link className={tabClass('/child')} to="/child">
            Child
          </Link>
        </div>
      </nav>

      <Routes>
        <Route path="/parent" element={<ParentPage />} />
        <Route path="/child" element={<ChildPage />} />
        <Route path="*" element={<Navigate to="/parent" replace />} />
      </Routes>
    </>
  );
}

export default App;
