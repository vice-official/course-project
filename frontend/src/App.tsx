import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

interface CameraData {
    id: string;
    source: string;
    status: 'loading' | 'active' | 'error';
}

export default function App() {
    const [cameras, setCameras] = useState<CameraData[]>([]);
    const [sourceInput, setSourceInput] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState<'monitoring' | 'jupyter'>('monitoring');

    const fetchCameras = async () => {
        try {
            const res = await fetch("http://127.0.0.1:8000/api/cameras");
            const data = await res.json();
            if (Array.isArray(data)) {
                setCameras(data);
            }
        } catch (e) {
            console.error("Ошибка обновления данных:", e);
        }
    };

    useEffect(() => {
        fetchCameras();
        const interval = setInterval(fetchCameras, 2000);
        return () => clearInterval(interval);
    }, []);

    const handleAdd = async (e: FormEvent) => {
        e.preventDefault();
        if (!sourceInput.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await fetch("http://127.0.0.1:8000/api/cameras", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ source: sourceInput.trim() })
            });
            setSourceInput("");
            fetchCameras();
        } catch (e) {
            console.error(e);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await fetch(`http://127.0.0.1:8000/api/cameras/${id}`, {
                method: "DELETE"
            });
            fetchCameras();
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="app-container">
            <header className="site-header">
                <div className="tabs-toggle">
                    <button
                        className={`tab-btn ${activeTab === 'monitoring' ? 'active' : ''}`}
                        onClick={() => setActiveTab('monitoring')}
                    >
                        {activeTab === 'monitoring' && (
                            <motion.div layoutId="active-tab" className="active-tab-bg" />
                        )}
                        <span className="tab-text">Мониторинг</span>
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'jupyter' ? 'active' : ''}`}
                        onClick={() => setActiveTab('jupyter')}
                    >
                        {activeTab === 'jupyter' && (
                            <motion.div layoutId="active-tab" className="active-tab-bg" />
                        )}
                        <span className="tab-text">Конфигурация</span>
                    </button>
                </div>
            </header>

            <main className="main-content-wrapper">
                <AnimatePresence mode="wait">
                    {activeTab === 'monitoring' ? (
                        <motion.div
                            key="monitoring-tab"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="main-layout"
                        >
                            <section className="control-panel">
                                <div className="card">
                                    <h2>Добавление потока</h2>
                                    <p className="card-subtitle">Укажите индекс локальной камеры, путь к файлу или RTSP адрес трансляции</p>

                                    <form onSubmit={handleAdd} className="modern-form">
                                        <input
                                            type="text"
                                            placeholder="Источник потока..."
                                            value={sourceInput}
                                            onChange={(e) => setSourceInput(e.target.value)}
                                            className="modern-input"
                                        />
                                        <button type="submit" className="btn-primary" disabled={isSubmitting}>
                                            {isSubmitting ? 'Подключение...' : 'Подключить'}
                                        </button>
                                    </form>
                                </div>
                            </section>

                            <section className="streams-panel">
                                <div className="panel-header">
                                    <h2>Видеопотоки</h2>
                                    <span className="count-indicator">Всего: {cameras.length}</span>
                                </div>

                                <div className="matrix-grid">
                                    <AnimatePresence>
                                        {cameras.map((cam) => (
                                            <motion.div
                                                key={cam.id}
                                                initial={{ opacity: 0, scale: 0.98 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.98 }}
                                                transition={{ duration: 0.2 }}
                                                className={`stream-card ${cam.status}`}
                                            >
                                                <div className="video-wrapper">
                                                    {cam.status === 'active' ? (
                                                        <img
                                                            src={`http://127.0.0.1:8000/api/stream/${cam.id}`}
                                                            alt="Трансляция"
                                                            className="video-render"
                                                        />
                                                    ) : cam.status === 'loading' ? (
                                                        <div className="status-overlay">
                                                            <div className="css-spinner"></div>
                                                            <p>Загрузка потока...</p>
                                                        </div>
                                                    ) : (
                                                        <div className="status-overlay error">
                                                            <span className="error-icon">!</span>
                                                            <p>Ошибка подключения</p>
                                                        </div>
                                                    )}

                                                    {cam.status === 'active' && (
                                                        <div className="live-tag">
                                                            <span className="pulse-dot"></span> LIVE
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="stream-footer">
                                                    <div className="stream-info">
                                                        <span className="stream-source" title={cam.source}>
                                                            {cam.source}
                                                        </span>
                                                        <span className="stream-id">ID: {cam.id}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => handleDelete(cam.id)}
                                                        className="btn-delete"
                                                    >
                                                        Удалить
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>

                                    {cameras.length === 0 && (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="empty-state-card"
                                        >
                                            <h3>Список видеопотоков пуст</h3>
                                            <p>Используйте панель управления слева для подключения устройств.</p>
                                        </motion.div>
                                    )}
                                </div>
                            </section>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="jupyter-tab"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="jupyter-wrapper"
                        >
                            <div className="card jupyter-card">
                                <div className="jupyter-header">
                                    <div>
                                        <h2>Среда анализа и отладки</h2>
                                        <p className="card-subtitle">Проектирование и тестирование алгоритмов обработки данных</p>
                                    </div>
                                </div>
                                <div className="iframe-container">
                                    <iframe
                                        src="http://127.0.0.1:8888/lab"
                                        title="Среда разработки"
                                        className="jupyter-iframe"
                                        allow="camera; microphone; display-capture"
                                    />
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}