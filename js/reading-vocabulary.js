/* Contextual words saved from reading. This collection never changes catalog progress. */
(() => {
    'use strict';

    const STORAGE_KEY = 'nepali-reading-vocabulary-v1';
    const ROUTE = /^#[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
    const subscribers = new Set();
    const pending = new Map();
    let cached = new Map();
    let persistence = { available: true, reason: null };

    function text(value, limit, required = false) {
        if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) return null;
        return value;
    }

    function validRoute(route) {
        return typeof route === 'string' && route.length <= 205 && ROUTE.test(route);
    }

    function idFor(storyRoute, word) {
        if (!validRoute(storyRoute) || text(word, 200, true) === null || word !== word.trim()) return null;
        try { return `reading:${storyRoute.slice(1)}:${encodeURIComponent(word.normalize('NFC'))}`; }
        catch (_) { return null; }
    }

    function normalizeRecord(input, { stored = false, savedAt } = {}) {
        if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
        const id = idFor(input.storyRoute, input.word);
        if (!id || (input.id !== undefined && input.id !== id)) return null;
        if (text(input.meaning, 1000, true) === null || text(input.storyTitle, 300, true) === null) return null;
        const roman = input.roman === undefined ? '' : text(input.roman, 300);
        const context = input.context === undefined ? '' : text(input.context, 6000);
        if (roman === null || context === null) return null;
        const record = {
            id, word: input.word, meaning: input.meaning, roman, context,
            storyTitle: input.storyTitle, storyRoute: input.storyRoute
        };
        for (const [key, limit] of [['sourceAttribution', 1500], ['sourceLicense', 150]]) {
            if (input[key] !== undefined && input[key] !== '') {
                if (text(input[key], limit, true) === null) return null;
                record[key] = input[key];
            }
        }
        if (input.sourceUrl !== undefined && input.sourceUrl !== '') {
            if (text(input.sourceUrl, 2048, true) === null) return null;
            try {
                const source = new URL(input.sourceUrl);
                if (!['http:', 'https:'].includes(source.protocol) || source.username || source.password) return null;
                record.sourceUrl = source.href;
            } catch (_) { return null; }
        }
        if (input.sourceLicenseUrl !== undefined && input.sourceLicenseUrl !== '') {
            if (text(input.sourceLicenseUrl, 2048, true) === null) return null;
            try {
                const license = new URL(input.sourceLicenseUrl);
                if (license.protocol !== 'https:' || license.username || license.password) return null;
                record.sourceLicenseUrl = license.href;
            } catch (_) { return null; }
        }
        const timestamp = savedAt || input.savedAt || (stored ? null : new Date().toISOString());
        if (typeof timestamp !== 'string' || !Number.isFinite(Date.parse(timestamp))) return null;
        try { record.savedAt = new Date(timestamp).toISOString(); } catch (_) { return null; }
        return record;
    }

    function readStored() {
        let raw;
        try { raw = localStorage.getItem(STORAGE_KEY); }
        catch (_) {
            persistence = { available: false, reason: 'blocked' };
            return { records: new Map(cached), readable: false };
        }
        try {
            const parsed = raw === null ? { version: 1, records: [] } : JSON.parse(raw);
            if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.records) || parsed.records.length > 10000) throw new Error('Invalid collection');
            const records = new Map();
            for (const input of parsed.records) {
                const record = normalizeRecord(input, { stored: true });
                if (!record || records.has(record.id)) throw new Error('Invalid saved word');
                records.set(record.id, record);
            }
            cached = records;
            // An earlier failed write remains temporary until a later mutation succeeds.
            persistence = pending.size ? { available: false, reason: 'blocked' } : { available: true, reason: null };
            return { records: new Map(records), readable: true };
        } catch (_) {
            persistence = { available: false, reason: 'corrupt' };
            return { records: new Map(cached), readable: false };
        }
    }

    function combined(records) {
        const merged = new Map(records);
        pending.forEach((record, id) => {
            if (record === null) merged.delete(id);
            else merged.set(id, record);
        });
        return merged;
    }

    function sorted(records) {
        return Array.from(records.values(), record => ({ ...record }))
            .sort((a, b) => b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id));
    }

    function list() {
        return sorted(combined(readStored().records));
    }

    function getPersistenceStatus() {
        readStored();
        return { ...persistence };
    }

    function notify() {
        const records = list();
        const snapshot = { records, persistence: { ...persistence } };
        subscribers.forEach(callback => {
            try { callback(snapshot); } catch (_) { /* One view must not block the other subscribers. */ }
        });
    }

    function writeChange(id, record, existingRecord) {
        // Read immediately before every mutation, so a stale page does not erase
        // records another tab has added since this page was opened.
        const latest = readStored();
        if (persistence.reason === 'corrupt') {
            return { ok: false, persisted: false, record: existingRecord || null, reason: 'corrupt' };
        }
        const merged = combined(latest.records);
        if (record) merged.set(id, record);
        else merged.delete(id);
        if (merged.size > 10000) return { ok: false, persisted: false, record: existingRecord || null, reason: 'limit' };
        pending.set(id, record);
        let persisted = false;
        if (latest.readable) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, records: sorted(merged) }));
                cached = merged;
                pending.clear();
                persistence = { available: true, reason: null };
                persisted = true;
            } catch (_) { persistence = { available: false, reason: 'blocked' }; }
        }
        notify();
        return { ok: true, persisted, record: record ? { ...record } : (existingRecord ? { ...existingRecord } : null), reason: persisted ? null : 'blocked' };
    }

    function save(input) {
        const id = idFor(input?.storyRoute, input?.word);
        if (!id) return { ok: false, persisted: false, record: null, reason: 'invalid-record' };
        const existing = combined(readStored().records).get(id);
        const record = normalizeRecord(input, { savedAt: existing?.savedAt });
        if (!record) return { ok: false, persisted: false, record: null, reason: 'invalid-record' };
        return writeChange(id, record, existing);
    }

    function remove(id) {
        if (typeof id !== 'string') return { ok: false, persisted: false, record: null, reason: 'invalid-record' };
        const existing = combined(readStored().records).get(id);
        if (persistence.reason === 'corrupt') return { ok: false, persisted: false, record: existing || null, reason: 'corrupt' };
        if (!existing) return { ok: true, persisted: persistence.available, record: null, reason: persistence.reason };
        return writeChange(id, null, existing);
    }

    function subscribe(callback) {
        if (typeof callback !== 'function') return () => {};
        subscribers.add(callback);
        return () => subscribers.delete(callback);
    }

    function exportJSON() {
        return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), records: list() }, null, 2);
    }

    window.addEventListener('storage', event => {
        if (event.key === STORAGE_KEY || event.key === null) notify();
    });

    window.ReadingVocabulary = Object.freeze({
        idFor, list, save, remove, has: id => list().some(record => record.id === id),
        getPersistenceStatus, subscribe, exportJSON
    });
})();
