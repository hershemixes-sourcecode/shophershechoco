/**
 * Synchronizes native `:user-invalid` validation states with `aria-invalid`
 * and `aria-describedby` (referencing `data-error` IDs only while invalid),
 * plus a fallback for browsers without `:user-invalid`.
 */
export function attachFormValidationSync(formEl, announcePolite) {
  if (!formEl) return () => {};

  const flagged = new WeakSet();
  const dirtyMap = new WeakMap();
  const supportsUserInvalid =
    typeof CSS !== 'undefined' && CSS.supports('selector(:user-invalid)');

  const linkError = (el, shown) => {
    const errorId = el.dataset?.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const syncControl = (el, shouldAnnounce = false) => {
    if (!el || !el.matches?.('input, select, textarea')) return;

    let isInvalid = false;
    if (supportsUserInvalid) {
      isInvalid = el.matches(':user-invalid');
    } else {
      const st = dirtyMap.get(el);
      isInvalid = Boolean(st?.hasInteracted && st?.hasBlurred && !el.validity.valid);
      el.classList.toggle('user-invalid-fallback', isInvalid);
    }

    if (isInvalid) {
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
      if (shouldAnnounce && announcePolite && el.dataset?.error) {
        const errNode = document.getElementById(el.dataset.error);
        if (errNode) {
          announcePolite(errNode.textContent.replace(/\s+/g, ' ').trim());
        }
      }
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
    }
  };

  formEl.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false');
  });

  const onBlur = (e) => {
    const st = dirtyMap.get(e.target) || { hasInteracted: false, hasBlurred: false };
    st.hasBlurred = true;
    dirtyMap.set(e.target, st);
    syncControl(e.target, true);
  };

  const onInput = (e) => {
    const st = dirtyMap.get(e.target) || { hasInteracted: false, hasBlurred: false };
    st.hasInteracted = true;
    dirtyMap.set(e.target, st);
    if (e.target.hasAttribute('aria-invalid')) syncControl(e.target, false);
  };

  const onChange = (e) => {
    const st = dirtyMap.get(e.target) || { hasInteracted: true, hasBlurred: true };
    st.hasInteracted = true;
    dirtyMap.set(e.target, st);
    syncControl(e.target, true);
  };

  const onInvalid = (e) => {
    dirtyMap.set(e.target, { hasInteracted: true, hasBlurred: true });
    if (!supportsUserInvalid) e.target.classList.add('user-invalid-fallback');
    syncControl(e.target, false);
  };

  formEl.addEventListener('blur', onBlur, true);
  formEl.addEventListener('input', onInput);
  formEl.addEventListener('change', onChange, true);
  formEl.addEventListener('invalid', onInvalid, true);

  return () => {
    formEl.removeEventListener('blur', onBlur, true);
    formEl.removeEventListener('input', onInput);
    formEl.removeEventListener('change', onChange, true);
    formEl.removeEventListener('invalid', onInvalid, true);
  };
}
