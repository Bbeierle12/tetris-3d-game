// Minimal DOM/WebGL stubs for tests
// Provide a default canvas.getContext implementation if not present
if (typeof HTMLCanvasElement !== 'undefined') {
  const originalGetContext = (HTMLCanvasElement.prototype as any).getContext;
  if (!originalGetContext) {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: jest.fn(() => ({
        clearColor: jest.fn(),
        enable: jest.fn(),
        clear: jest.fn(),
        DEPTH_TEST: 2929,
        COLOR_BUFFER_BIT: 16384,
        DEPTH_BUFFER_BIT: 256,
      })),
    });
  }
}

// requestAnimationFrame stub for any code that may rely on it
if (typeof window !== 'undefined' && !(window as any).requestAnimationFrame) {
  (window as any).requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
}

