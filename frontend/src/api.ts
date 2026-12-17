import { useEffect, useState } from 'react';
import type { Simulation, Trace } from './types';

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(
    `/api/${path}`,
    body === undefined
      ? undefined
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
  );
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail = payload?.detail;
    throw new Error(
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail
              .map(
                (item: { msg: string; loc: string[] }) => `${item.loc.slice(1).join('.')} ${item.msg}`,
              )
              .join(' · ')
          : `Backend request failed (${response.status}).`,
    );
  }
  return response.json() as Promise<T>;
}

export function useLive() {
  const [state, setState] = useState<Simulation | null>(null);
  const [connected, setConnected] = useState(false);
  const [event, setEvent] = useState<Trace | null>(null);
  useEffect(() => {
    let socket: WebSocket;
    let retry: number;
    let disposed = false;
    const connect = () => {
      socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      socket.onopen = () => {
        if (!disposed) setConnected(true);
      };
      socket.onmessage = ({ data }) => {
        const packet = JSON.parse(data);
        if (packet.type === 'simulation') setState(packet.data);
        if (packet.type === 'algorithm') setEvent(packet.data);
      };
      socket.onclose = () => {
        if (disposed) return;
        setConnected(false);
        retry = window.setTimeout(connect, 1200);
      };
    };
    connect();
    return () => {
      disposed = true;
      clearTimeout(retry);
      socket.close();
    };
  }, []);
  return { state, setState, connected, event };
}

export function download(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
