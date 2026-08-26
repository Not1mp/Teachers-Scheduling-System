import axios from 'axios';

// Base URL for all API calls — backend runs on port 5000
const API = axios.create({
  baseURL: 'http://localhost:5000'
});

export default API;
