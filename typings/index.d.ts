interface WxCanvas {
  width: number;
  height: number;
  getContext(contextId: '2d'): CanvasRenderingContext2D;
}

interface Wx {
  [key: string]: any;
}

declare const wx: Wx;
declare const canvas: WxCanvas;
