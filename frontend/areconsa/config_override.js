(function() {
    const originalFetch = window.fetch;
    window.fetch = function(url, options) {
        if (typeof url === 'string') {
            if (url.startsWith('/api/')) {
                url = 'http://10.0.0.10:8082' + url;
            } else if (url.startsWith('api/')) {
                url = 'http://10.0.0.10:8082/' + url;
            } else if (url.includes('10.0.0.10') && !url.includes(':8082') && !url.includes(':6002')) {
                url = url.replace('http://10.0.0.10', 'http://10.0.0.10:8082');
            } else if (url.includes(':6002')) {
                url = url.replace(/:\d+/, ':8082');
            }
        }
        return originalFetch.apply(this, arguments);
    };
    console.log("🛡️ Parche de red Areconsa v2 activo y apuntando a 8082.");
})();
