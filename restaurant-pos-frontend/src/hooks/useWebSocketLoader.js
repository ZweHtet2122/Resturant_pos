import { useState, useEffect } from 'react';

export const useWebSocketLoader = () => {
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const loadScript = (url, id) => {
            return new Promise((resolve) => {
                if (document.getElementById(id)) return resolve();
                const script = document.createElement('script');
                script.src = url;
                script.id = id;
                script.async = true;
                script.onload = () => resolve();
                script.onerror = () => resolve();
                document.body.appendChild(script);
            });
        };
        const init = async() => {
            await loadScript('https://cdn.jsdelivr.net/npm/sockjs-client@1.6.1/dist/sockjs.min.js', 'sockjs');
            await loadScript('https://cdn.jsdelivr.net/npm/stompjs@2.3.3/lib/stomp.min.js', 'stomp');
            setLoaded(true);
        };
        init();
    }, []);

    return loaded;
};