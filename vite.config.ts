import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
// import tailwindcssPlugin from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const clientUrl = env.VITE_CLIENT_URL?.trim().replace(/\/+$/, '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      cors: clientUrl ? { origin: clientUrl } : true,
    },
  }
})

// function tailwindcss(): import("vite").PluginOption {
//   return tailwindcssPlugin()
// }

