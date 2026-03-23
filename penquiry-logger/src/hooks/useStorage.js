import { useState, useCallback } from 'react';

const CODER_KEY = 'penquiry_coder_id';

function safeGet(key) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : null;
  } catch { return null; }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export function useStorage() {
  const [coderId, setCoderIdState] = useState(() => safeGet(CODER_KEY) || '');

  const setCoderId = useCallback((id) => {
    setCoderIdState(id);
    safeSet(CODER_KEY, id);
  }, []);

  const saveSession = useCallback(() => { return true; }, []);
  const loadSession = useCallback(() => { return null; }, []);
  const getAllSessions = useCallback(() => { return []; }, []);
  const importSessions = useCallback(() => { return 0; }, []);
  const clearAllData = useCallback(() => { }, []);

  return {
    coderId,
    setCoderId,
    saveSession,
    loadSession,
    getAllSessions,
    importSessions,
    clearAllData,
  };
}
