import axios from "axios";


const API = axios.create({
    baseURL: "https://yukti-1-zx80.onrender.com/api/users",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json"
    }
});

export default API;