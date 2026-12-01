/**
 * Browser translation (e.g. Chrome "Translate this page") and some extensions
 * replace or wrap text nodes that React manages. When React later tries to
 * remove or move those nodes it throws
 *   "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node."
 * and the whole page crashes. This is the widely used workaround from
 * facebook/react#11538: ignore the mismatched operation instead of crashing.
 */
export function installDomGuard() {
  if (typeof Node !== 'function' || !Node.prototype) return;
  const proto = Node.prototype as Node & { __csbGuard?: boolean };
  if (proto.__csbGuard) return;
  proto.__csbGuard = true;

  const originalRemoveChild = proto.removeChild;
  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      if (import.meta.env.DEV) console.warn('[dom-guard] skipped removeChild of a node moved by another script', child);
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = proto.insertBefore;
  proto.insertBefore = function <T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      if (import.meta.env.DEV) console.warn('[dom-guard] insertBefore reference node was moved by another script', referenceNode);
      return originalInsertBefore.call(this, newNode, null) as T;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}
