const DB_NAME = 'helios-capture-the-flag-audio-v1';
const STORE = 'recordings';

function openDatabase() {
  return new Promise((resolve, reject) => {
    let request;
    try { request = indexedDB.open(DB_NAME, 1); } catch (error) { reject(error); return; }
    let finished = false;
    const fail = error => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      reject(error);
    };
    const timeout = setTimeout(() => fail(new Error('Browser storage is unavailable.')), 5000);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, {keyPath: 'id'});
    request.onsuccess = () => {
      clearTimeout(timeout);
      const db = request.result;
      if (finished) { db.close(); return; }
      finished = true;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => fail(request.error);
    request.onblocked = () => fail(new Error('Browser storage is busy.'));
  });
}

function databaseRequest(db, mode, operation) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = operation(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error || request.error);
    transaction.onabort = () => reject(transaction.error || new Error('Storage was interrupted.'));
  });
}

const durationText = milliseconds => {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
};

const extensionFor = type => {
  const container = type.split(';', 1)[0].trim().toLowerCase();
  if (container === 'audio/webm') return 'webm';
  if (/mp4|aac/.test(container)) return 'm4a';
  if (/ogg|opus/.test(container)) return 'ogg';
  if (/wav/.test(container)) return 'wav';
  if (/mpeg|mp3/.test(container)) return 'mp3';
  return 'webm';
};

function microphoneError(error) {
  if (['NotAllowedError', 'PermissionDeniedError', 'SecurityError'].includes(error?.name)) {
    return 'Microphone access was not allowed. Enable it in your browser settings and try again, or choose an audio file.';
  }
  if (['NotFoundError', 'DevicesNotFoundError'].includes(error?.name)) {
    return 'No microphone was found. Connect one and try again, or choose an audio file.';
  }
  if (['NotReadableError', 'TrackStartError'].includes(error?.name)) {
    return 'The microphone could not be opened. Check whether another app is using it, or choose an audio file.';
  }
  return 'Recording could not start. Try again, or choose an audio file instead.';
}

export function initPodcast({onCapture} = {}) {
  const start = document.getElementById('record-start');
  const stop = document.getElementById('record-stop');
  const status = document.getElementById('record-status');
  const container = document.getElementById('recordings');
  const upload = document.getElementById('audio-upload');
  if (!start || !stop || !status || !container || !upload) return () => {};

  const records = new Map();
  const urls = new Map();
  const removed = new Set();
  const storageNote = document.createElement('p');
  storageNote.className = 'hint recording-storage-note';
  storageNote.textContent = 'Recordings stay in this browser. Download a copy to keep.';
  const list = document.createElement('div');
  list.className = 'recording-list';
  container.replaceChildren(storageNote, list);

  let disposed = false;
  let database = null;
  let persistent = true;
  let recorder = null;
  let stream = null;
  let timer = null;
  let requesting = false;
  let finishing = false;
  let startedAt = 0;
  let timerText = null;

  const sessionStorage = () => {
    persistent = false;
    storageNote.textContent = 'Browser storage is unavailable. Recordings last for this visit; download a copy to keep.';
  };
  const ready = openDatabase().then(db => {
    if (disposed) { db.close(); return null; }
    database = db;
    return db;
  }).catch(() => { if (!disposed) sessionStorage(); return null; });

  function setStatus(message) {
    status.textContent = message;
    timerText = null;
  }
  const isBusy = () => requesting || finishing || recorder?.state === 'recording';
  function updateButtons() {
    start.disabled = disposed || isBusy();
    stop.disabled = disposed || !recorder || recorder.state !== 'recording';
    upload.disabled = disposed || isBusy();
  }
  function releaseMicrophone() {
    if (timer) clearInterval(timer);
    timer = null;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  }

  function render() {
    list.replaceChildren();
    if (!records.size) {
      const empty = document.createElement('p');
      empty.className = 'hint';
      empty.textContent = 'No recordings yet.';
      list.append(empty);
      return;
    }
    for (const record of [...records.values()].sort((a, b) => b.createdAt - a.createdAt)) {
      if (!urls.has(record.id)) urls.set(record.id, URL.createObjectURL(record.blob));
      const article = document.createElement('article');
      article.className = 'recording';
      const title = document.createElement('h3');
      title.textContent = record.title;
      const metadata = document.createElement('p');
      metadata.className = 'hint';
      metadata.textContent = new Date(record.createdAt).toLocaleString();
      if (record.duration) metadata.textContent += ` · ${durationText(record.duration)}`;
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.preload = 'metadata';
      audio.src = urls.get(record.id);
      audio.setAttribute('aria-label', record.title);
      const actions = document.createElement('div');
      actions.className = 'tool-actions recording-actions';
      const download = document.createElement('a');
      download.href = urls.get(record.id);
      download.download = record.filename;
      download.className = 'secondary';
      download.textContent = 'Download audio';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'quiet';
      remove.textContent = 'Delete recording';
      remove.setAttribute('aria-label', `Delete ${record.title}`);
      remove.addEventListener('click', async () => {
        removed.add(record.id);
        records.delete(record.id);
        audio.pause();
        URL.revokeObjectURL(urls.get(record.id));
        urls.delete(record.id);
        render();
        try {
          const db = await ready;
          if (db) await databaseRequest(db, 'readwrite', store => store.delete(record.id));
          if (!isBusy()) setStatus('Recording deleted.');
        } catch {
          sessionStorage();
          if (!isBusy()) setStatus('Removed for this visit. Browser storage could not be updated, so this recording may return after a reload.');
        }
      });
      actions.append(download, remove);
      article.append(title, metadata, audio, actions);
      list.append(article);
    }
  }

  async function addRecording(blob, {title, filename, duration} = {}) {
    if (disposed) return;
    if (!blob.size) { setStatus('No audio was captured. Try recording again.'); return; }
    const createdAt = Date.now();
    const stamp = new Date(createdAt).toISOString().replace(/[:.]/g, '-');
    const record = {
      id: globalThis.crypto?.randomUUID?.() || `${createdAt}-${Math.random().toString(36).slice(2)}`,
      createdAt, blob, duration,
      title: title || `Podcast recording ${new Date(createdAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}`,
      filename: filename || `capture-the-flag-podcast-${stamp}.${extensionFor(blob.type)}`,
    };
    records.set(record.id, record);
    render();
    onCapture?.();
    try {
      const db = await ready;
      if (disposed || removed.has(record.id)) return;
      if (!db || !persistent) throw new Error('Session only');
      await databaseRequest(db, 'readwrite', store => store.put(record));
      if (!isBusy()) setStatus('Audio ready. Saved in this browser.');
    } catch {
      if (disposed) return;
      sessionStorage();
      if (!isBusy()) setStatus('Audio ready. Download a copy to keep it.');
    }
  }

  function stopRecording() {
    if (!recorder || recorder.state !== 'recording') return;
    finishing = true;
    setStatus('Finishing your recording…');
    try { recorder.stop(); } catch {
      finishing = false;
      recorder = null;
      setStatus('The recording could not be finished. Try again.');
    }
    releaseMicrophone();
    updateButtons();
  }

  async function startRecording() {
    if (disposed || isBusy()) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatus('Microphone recording is unavailable in this browser. Choose an audio file instead.');
      return;
    }
    requesting = true;
    setStatus('Allow microphone access to begin recording.');
    updateButtons();
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({audio: true, video: false});
      if (disposed) { microphone.getTracks().forEach(track => track.stop()); return; }
      stream = microphone;
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
        .find(type => MediaRecorder.isTypeSupported?.(type));
      const current = new MediaRecorder(stream, mimeType ? {mimeType} : undefined);
      recorder = current;
      const chunks = [];
      let recordingError = false;
      current.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data); });
      current.addEventListener('error', () => {
        recordingError = true;
        releaseMicrophone();
        setStatus('Recording was interrupted. Any captured audio will appear below.');
      });
      current.addEventListener('stop', () => {
        const duration = Date.now() - startedAt;
        releaseMicrophone();
        recorder = null;
        finishing = false;
        requesting = false;
        updateButtons();
        if (disposed) return;
        const blob = new Blob(chunks, {type: current.mimeType || chunks[0]?.type || 'audio/webm'});
        if (!blob.size && recordingError) { setStatus('Recording was interrupted before audio was captured. Please try again.'); return; }
        void addRecording(blob, {duration});
      });
      stream.getAudioTracks().forEach(track => track.addEventListener('ended', stopRecording, {once: true}));
      current.start();
      startedAt = Date.now();
      requesting = false;
      setStatus('Recording. Select Stop recording when you are done. ');
      timerText = document.createElement('span');
      timerText.className = 'recording-timer';
      timerText.setAttribute('aria-hidden', 'true');
      timerText.textContent = '00:00';
      status.append(timerText);
      timer = setInterval(() => { if (timerText) timerText.textContent = durationText(Date.now() - startedAt); }, 1000);
    } catch (error) {
      releaseMicrophone();
      recorder = null;
      requesting = false;
      setStatus(microphoneError(error));
    } finally {
      requesting = false;
      updateButtons();
    }
  }

  function uploadAudio() {
    const file = upload.files?.[0];
    upload.value = '';
    if (!file || disposed) return;
    if (!file.size || (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|webm|ogg|opus|aac|flac|aiff|mp4)$/i.test(file.name))) {
      setStatus('Choose a non-empty audio file.');
      return;
    }
    const filename = file.name.replace(/[\\/<>:"|?*\u0000-\u001f]/g, '-');
    void addRecording(file, {title: filename, filename});
  }

  start.addEventListener('click', startRecording);
  stop.addEventListener('click', stopRecording);
  upload.addEventListener('change', uploadAudio);
  window.addEventListener('pagehide', stopRecording);
  render();
  updateButtons();
  void ready.then(async db => {
    if (!db || disposed) return;
    try {
      const saved = await databaseRequest(db, 'readonly', store => store.getAll());
      if (disposed) return;
      for (const record of saved) {
        if (record?.blob instanceof Blob && record.blob.size && !removed.has(record.id)) records.set(record.id, record);
      }
      render();
      if (records.size) onCapture?.();
    } catch { if (!disposed) sessionStorage(); }
  });

  return () => {
    disposed = true;
    stopRecording();
    releaseMicrophone();
    database?.close();
    start.removeEventListener('click', startRecording);
    stop.removeEventListener('click', stopRecording);
    upload.removeEventListener('change', uploadAudio);
    window.removeEventListener('pagehide', stopRecording);
    container.querySelectorAll('audio').forEach(audio => audio.pause());
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
  };
}
