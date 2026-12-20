// Custom request form (design service and other custom work). Sent as
// multipart so photos and files come along.
import { toast } from './cart.ts';

const ideaForm = document.querySelector<HTMLFormElement>('[data-idea-form]');
const ideaStatus = document.querySelector<HTMLElement>('[data-idea-status]')!;

function showStatus(msg: string, error = false) {
  ideaStatus.className = error ? 'alert error' : 'alert';
  ideaStatus.textContent = msg;
  ideaStatus.hidden = !msg;
}

ideaForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!ideaForm.reportValidity()) return;
  const btn = ideaForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const data = new FormData(ideaForm);
  const files = data.getAll('files').filter((f) => f instanceof File && f.size > 0);
  if (files.length > 5) {
    showStatus('Please attach up to 5 files.', true);
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Sending...';
  try {
    const res = await fetch('/api/request', { method: 'POST', body: data });
    const out: { error?: string } = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'Your request could not be sent. Please email us instead.');
    ideaForm.reset();
    showStatus('Thanks! We got your request and will reply by email within one business day.');
    toast('Request sent');
  } catch (err) {
    showStatus(err instanceof Error ? err.message : String(err), true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send my request';
  }
});
