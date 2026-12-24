import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon, type IconName } from '../../shared/ui.tsx';
import { uploadImage } from './images.ts';

export interface Notify {
  (message: string, kind?: 'done' | 'problem'): void;
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : 'حدث خطأ غير متوقع، أعد المحاولة');

/** The same list with one entry moved to another place. */
export function moved<T>(entries: T[], from: number, to: number): T[] {
  const result = [...entries];
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}

export function PageHead({ title, note, children }: { title: ComponentChildren; note?: string; children?: ComponentChildren }) {
  return (
    <div class="page-head">
      <div><h1>{title}</h1>{note && <p>{note}</p>}</div>
      {children && <div class="actions">{children}</div>}
    </div>
  );
}

export function Button({ icon, look = 'light', children, ...rest }: { icon?: IconName; look?: 'light' | 'blue' | 'green' | 'yellow'; children: ComponentChildren; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit' }) {
  return <button type="button" class={`button button-${look}`} {...rest}>{icon && <Icon name={icon} />}<span>{children}</span></button>;
}

export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return <button type="button" class="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}><span /></button>;
}

export function Field({ label, value, onInput, dir, placeholder, disabled, numeric, rows, hint }: {
  label: string; value: string; onInput: (value: string) => void; dir?: 'ltr' | 'rtl'; placeholder?: string; disabled?: boolean; numeric?: boolean; rows?: number; hint?: string;
}) {
  const shared = { value, dir, placeholder, disabled, onInput: (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => onInput(event.currentTarget.value) };
  return (
    <label class="field">
      <span>{label}</span>
      {rows ? <textarea rows={rows} {...shared} /> : <input type="text" inputMode={numeric ? 'decimal' : undefined} {...shared} />}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current!.showModal(), []);
  return (
    <dialog ref={dialog} class="dialog" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div class="dialog-head"><h2>{title}</h2><button type="button" class="icon-button" aria-label="إغلاق" onClick={onClose}><Icon name="close" /></button></div>
      {children}
    </dialog>
  );
}

/** Asks before something that cannot be undone. */
export function Confirm({ title, text, action, onConfirm, onClose }: { title: string; text: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <div class="actions"><button type="button" class="button button-red" onClick={() => { onClose(); onConfirm(); }}>{action}</button><Button onClick={onClose}>رجوع</Button></div>
    </Dialog>
  );
}

export function ImagePicker({ label, onImage, notify, multiple, maxSide }: { label: string; onImage: (path: string) => void; notify: Notify; multiple?: boolean; maxSide?: number }) {
  const [busy, setBusy] = useState(false);
  const pick = async (input: HTMLInputElement) => {
    setBusy(true);
    try {
      for (const file of input.files ?? []) onImage(await uploadImage(file, maxSide));
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
    input.value = '';
    setBusy(false);
  };
  return (
    <label class={`image-picker ${busy ? 'busy' : ''}`}>
      <input type="file" accept="image/*" multiple={multiple} disabled={busy} onChange={(event) => pick(event.currentTarget)} />
      <Icon name="image" size={24} /><span>{busy ? 'جارٍ الرفع' : label}</span>
    </label>
  );
}

/** A small text editor. The server cleans whatever it produces. */
export function RichText({ label, html, onChange, dir }: { label: string; html: string; onChange: (html: string) => void; dir?: 'rtl' | 'ltr' | 'auto' }) {
  const box = useRef<HTMLDivElement>(null);
  // Set once: writing the HTML again while someone types would move the cursor.
  useEffect(() => { box.current!.innerHTML = html; }, []);
  const format = (command: string, value?: string) => {
    box.current!.focus();
    document.execCommand(command, false, value);
    onChange(box.current!.innerHTML);
  };
  const tool = (name: string, command: string, value?: string) => (
    <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format(command, value)}>{name}</button>
  );
  return (
    <div class="field">
      <span>{label}</span>
      <div class="rich">
        <div class="rich-tools">
          {tool('عنوان', 'formatBlock', 'h3')}{tool('نص عادي', 'formatBlock', 'p')}{tool('عريض', 'bold')}{tool('قائمة نقطية', 'insertUnorderedList')}{tool('إزالة التنسيق', 'removeFormat')}
        </div>
        <div ref={box} class="prose rich-text" contentEditable role="textbox" aria-multiline="true" aria-label={label} dir={dir} onInput={(event) => onChange(event.currentTarget.innerHTML)}
          onPaste={(event) => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData?.getData('text/plain') ?? ''); }} />
      </div>
    </div>
  );
}
