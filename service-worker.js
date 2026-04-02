const CACHE_NAME = 'weather-app-v1';
const STATIC_ASSETS = [
    '.',
    'index.html',
    'style.css',
    'app.js',
    'manifest.json',
    'icons/icon-192x192.png',
    'icons/icon-512x512.png',
    'icons/maskable-icon-192x192.png',
    'icons/maskable-icon-512x512.png'
];

// 安装服务工作线程
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('缓存打开成功');
                return cache.addAll(STATIC_ASSETS);
            })
    );
    self.skipWaiting();
});

// 激活服务工作线程
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('删除旧缓存:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// 处理网络请求
self.addEventListener('fetch', (event) => {
    // 对于天气API请求，直接从网络获取
    if (event.request.url.includes('api.openweathermap.org')) {
        event.respondWith(
            fetch(event.request)
                .catch(() => {
                    return caches.match('/offline.html');
                })
        );
    } else {
        // 对于静态资源，优先从缓存获取
        event.respondWith(
            caches.match(event.request)
                .then((response) => {
                    return response || fetch(event.request)
                        .then((response) => {
                            // 如果是有效的响应，将其添加到缓存
                            if (response && response.status === 200 && response.type === 'basic') {
                                const responseToCache = response.clone();
                                caches.open(CACHE_NAME)
                                    .then((cache) => {
                                        cache.put(event.request, responseToCache);
                                    });
                            }
                            return response;
                        })
                        .catch(() => {
                            // 如果请求失败，返回离线页面
                            if (event.request.mode === 'navigate') {
                                return caches.match('/');
                            }
                        });
                })
        );
    }
});

// 后台同步
self.addEventListener('sync', (event) => {
    if (event.tag === 'weather-sync') {
        event.waitUntil(syncWeatherData());
    }
});

// 同步天气数据
async function syncWeatherData() {
    try {
        // 这里可以实现后台同步天气数据的逻辑
        console.log('后台同步天气数据');
    } catch (error) {
        console.error('后台同步失败:', error);
    }
}

// 推送通知
self.addEventListener('push', (event) => {
    if (!event.data) return;
    
    const data = event.data.json();
    const options = {
        body: data.body,
        icon: data.icon || 'icons/icon-192x192.png',
        badge: 'icons/icon-192x192.png',
        data: {
            url: data.url || '.'
        }
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// 点击通知
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    event.waitUntil(
        clients.openWindow(event.notification.data.url)
    );
});
