// 应用配置
const config = {
    weatherApiKey: 'c49e2006522fec14c9927cada97798e5',
    defaultCity: 'Beijing',
    defaultNotificationTime: '08:00',
    defaultTempUnit: 'metric'
};

// DOM元素
const elements = {
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    saveSettings: document.getElementById('save-settings'),
    closeSettings: document.getElementById('close-settings'),
    cityInput: document.getElementById('city-input'),
    notificationTime: document.getElementById('notification-time'),
    tempUnit: document.getElementById('temp-unit'),
    enableNotifications: document.getElementById('enable-notifications'),
    temperature: document.getElementById('temperature'),
    weatherDesc: document.getElementById('weather-desc'),
    city: document.getElementById('city'),
    weatherIcon: document.getElementById('weather-icon'),
    feelsLike: document.getElementById('feels-like'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('wind-speed'),
    pressure: document.getElementById('pressure'),
    forecastList: document.getElementById('forecast-list'),
    tipsContent: document.getElementById('tips-content')
};

// 存储设置
function saveSettings(settings) {
    localStorage.setItem('weatherAppSettings', JSON.stringify(settings));
}

// 获取设置
function getSettings() {
    const savedSettings = localStorage.getItem('weatherAppSettings');
    return savedSettings ? JSON.parse(savedSettings) : {
        city: config.defaultCity,
        notificationTime: config.defaultNotificationTime,
        tempUnit: config.defaultTempUnit,
        enableNotifications: false
    };
}

// 初始化设置
function initSettings() {
    const settings = getSettings();
    elements.cityInput.value = settings.city;
    elements.notificationTime.value = settings.notificationTime;
    elements.tempUnit.value = settings.tempUnit;
    elements.enableNotifications.checked = settings.enableNotifications;
}

// 获取天气数据
async function getWeatherData(city, unit) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${config.weatherApiKey}&units=${unit}&lang=zh_cn`
        );
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('获取天气数据失败:', error);
        return null;
    }
}

// 获取天气预报
async function getForecastData(city, unit) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${config.weatherApiKey}&units=${unit}&lang=zh_cn&cnt=8`
        );
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('获取天气预报失败:', error);
        return null;
    }
}

// 获取天气图标
function getWeatherIcon(iconCode) {
    return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
}

// 格式化时间
function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

// 生成天气建议
function generateWeatherTips(weatherData) {
    if (!weatherData) return '无法获取天气建议';
    
    const temp = weatherData.main.temp;
    const weather = weatherData.weather[0].description;
    let tips = '';
    
    // 温度建议
    if (temp < 0) {
        tips += '天气寒冷，建议穿厚外套、帽子和手套，注意保暖！\n';
    } else if (temp < 10) {
        tips += '天气较冷，建议穿外套和毛衣，注意保暖！\n';
    } else if (temp < 20) {
        tips += '天气舒适，建议穿长袖衬衫或薄外套！\n';
    } else if (temp < 30) {
        tips += '天气温暖，建议穿短袖或轻薄衣物！\n';
    } else {
        tips += '天气炎热，建议穿短袖、短裤，注意防暑降温！\n';
    }
    
    // 天气状况建议
    if (weather.includes('雨')) {
        tips += '今天有雨，记得带伞，出门注意安全！\n';
    } else if (weather.includes('晴')) {
        tips += '今天晴天，阳光充足，注意防晒！\n';
    } else if (weather.includes('雪')) {
        tips += '今天有雪，路面可能湿滑，注意安全！\n';
    } else if (weather.includes('雾') || weather.includes('霾')) {
        tips += '今天能见度较低，出行注意安全！\n';
    } else if (weather.includes('风')) {
        tips += '今天风力较大，注意防风！\n';
    }
    
    return tips;
}

// 更新天气信息
async function updateWeather() {
    const settings = getSettings();
    const weatherData = await getWeatherData(settings.city, settings.tempUnit);
    const forecastData = await getForecastData(settings.city, settings.tempUnit);
    
    if (weatherData) {
        // 更新当前天气
        elements.temperature.textContent = `${Math.round(weatherData.main.temp)}°${settings.tempUnit === 'metric' ? 'C' : 'F'}`;
        elements.weatherDesc.textContent = weatherData.weather[0].description;
        elements.city.textContent = weatherData.name;
        elements.weatherIcon.style.backgroundImage = `url(${getWeatherIcon(weatherData.weather[0].icon)})`;
        
        // 更新天气详情
        elements.feelsLike.textContent = `${Math.round(weatherData.main.feels_like)}°${settings.tempUnit === 'metric' ? 'C' : 'F'}`;
        elements.humidity.textContent = `${weatherData.main.humidity}%`;
        elements.windSpeed.textContent = `${weatherData.wind.speed} m/s`;
        elements.pressure.textContent = `${weatherData.main.pressure} hPa`;
        
        // 更新天气建议
        elements.tipsContent.textContent = generateWeatherTips(weatherData);
    }
    
    if (forecastData) {
        // 更新天气预报
        elements.forecastList.innerHTML = '';
        forecastData.list.forEach(item => {
            const forecastItem = document.createElement('div');
            forecastItem.className = 'forecast-item';
            forecastItem.innerHTML = `
                <div class="forecast-time">${formatTime(item.dt)}</div>
                <div class="forecast-icon" style="background-image: url(${getWeatherIcon(item.weather[0].icon)})"></div>
                <div class="forecast-temp">${Math.round(item.main.temp)}°</div>
            `;
            elements.forecastList.appendChild(forecastItem);
        });
    }
}

// 请求通知权限
async function requestNotificationPermission() {
    if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }
    return false;
}

// 发送天气通知
function sendWeatherNotification(weatherData) {
    if ('Notification' in window && Notification.permission === 'granted') {
        const temp = Math.round(weatherData.main.temp);
        const weather = weatherData.weather[0].description;
        const tips = generateWeatherTips(weatherData);
        
        new Notification('天气提醒', {
            body: `今天${weatherData.name}的天气：${weather}，温度${temp}°C。\n\n${tips}`,
            icon: getWeatherIcon(weatherData.weather[0].icon)
        });
    }
}

// 设置定时通知
function setupNotification() {
    const settings = getSettings();
    if (!settings.enableNotifications) return;
    
    // 清除之前的定时器
    if (window.notificationTimer) {
        clearInterval(window.notificationTimer);
    }
    
    // 每天检查一次
    window.notificationTimer = setInterval(async () => {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        
        if (currentTime === settings.notificationTime) {
            const weatherData = await getWeatherData(settings.city, settings.tempUnit);
            if (weatherData) {
                sendWeatherNotification(weatherData);
            }
        }
    }, 60000); // 每分钟检查一次
}

// 初始化应用
function initApp() {
    // 初始化设置
    initSettings();
    
    // 加载天气数据
    updateWeather();
    
    // 设置定时通知
    setupNotification();
    
    // 绑定事件
    elements.settingsBtn.addEventListener('click', () => {
        elements.settingsModal.style.display = 'block';
    });
    
    elements.closeSettings.addEventListener('click', () => {
        elements.settingsModal.style.display = 'none';
    });
    
    elements.saveSettings.addEventListener('click', async () => {
        const settings = {
            city: elements.cityInput.value || config.defaultCity,
            notificationTime: elements.notificationTime.value || config.defaultNotificationTime,
            tempUnit: elements.tempUnit.value,
            enableNotifications: elements.enableNotifications.checked
        };
        
        if (settings.enableNotifications) {
            const hasPermission = await requestNotificationPermission();
            if (!hasPermission) {
                alert('需要通知权限才能发送天气提醒');
                settings.enableNotifications = false;
            }
        }
        
        saveSettings(settings);
        elements.settingsModal.style.display = 'none';
        updateWeather();
        setupNotification();
    });
    
    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === elements.settingsModal) {
            elements.settingsModal.style.display = 'none';
        }
    });
    
    // 每30分钟更新一次天气
    setInterval(updateWeather, 30 * 60 * 1000);
}

// 启动应用
initApp();
