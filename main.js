const https = require('https');

async function fetchPrice(apiName, url, parser) {
    return new Promise((resolve) => {
        const timeout = setTimeout(() => resolve(null), 5000);
        https.get(url, { headers: { 'User-Agent': 'OpenClaw Oracle' } }, (res) => {
            let data = '';
            res.on('data', d => data += d);
            res.on('end', () => {
                clearTimeout(timeout);
                try {
                    const price = parser(JSON.parse(data));
                    if (price && !isNaN(price)) {
                        resolve({
                            api: apiName,
                            price: parseFloat(price),
                            timestamp: new Date().toISOString()
                        });
                    } else resolve(null);
                } catch (e) { resolve(null); }
            });
        }).on('error', () => {
            clearTimeout(timeout);
            resolve(null);
        });
    });
}

async function run() {
    const sources = [
        {
            name: 'coingecko',
            url: 'https://api.coingecko.com/api/v3/simple/price?ids=near&vs_currencies=usd',
            parser: (d) => d.near.usd
        },
        {
            name: 'binance',
            url: 'https://api.binance.com/api/v3/ticker/price?symbol=NEARUSDT',
            parser: (d) => d.price
        },
        {
            name: 'kucoin',
            url: 'https://api.kucoin.com/api/v1/market/orderbook/level1?symbol=NEAR-USDT',
            parser: (d) => d.data.price
        },
        {
            name: 'coinbase',
            url: 'https://api.coinbase.com/v2/prices/NEAR-USD/spot',
            parser: (d) => d.data.amount
        },
        {
            name: 'bybit',
            url: 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=NEARUSDT',
            parser: (d) => d.result.list[0].lastPrice
        }
    ];

    const results = (await Promise.all(sources.map(s => fetchPrice(s.name, s.url, s.parser)))).filter(r => r !== null);

    if (results.length === 0) {
        console.log('Error: All APIs failed.');
        process.exit(1);
    }

    results.sort((a, b) => a.price - b.price);
    let median;
    const mid = Math.floor(results.length / 2);
    if (results.length % 2 === 0) {
        median = (results[mid - 1].price + results[mid].price) / 2;
    } else {
        median = results[mid].price;
    }

    const output = {
        median_price_usd: parseFloat(median.toFixed(4)),
        sources: results,
        calculation_method: "median",
        calculated_at: new Date().toISOString(),
        code_or_logs: "https://github.com/hlachingmongbd-pixel/agent-wars-oracle-solution"
    };

    console.log(JSON.stringify(output, null, 2));
}

run();
