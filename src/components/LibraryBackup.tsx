import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { libraryBackup, MAX_BACKUP_BYTES, mergeLibrary, readBackup } from '../data/libraryBackup';
import { triggerDownload } from '../data/download';
import type { Library } from '../data/library';
import { modalPortal, useModalDialog } from '../hooks/useModalDialog';
import { useSelection } from './ToolActions';

type BackupStatus = 'ready' | 'invalid' | 'large' | 'merged' | 'exported';

export function LibraryBackup() {
  const { library, lang } = useSelection();
  const zh = lang === 'zh';
  const fileInput = useRef<HTMLInputElement>(null);
  const statusRafRef = useRef<number | null>(null);
  const [incoming, setIncoming] = useState<Library | null>(null);
  const [reading, setReading] = useState(false);
  const [status, setStatus] = useState<BackupStatus>('ready');
  const close = useCallback(() => setIncoming(null), []);
  const dialog = useModalDialog(!!incoming, close);
  const preview = incoming && mergeLibrary(library, incoming);
  const changed = preview && (preview.toolsAdded || preview.notesAdded || preview.searchesAdded);
  const messages = {
    ready: '',
    invalid: zh ? '无法读取备份。请使用“备份收藏”生成的 JSON 文件。原有内容未改变。'
      : 'Use a JSON file created with Back up library. Your library is unchanged.',
    large: zh ? '文件超过 10 MB，未导入。' : 'This file exceeds the 10 MB import limit.',
    merged: zh ? '已合并备份，原有笔记均已保留。' : 'Backup merged. Your existing notes were kept.',
    exported: zh ? '已生成本地备份，请妥善保管私人笔记。' : 'Backup created. Keep your private notes safe.',
  };

  useEffect(() => {
    return () => {
      if (statusRafRef.current !== null) {
        cancelAnimationFrame(statusRafRef.current);
      }
    };
  }, []);

  const announceStatus = useCallback((next: BackupStatus) => {
    if (statusRafRef.current !== null) {
      cancelAnimationFrame(statusRafRef.current);
      statusRafRef.current = null;
    }
    // Clear first so consecutive identical errors/statuses still trigger screen reader output.
    setStatus('ready');
    if (next === 'ready') return;
    statusRafRef.current = requestAnimationFrame(() => {
      statusRafRef.current = null;
      setStatus(next);
    });
  }, []);

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) { announceStatus('large'); return; }
    announceStatus('ready');
    setReading(true);
    try { setIncoming(readBackup(await file.text())); }
    catch { announceStatus('invalid'); }
    finally { setReading(false); }
  }

  const statusMessage = status === 'exported' || status === 'merged' ? messages[status] : '';
  const alertMessage = status === 'invalid' || status === 'large' ? messages[status] : '';

  return <section className="backup-tools" aria-label={zh ? '收藏备份' : 'Library backup'}>
    <div className="tool-actions">
      <button type="button" className="action" disabled={!library.names.length && !library.searches.length}
        onClick={() => {
          triggerDownload(libraryBackup(library), 'openmathindex-private-' + new Date().toISOString().slice(0, 10) + '.json', 'application/json');
          announceStatus('exported');
        }}>
        <Download size={15} aria-hidden />{zh ? '备份收藏（含笔记）' : 'Back up library with notes'}
      </button>
      <button type="button" className="action" disabled={reading} onClick={() => fileInput.current?.click()}>
        <Upload size={15} aria-hidden />{zh ? '导入备份' : 'Import backup'}
      </button>
      <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={upload} />
    </div>
    <p className={statusMessage ? 'meta-line' : 'sr-only'} role="status" aria-live="polite" aria-atomic="true">
      {statusMessage}
    </p>
    <p className={alertMessage ? 'meta-line' : 'sr-only'} role="alert" aria-live="assertive" aria-atomic="true">
      {alertMessage}
    </p>
    {preview && modalPortal(
      <dialog {...dialog} className="syntax-dialog backup-preview" aria-labelledby="backup-title">
        <div className="section-line">
          <h2 id="backup-title">{zh ? '合并到我的收藏' : 'Merge into saved library'}</h2>
          <button type="button" className="action" data-dialog-close onClick={close} aria-label={zh ? '关闭' : 'Close'}>
            <X size={16} aria-hidden />
          </button>
        </div>
        <p className="section-copy">{zh ? '只补充新内容，重复项会跳过。文件仅在本机读取。'
          : 'Add missing items and skip duplicates. Your file stays on this device.'}</p>
        <dl>
          <div><dt>{zh ? '新工具' : 'New tools'}</dt><dd>{preview.toolsAdded}</dd></div>
          <div><dt>{zh ? '新搜索' : 'New searches'}</dt><dd>{preview.searchesAdded}</dd></div>
          <div><dt>{zh ? '新笔记' : 'New notes'}</dt><dd>{preview.notesAdded}</dd></div>
        </dl>
        {!!preview.conflicts.length && <details>
          <summary>{zh ? '保留本机笔记，跳过冲突' : 'Keep local notes and skip conflicts'} · {preview.conflicts.length}</summary>
          <ul>{preview.conflicts.map(name => <li key={name}>{name}</li>)}</ul>
        </details>}
        {!changed && <p className="section-copy">{zh ? '没有需要添加的内容。' : 'There is nothing new to add.'}</p>}
        <div className="tool-actions">
          <button type="button" className="action" onClick={close}>{zh ? '取消' : 'Cancel'}</button>
          <button type="button" className="action primary" disabled={!changed} onClick={() => {
            library.applyMergedLibrary(preview.merged);
            close();
            announceStatus('merged');
          }}>{zh ? '确认合并' : 'Merge backup'}</button>
        </div>
      </dialog>
    )}
  </section>;
}
