// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveAnnouncerProvider, useLiveAnnouncer } from '../components/LiveAnnouncer';
import { LibraryBackup } from '../components/LibraryBackup';
import { SelectionContext, type Selection } from '../components/ToolActions';
import { MAX_BACKUP_BYTES } from '../data/libraryBackup';

vi.mock('../data/download', () => ({
  triggerDownload: vi.fn(),
}));

function makeSelection(overrides: Partial<Selection['library']> = {}): Selection {
  return {
    lang: 'en',
    picked: [],
    setPicked: vi.fn(),
    library: {
      names: ['org/tool-a'],
      searches: ['algebra'],
      notes: { 'org/tool-a': 'Great solver' },
      storageError: false,
      toggleSaved: vi.fn(),
      setNote: vi.fn(),
      saveSearch: vi.fn(),
      removeSearch: vi.fn(),
      applyMergedLibrary: vi.fn(),
      ...overrides,
    } as Selection['library'],
  };
}

describe('LiveAnnouncerProvider and LibraryBackup live regions (open-math-index)', () => {
  let rootContainer: HTMLDivElement;
  let root: Root | null = null;
  let rafQueue: Array<FrameRequestCallback> = [];
  let originalRaf: typeof window.requestAnimationFrame;
  let originalCancelRaf: typeof window.cancelAnimationFrame;

  const flushRaf = () => {
    const callbacks = rafQueue.splice(0, rafQueue.length);
    for (const cb of callbacks) cb(16);
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    rafQueue = [];
    originalRaf = window.requestAnimationFrame;
    originalCancelRaf = window.cancelAnimationFrame;
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    };
    window.cancelAnimationFrame = () => {};

    rootContainer = document.createElement('div');
    rootContainer.id = 'root';
    document.body.appendChild(rootContainer);
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root!.unmount();
      });
      root = null;
    }
    rootContainer.remove();
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCancelRaf;
    vi.restoreAllMocks();
  });

  it('portals LiveAnnouncerProvider regions directly to document.body outside #root', () => {
    let triggerAnnounce: ReturnType<typeof useLiveAnnouncer>['announce'] = () => {};
    function Harness() {
      const { announce } = useLiveAnnouncer();
      triggerAnnounce = announce;
      return <div>app</div>;
    }

    root = createRoot(rootContainer);
    act(() => {
      root!.render(
        <LiveAnnouncerProvider>
          <Harness />
        </LiveAnnouncerProvider>
      );
    });

    const status = document.body.querySelector(':scope > [role="status"]');
    const alert = document.body.querySelector(':scope > [role="alert"]');
    expect(status).not.toBeNull();
    expect(alert).not.toBeNull();
    expect(rootContainer.contains(status)).toBe(false);
    expect(rootContainer.contains(alert)).toBe(false);
    expect(status?.getAttribute('aria-live')).toBe('polite');
    expect(status?.getAttribute('aria-atomic')).toBe('true');
    expect(alert?.getAttribute('aria-live')).toBe('assertive');
    expect(alert?.getAttribute('aria-atomic')).toBe('true');

    rootContainer.setAttribute('aria-hidden', 'true');
    (rootContainer as HTMLElement & { inert?: boolean }).inert = true;

    act(() => {
      triggerAnnounce('Copied command', 'polite');
    });
    act(() => {
      flushRaf();
    });
    expect(status?.textContent).toBe('Copied command');
  });

  it('pre-mounts status and alert regions in LibraryBackup, routes feedback, and re-announces consecutive large uploads', async () => {
    const selection = makeSelection();

    root = createRoot(rootContainer);
    act(() => {
      root!.render(
        <SelectionContext.Provider value={selection}>
          <LibraryBackup />
        </SelectionContext.Provider>
      );
    });

    const statusRegion = rootContainer.querySelector('[role="status"]');
    const alertRegion = rootContainer.querySelector('[role="alert"]');
    expect(statusRegion).not.toBeNull();
    expect(alertRegion).not.toBeNull();
    expect(statusRegion?.textContent).toBe('');
    expect(alertRegion?.textContent).toBe('');

    // Export -> polite status region
    const exportBtn = Array.from(rootContainer.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Back up library')
    );
    expect(exportBtn).toBeDefined();
    act(() => {
      exportBtn!.click();
    });
    act(() => {
      flushRaf();
    });
    expect(statusRegion?.textContent).toContain('Backup created');
    expect(alertRegion?.textContent).toBe('');

    // Oversized file upload -> assertive alert region
    const input = rootContainer.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();

    const makeOversizedFile = () => {
      const f = new File(['x'], 'huge.json', { type: 'application/json' });
      Object.defineProperty(f, 'size', { value: MAX_BACKUP_BYTES + 1 });
      return f;
    };

    const dispatchFile = async (file: File) => {
      Object.defineProperty(input, 'files', {
        configurable: true,
        value: [file],
      });
      await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }));
        await Promise.resolve();
      });
    };

    await dispatchFile(makeOversizedFile());
    act(() => {
      flushRaf();
    });
    expect(alertRegion?.textContent).toContain('exceeds the 10 MB');
    expect(statusRegion?.textContent).toBe('');

    // Consecutive oversized upload clears first, then re-applies on RAF
    await dispatchFile(makeOversizedFile());
    expect(alertRegion?.textContent).toBe('');
    act(() => {
      flushRaf();
    });
    expect(alertRegion?.textContent).toContain('exceeds the 10 MB');

    // Invalid JSON file -> assertive alert region
    const invalidFile = new File(['not-json'], 'bad.json', { type: 'application/json' });
    invalidFile.text = async () => 'not-json';
    await dispatchFile(invalidFile);
    act(() => {
      flushRaf();
    });
    expect(alertRegion?.textContent).toContain('Use a JSON file created with Back up library');
    expect(statusRegion?.textContent).toBe('');

    // Valid backup upload + merge -> polite status region
    const validPayload = JSON.stringify({
      format: 'open-math-index.library',
      version: 1,
      names: ['org/tool-b'],
      searches: [],
      notes: { 'org/tool-b': 'New note' },
    });
    const validFile = new File([validPayload], 'backup.json', { type: 'application/json' });
    validFile.text = async () => validPayload;
    await dispatchFile(validFile);
    const mergeBtn = Array.from(document.body.querySelectorAll('dialog button')).find((b) =>
      b.textContent?.includes('Merge backup')
    ) as HTMLButtonElement | undefined;
    expect(mergeBtn).toBeDefined();
    act(() => {
      mergeBtn!.click();
    });
    act(() => {
      flushRaf();
    });
    expect(statusRegion?.textContent).toContain('Backup merged');
    expect(alertRegion?.textContent).toBe('');
  });
});
