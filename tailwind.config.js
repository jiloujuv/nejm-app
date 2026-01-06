/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                najmPurple: '#5B2D8B',
                najmOrange: '#F59E0B',
                najmBg: '#F8F7FC',
                success: '#22C55E',
                danger: '#EF4444',
            },
            borderRadius: {
                'xl': '1rem',
                '2xl': '1.5rem',
            }
        },
    },
    plugins: [],
}
