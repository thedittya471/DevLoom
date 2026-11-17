// Browser buffer polyfill for safe-buffer and isomorphic-git

export class BrowserBuffer {
  static from(arg: any, encodingOrOffset?: any, length?: any): Uint8Array {
    if (typeof arg === 'string') {
      return new TextEncoder().encode(arg);
    }
    if (arg instanceof ArrayBuffer) {
      return new Uint8Array(arg, encodingOrOffset || 0, length !== undefined ? length : arg.byteLength);
    }
    if (ArrayBuffer.isView(arg)) {
      return new Uint8Array(arg.buffer, arg.byteOffset, arg.byteLength);
    }
    if (Array.isArray(arg)) {
      return new Uint8Array(arg);
    }
    if (typeof arg === 'number') {
      return new Uint8Array(arg);
    }
    return new Uint8Array(0);
  }

  static alloc(size: number, fill: number | string = 0): Uint8Array {
    const buf = new Uint8Array(size);
    if (fill) {
      const fillVal = typeof fill === 'string' ? fill.charCodeAt(0) : fill;
      buf.fill(fillVal);
    }
    return buf;
  }

  static allocUnsafe(size: number): Uint8Array {
    return new Uint8Array(size);
  }

  static allocUnsafeSlow(size: number): Uint8Array {
    return new Uint8Array(size);
  }

  static isBuffer(b: any): boolean {
    return b instanceof Uint8Array;
  }

  static concat(list: Uint8Array[], totalLength?: number): Uint8Array {
    const len = totalLength ?? list.reduce((acc, curr) => acc + curr.length, 0);
    const result = new Uint8Array(len);
    let offset = 0;
    for (const item of list) {
      result.set(item, offset);
      offset += item.length;
    }
    return result;
  }
}

if (typeof window !== 'undefined') {
  const win = window as any;
  if (!win.Buffer) {
    win.Buffer = BrowserBuffer;
  }
  if (!win.global) {
    win.global = window;
  }
  if (!win.process) {
    win.process = { env: {}, browser: true };
  }
}

export const Buffer = BrowserBuffer;

export default {
  Buffer: BrowserBuffer,
};
