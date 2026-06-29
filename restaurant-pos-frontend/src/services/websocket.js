import SockJS from 'sockjs-client';
import Stomp from 'stompjs';

let stompClient = null;
let connected = false;
const subscriptions = new Map();
let pendingSubscriptions = [];

export const connectWebSocket = (onConnect, onDisconnect) => {
    if (connected) return;
    const socket = new SockJS('http://localhost:8080/ws');
    stompClient = Stomp.over(socket);
    stompClient.debug = null;
    stompClient.connect({}, () => {
        connected = true;
        pendingSubscriptions.forEach(({ topic, callback }) => {
            const sub = stompClient.subscribe(topic, (msg) => {
                const data = JSON.parse(msg.body);
                callback(data);
            });
            subscriptions.set(topic, sub);
        });
        pendingSubscriptions = [];
        if (onConnect) onConnect();
    }, () => {
        connected = false;
        if (onDisconnect) onDisconnect();
    });
};

export const disconnectWebSocket = () => {
    if (stompClient && connected) {
        stompClient.disconnect();
        connected = false;
        subscriptions.clear();
    }
};

export const subscribeToTopic = (topic, callback) => {
    if (!stompClient || !connected) {
        pendingSubscriptions.push({ topic, callback });
        return null;
    }
    const sub = stompClient.subscribe(topic, (msg) => {
        const data = JSON.parse(msg.body);
        callback(data);
    });
    subscriptions.set(topic, sub);
    return sub;
};

export const unsubscribeFromTopic = (topic) => {
    const sub = subscriptions.get(topic);
    if (sub) {
        sub.unsubscribe();
        subscriptions.delete(topic);
    }
};