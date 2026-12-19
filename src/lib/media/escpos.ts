'use client';

import type { ThermalRasterResult } from './thermal';

/**
 * Encodes a 1-bit ThermalRasterResult into ESC/POS `GS v 0` raster bit-image commands
 * followed by paper feed & partial cut (`GS V 66 20`).
 * Splits tall images into 256-row chunks so low-RAM Bluetooth/USB receipt printers never overflow buffers.
 */
export function encodeEscPosRaster(result: ThermalRasterResult, opts: { cut?: boolean; feedLines?: number } = {}): Uint8Array {
  const { width, height, bits } = result;
  const bytesPerRow = Math.ceil(width / 8);
  const chunkHeight = 256;
  const parts: Uint8Array[] = [];

  // Initialize printer (ESC @) + center align (ESC a 1)
  parts.push(new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x01]));

  for (let y0 = 0; y0 < height; y0 += chunkHeight) {
    const h = Math.min(chunkHeight, height - y0);
    const xL = bytesPerRow & 0xff;
    const xH = (bytesPerRow >> 8) & 0xff;
    const yL = h & 0xff;
    const yH = (h >> 8) & 0xff;

    // GS v 0 m xL xH yL yH [data]
    const header = new Uint8Array([0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH]);
    const payload = new Uint8Array(bytesPerRow * h);

    for (let dy = 0; dy < h; dy++) {
      const rowOffset = (y0 + dy) * width;
      const outRow = dy * bytesPerRow;
      for (let x = 0; x < width; x++) {
        if (bits[rowOffset + x]) {
          payload[outRow + (x >> 3)] |= 0x80 >> (x & 7);
        }
      }
    }

    parts.push(header, payload);
  }

  // Feed N lines (ESC d n)
  const feed = Math.min(12, Math.max(0, opts.feedLines ?? 4));
  if (feed > 0) parts.push(new Uint8Array([0x1b, 0x64, feed]));

  // Partial cut (GS V 66 16) — ignored safely by tear-bar printers without a cutter
  if (opts.cut !== false) {
    parts.push(new Uint8Array([0x1d, 0x56, 0x42, 0x10]));
  }

  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    combined.set(p, offset);
    offset += p.length;
  }
  return combined;
}

export function supportsWebUsb(): boolean {
  return typeof navigator !== 'undefined' && 'usb' in navigator && typeof (navigator as any).usb?.requestDevice === 'function';
}

export function supportsWebBluetooth(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as any).bluetooth?.requestDevice === 'function'
  );
}

export interface DirectPrinterCapabilities {
  webUsb: boolean;
  webBluetooth: boolean;
  anyDirect: boolean;
}

export function getDirectPrinterCapabilities(): DirectPrinterCapabilities {
  const webUsb = supportsWebUsb();
  const webBluetooth = supportsWebBluetooth();
  return { webUsb, webBluetooth, anyDirect: webUsb || webBluetooth };
}

/** Sends ESC/POS bytes to a paired USB thermal printer via WebUSB (Chrome/Edge). */
export async function printEscPosViaWebUsb(result: ThermalRasterResult): Promise<void> {
  if (!supportsWebUsb()) throw new Error('WebUSB is not supported in this browser.');
  const usb = (navigator as any).usb;
  // Class 7 = USB Printer class; allow user to pick any printer device
  const device = await usb.requestDevice({ filters: [{ classCode: 7 }] });
  await device.open();
  try {
    if (!device.configuration) await device.selectConfiguration(1);
    const iface = device.configuration.interfaces.find((i: any) =>
      i.alternates.some((a: any) => a.endpoints.some((e: any) => e.direction === 'out')),
    );
    if (!iface) throw new Error('No printable USB bulk-out interface found on this device.');
    await device.claimInterface(iface.interfaceNumber);
    const alt = iface.alternates[0];
    const endpoint = alt.endpoints.find((e: any) => e.direction === 'out');
    if (!endpoint) throw new Error('No output endpoint found on USB printer.');

    const payload = encodeEscPosRaster(result);
    const chunkSize = 4096;
    for (let i = 0; i < payload.length; i += chunkSize) {
      await device.transferOut(endpoint.endpointNumber, payload.subarray(i, i + chunkSize));
    }
  } finally {
    try {
      await device.close();
    } catch {
      /* ignore close errors */
    }
  }
}

// Common BLE GATT service UUIDs used by 58mm/80mm ESC/POS Bluetooth thermal printers
const BLE_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
];

/** Sends ESC/POS bytes to a paired BLE thermal printer via Web Bluetooth (Chrome/Edge/Android). */
export async function printEscPosViaBluetooth(result: ThermalRasterResult): Promise<void> {
  if (!supportsWebBluetooth()) throw new Error('Web Bluetooth is not supported in this browser.');
  const bt = (navigator as any).bluetooth;
  const device = await bt.requestDevice({
    acceptAllDevices: true,
    optionalServices: BLE_PRINTER_SERVICES,
  });
  const server = await device.gatt.connect();
  try {
    let writableChar: any = null;
    for (const svcId of BLE_PRINTER_SERVICES) {
      try {
        const svc = await server.getPrimaryService(svcId);
        const chars = await svc.getCharacteristics();
        writableChar = chars.find((c: any) => c.properties?.write || c.properties?.writeWithoutResponse);
        if (writableChar) break;
      } catch {
        /* try next common service UUID */
      }
    }
    if (!writableChar) {
      throw new Error('Could not find a writable ESC/POS characteristic on this Bluetooth printer.');
    }

    const payload = encodeEscPosRaster(result);
    const mtuChunk = 180;
    for (let i = 0; i < payload.length; i += mtuChunk) {
      const slice = payload.subarray(i, i + mtuChunk);
      if (writableChar.properties?.writeWithoutResponse && writableChar.writeValueWithoutResponse) {
        await writableChar.writeValueWithoutResponse(slice);
      } else {
        await writableChar.writeValue(slice);
      }
      await new Promise((r) => setTimeout(r, 12));
    }
  } finally {
    try {
      device.gatt?.disconnect();
    } catch {
      /* ignore */
    }
  }
}
