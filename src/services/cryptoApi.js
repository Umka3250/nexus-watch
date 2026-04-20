import axios from 'axios';

const isGithubPages = /github\.io$/i.test(window.location.hostname);

const client = axios.create({
  baseURL: isGithubPages ? 'https://api.coingecko.com/api/v3' : '/coingecko',
  timeout: 10000,
});

export const fetchMarkets = (currency = 'usd', perPage = 50) =>
  client.get('/coins/markets', {
    params: {
      vs_currency: currency,
      order: 'market_cap_desc',
      per_page: perPage,
      page: 1,
      sparkline: false,
      price_change_percentage: '24h',
    },
  });

export const fetchCoinHistory = (id, days = 7) =>
  client.get(`/coins/${id}/market_chart`, {
    params: { vs_currency: 'usd', days },
  });
