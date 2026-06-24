const https = require('https');

https.get('https://www.youtube.com/results?search_query=dandelions+instrumental', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        const match = data.match(/"videoId":"([^"]{11})"/);
        if (match) {
            console.log("FOUND ID: " + match[1]);
        } else {
            console.log("Not found.");
        }
    });
});
