import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core/ },
            { name: 'three-renderer', test: /three\.module/ }
          ]
        }
      }
    }
  }
})
