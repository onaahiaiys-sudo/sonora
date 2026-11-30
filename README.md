# Sonora Music

Player de música para PC (Electron + React) que junta suas plataformas em um só lugar.
Hoje: **YouTube Music** (playlists, recomendações, curtidas), crossfade, fila editável,
letras sincronizadas, modo vídeo, playlists próprias, timer para dormir e atalhos.

## Baixar o app (sem instalar nada)

Vá na aba **Releases** deste repositório e baixe:

- `Sonora-Music-Setup.exe` instalador
- `Sonora-Music-Portable.exe` roda direto, sem instalar

Cada vez que o código muda, o GitHub Actions gera uma nova versão automaticamente.

## Desenvolvimento

Precisa do Node.js 20+.

```bash
npm install
npm run dev     # desenvolvimento
npm run start   # versão compilada
npm run dist    # instalador local (pasta release/)
```

## Estrutura

- `electron/` processo principal, login, YouTube Music (`ytmusic.js`), letras (`lyrics.js`)
- `src/player/engine.ts` motor com dois players e crossfade
- `src/store.ts` fila, shuffle, repeat, rádio, playlists, timer
- `src/components`, `src/pages` interface

O YouTube Music é acessado pelo `youtubei.js` (biblioteca não oficial). Se o YouTube mudar algo,
rode `npm update youtubei.js`.
