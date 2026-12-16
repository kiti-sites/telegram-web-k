import {installNodeEnv} from './api/nodeEnv';
import {ResizeObserverMock} from './mocks/resizeObserver';

installNodeEnv();

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

// JSDOM logs "Not implemented" for these; stubbed in tests only to avoid noisy warnings.
if(typeof HTMLCanvasElement !== 'undefined') {
  const proto = HTMLCanvasElement.prototype as HTMLCanvasElement & {__twebPatchedGetContext?: boolean};
  if(!proto.__twebPatchedGetContext) {
    proto.getContext = (() => null) as typeof proto.getContext;
    proto.__twebPatchedGetContext = true;
  }
}

if(typeof HTMLMediaElement !== 'undefined') {
  const proto = HTMLMediaElement.prototype as HTMLMediaElement & {__twebPatchedMedia?: boolean};
  if(!proto.__twebPatchedMedia) {
    proto.play = () => Promise.resolve();
    proto.pause = () => {};
    proto.load = () => {};
    proto.__twebPatchedMedia = true;
  }
}

// Surface negative timeouts with a stack (Node would only warn), then clamp to 0.
const originalSetTimeout = globalThis.setTimeout.bind(globalThis);
globalThis.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
  if(typeof timeout === 'number' && timeout < 0) {
    console.error('[test] negative setTimeout delay:', timeout, new Error('negative timeout').stack);
    timeout = 0;
  }
  return (originalSetTimeout as any)(handler, timeout, ...args);
}) as typeof setTimeout;
