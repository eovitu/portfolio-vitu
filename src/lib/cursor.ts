/**
 * Põe o cursor próprio por cima de tudo. Janela modal e tela cheia ficam numa
 * camada do navegador que o z-index não alcança; um popover aberto depois delas
 * fica por cima.
 */
export function raiseCursor() {
  const el = document.querySelector<HTMLElement>('.has-cursor .cursor');
  if (!el?.showPopover) return;
  el.setAttribute('popover', 'manual');
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
}
