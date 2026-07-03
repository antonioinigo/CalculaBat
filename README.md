# Carga S05 ⚡

Calculadora de tiempos de carga para el Changan Deepal S05 (batería LFP 68,8 kWh).

App en React + Vite con despliegue automático a GitHub Pages.

## Cómo publicarla (una sola vez)

1. Crea un repositorio nuevo en GitHub (público) llamado, por ejemplo, `carga-s05`.
2. Sube **todo el contenido de esta carpeta** al repositorio (incluida la carpeta oculta `.github`).
   - Desde Windows con git:
     ```bash
     git init
     git add .
     git commit -m "App de carga Deepal S05"
     git branch -M main
     git remote add origin https://github.com/TU_USUARIO/carga-s05.git
     git push -u origin main
     ```
3. En GitHub: **Settings → Pages → Source: GitHub Actions**.
4. Espera 1-2 minutos a que termine la action (pestaña **Actions**). Tu app quedará en:
   `https://TU_USUARIO.github.io/carga-s05/`

## En el iPhone

Abre esa URL en **Safari** → botón Compartir → **Añadir a pantalla de inicio**.
Se instalará como "Carga S05" con su propio icono y a pantalla completa.

## Desarrollo local (opcional)

```bash
npm install
npm run dev
```

## Actualizarla

Edita `src/App.jsx`, haz commit y push. GitHub la recompila y publica sola.
