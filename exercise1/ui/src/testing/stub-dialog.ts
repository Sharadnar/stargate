/** jsdom has <dialog> but can't open or close it, so tests supply the two methods. */
export function stubDialog(): void {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
}
