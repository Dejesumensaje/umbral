import { Application } from "pixi.js";
import display from "../../content/balance/display.json";
import { bindViewport } from "./viewportDom.ts";

const design = { width: display.internalWidth, height: display.internalHeight };

console.info(`Umbral build ${__BUILD_SHA__}`);

const canvas = document.getElementById("game") as HTMLCanvasElement;
const rotateNotice = document.getElementById("rotate") as HTMLElement;
const noWebgl = document.getElementById("no-webgl") as HTMLElement;

bindViewport(canvas, rotateNotice, design);

async function start(): Promise<void> {
  const app = new Application();
  try {
    // Forma de array: excluye WebGPU y Canvas (preference: 'webgl' sólo reordena).
    await app.init({
      canvas,
      width: design.width,
      height: design.height,
      preference: ["webgl"],
      resolution: 1,
      autoDensity: false,
      antialias: false,
      roundPixels: true,
      backgroundColor: 0x0b0d12,
    });
  } catch (error) {
    console.error(error);
    canvas.style.display = "none";
    noWebgl.hidden = false;
    return;
  }
  app.render();
}

void start();
