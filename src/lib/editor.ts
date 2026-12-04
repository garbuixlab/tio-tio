/** Estat de l'editor (01 Crea), desat al navegador a cada canvi. */
import { useEffect, useReducer, useState } from 'react';
import { BELLY, DEFAULT_LOOK, MESSAGE_MAX, type Food, type TioLook } from './model';

const KEY = 'tio.editor.v1';

export interface EditorState extends TioLook {
  ate: Food[];
  url: string;
  image: string;
  code: string;
  message: string;
}

const INITIAL: EditorState = { ...DEFAULT_LOOK, ate: [], url: '', image: '', code: '', message: '' };

type Action =
  | { type: 'look'; patch: Partial<TioLook> }
  | { type: 'resetLook' }
  | { type: 'feed'; food: Food }
  | { type: 'unfeed' }
  | { type: 'gift'; patch: Partial<Pick<EditorState, 'url' | 'image' | 'code' | 'message'>> };

function reducer(s: EditorState, a: Action): EditorState {
  switch (a.type) {
    case 'look':
      return { ...s, ...a.patch };
    case 'resetLook':
      return { ...s, ...DEFAULT_LOOK };
    case 'feed':
      return s.ate.length >= BELLY ? s : { ...s, ate: [...s.ate, a.food] };
    case 'unfeed':
      return { ...s, ate: s.ate.slice(0, -1) };
    case 'gift':
      return { ...s, ...a.patch, message: (a.patch.message ?? s.message).slice(0, MESSAGE_MAX) };
  }
}

function load(): EditorState {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...INITIAL, ...(JSON.parse(raw) as Partial<EditorState>) } : INITIAL;
  } catch {
    return INITIAL;
  }
}

export function useEditor() {
  const [s, dispatch] = useReducer(reducer, undefined, load);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  useEffect(() => {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    setSavedAt(Date.now());
  }, [s]);
  return { s, dispatch, savedAt };
}
