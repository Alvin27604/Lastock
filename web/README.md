# ラストック web frontend

React + Vite + Tailwind CSS. See `CLAUDE.md` in this folder for the rules and the API shapes.

```
npm install
npm run dev      # http://localhost:5173, /api is proxied to FastAPI on :8000
npm run build
```

Set `USE_MOCK` in `src/api.js` to `false` once the FastAPI endpoints are live.
