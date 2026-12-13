import { useEffect, useState } from 'react';
import { HashRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Sidebar from './components/Sidebar';
import User from './pages/User';
import ControlBar from './components/ControlBar';
import Preloader from './components/Preloader';
import { useAppContext } from './context/AppContext';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Debug from './pages/Debug';
import Register from './pages/Register';

function AppContent() {
    const [isLoading, setIsLoading] = useState(true);
    const { state } = useAppContext();
    const location = useLocation();

    const isAuthOrDebug =
        location.pathname === '/debug' ||
        location.pathname === '/login' ||
        location.pathname === '/register';

    useEffect(() => {
        if (state.ready) {
            const timer = setTimeout(() => setIsLoading(false), 600);
            return () => clearTimeout(timer);
        }
        setIsLoading(true);
    }, [state.ready]);

    return (
        <div className="body overflow-hidden">
            {location.pathname !== '/debug' && isLoading && <Preloader />}
            {location.pathname !== '/debug' && <ControlBar />}
            {!isAuthOrDebug && <Sidebar />}
            <main className={`${isAuthOrDebug ? '' : 'ml-24 px-4 mt-4'} h-full overflow-hidden`}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/user" element={<User />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/debug" element={<Debug />} />
                    <Route path="/register" element={<Register />} />
                </Routes>
            </main>
        </div>
    );
}

export default function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    );
}
