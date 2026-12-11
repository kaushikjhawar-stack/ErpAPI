import { contextBridge } from 'electron';

// Expose only narrowly-scoped, reviewed desktop capabilities here.
contextBridge.exposeInMainWorld('desktopInfo', Object.freeze({ platform: process.platform }));
