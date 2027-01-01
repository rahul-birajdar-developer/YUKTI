// Import the official React plugin so Vite can understand JSX syntax and enable Fast Refresh.
import react from "@vitejs/plugin-react";
// Import defineConfig for better editor autocomplete and validation of Vite settings.
import { defineConfig } from "vite";

// Export the Vite configuration used when running `npm run dev` and `npm run build`.
export default defineConfig({
    // Enable React JSX transformation and instant hot-reloading while coding.
    plugins: [react()],

    // Configure the local development server settings.
    server: {
        // Run the frontend dev server on http://localhost:5173.
        // This origin must also be allowed in the backend CORS configuration.
        port: 5173,
    },
});
