// Subpath typings for the vendored (untyped-subpath) TapeKit kernel. The kernel is used through narrow local
// interfaces (see KernelLike in verifier.ts), so `any` is confined to this boundary.
declare module '@tapekit/kernel/kernel' {
  export function createChainKernel(options?: Record<string, unknown>): unknown;
}
declare module '@tapekit/kernel/config' {
  export const XLAYER_MAINNET: Readonly<Record<string, unknown>>;
}
