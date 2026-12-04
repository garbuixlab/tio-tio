/** Estat de l'editor (fase 1: el tió · fase 2: el regal), desat al navegador a cada canvi. */
import { useEffect, useReducer, useState } from 'react';
import { DEFAULT_LOOK, DEFAULT_TITLE, FOOD_MAX, IMAGES_MAX, MESSAGE_MAX, TITLE_MAX, type Food, type TioLook } from './model';

const KEY = 'tio.editor.v2';

export interface EditorState extends TioLook {
  ate: Food[];
  title: string;
  images: string[];
  message: string;
}

const INITIAL: EditorState = { ...DEFAULT_LOOK, ate: [], title: DEFAULT_TITLE, images: [], message: '' };

type Action =
  | { type: 'look'; patch: Partial<TioLook> }
  | { type: 'resetLook' }
  | { type: 'feed'; food: Food }
  | { type: 'unfeed' }
  | { type: 'unfeedFood'; food: Food }
  | { type: 'gift'; patch: Partial<Pick<EditorState, 'title' | 'message'>> }
  | { type: 'addImage'; src: string }
  | { type: 'removeImage'; index: number };

function reducer(s: EditorState, a: Action): EditorState {
  switch (a.type) {
    case 'look':
      return { ...s, ...a.patch };
    case 'resetLook':
      return { ...s, ...DEFAULT_LOOK };
    case 'feed':
      return s.ate.length >= FOOD_MAX ? s : { ...s, ate: [...s.ate, a.food] };
    case 'unfeed':
      return { ...s, ate: s.ate.slice(0, -1) };
    case 'unfeedFood': {
      const i = s.ate.lastIndexOf(a.food);
      return i < 0 ? s : { ...s, ate: [...s.ate.slice(0, i), ...s.ate.slice(i + 1)] };
    }
    case 'gift':
      return {
        ...s,
        ...a.patch,
        title: (a.patch.title ?? s.title).slice(0, TITLE_MAX),
        message: (a.patch.message ?? s.message).slice(0, MESSAGE_MAX),
      };
    case 'addImage':
      return s.images.length >= IMAGES_MAX ? s : { ...s, images: [...s.images, a.src] };
    case 'removeImage':
      return { ...s, images: s.images.filter((_, i) => i !== a.index) };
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
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s));
      setSavedAt(Date.now());
    } catch {
      /* si les imatges no hi caben, no es desa (l'estat en memòria continua) */
    }
  }, [s]);
  return { s, dispatch, savedAt };
}
