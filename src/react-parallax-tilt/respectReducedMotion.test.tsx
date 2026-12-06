import { fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';

import Tilt, { type OnMove } from '@/index';

const stubPreference = (matches: boolean) => {
  const media = Object.assign(new EventTarget(), { matches });
  const matchMedia = vi.fn(() => media);
  vi.stubGlobal('matchMedia', matchMedia);
  return { media, matchMedia };
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('should stop and restore active effects when the preference changes on the same card', () => {
  vi.useFakeTimers();
  const { media } = stubPreference(false);
  const onMove = vi.fn<OnMove>();
  const onClick = vi.fn();
  const { container } = render(
    <Tilt respectReducedMotion glareEnable glarePosition="all" scale={1.5} transitionSpeed={2000} onMove={onMove}>
      <button onClick={onClick}>Details</button>
    </Tilt>,
  );
  const button = screen.getByRole('button', { name: 'Details' });
  // eslint-disable-next-line testing-library/no-node-access
  const wrapper = container.firstElementChild;
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
  const glare = container.querySelector('.glare');
  button.focus();
  fireEvent.mouseEnter(button);
  fireEvent.mouseMove(button, { clientX: 20, clientY: 40 });
  vi.runAllTimers();
  expect(wrapper?.getAttribute('style')).toMatch(/scale3d\(1\.5,\s*1\.5,\s*1\.5\)/);
  expect(glare).toHaveStyle({ opacity: '0.7' });

  fireEvent.mouseMove(button, { clientX: 30, clientY: 50 }); // Leave the next frame pending.
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(onMove.mock.lastCall?.[0]).toMatchObject({ event: { type: 'autoreset' }, tiltAngleX: 0, glareOpacity: 0 });
  vi.runAllTimers();
  expect(wrapper?.getAttribute('style')).not.toContain('scale3d');
  expect(glare).toHaveStyle({ opacity: '0' });
  fireEvent.mouseMove(button, { clientX: 30, clientY: 50 });
  expect(onMove.mock.lastCall?.[0]).toMatchObject({
    tiltAngleX: 0,
    tiltAngleY: 0,
    tiltAngleXPercentage: 0,
    tiltAngleYPercentage: 0,
    glareAngle: 0,
    glareOpacity: 0,
  });
  expect(button).toHaveFocus();
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();

  media.matches = false;
  media.dispatchEvent(new Event('change'));
  fireEvent.mouseMove(button, { clientX: 20, clientY: 40 });
  vi.runAllTimers();
  expect(wrapper?.getAttribute('style')).toMatch(/scale3d\(1\.5,\s*1\.5,\s*1\.5\)/);
  expect(glare).toHaveStyle({ opacity: '0.7' });
});

it('should preserve explicit transforms and flips when reduced motion is enabled at runtime', () => {
  vi.useFakeTimers();
  const { media, matchMedia } = stubPreference(true);
  const remove = vi.spyOn(media, 'removeEventListener');
  const style = { transform: 'translateX(5px)' };
  const { container, rerender, unmount } = render(<Tilt style={style} />);
  expect(matchMedia).not.toHaveBeenCalled();
  rerender(<Tilt respectReducedMotion flipHorizontally style={style} />);
  vi.runAllTimers();
  expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  // eslint-disable-next-line testing-library/no-node-access
  const wrapper = container.firstElementChild;
  expect(wrapper).toHaveStyle({ transform: 'translateX(5px) rotateY(180deg)' });
  rerender(<Tilt respectReducedMotion flipVertically style={style} />);
  vi.runAllTimers();
  expect(wrapper).toHaveStyle({ transform: 'translateX(5px) rotateX(180deg)' });
  rerender(<Tilt respectReducedMotion flipVertically flipHorizontally style={{ transform: 'none' }} />);
  expect(wrapper).toHaveStyle({ transform: 'rotateX(180deg) rotateY(180deg)' });
  rerender(<Tilt style={style} />);
  expect(remove).toHaveBeenCalledTimes(1);
  vi.runAllTimers();
  expect(wrapper?.getAttribute('style')).toContain('perspective(1000px)');
  rerender(<Tilt respectReducedMotion style={style} />);
  unmount();
  expect(remove).toHaveBeenCalledTimes(2);
});

it('should finish only tilt and glare transitions when reduced motion applies', () => {
  const { media } = stubPreference(false);
  const { container } = render(<Tilt respectReducedMotion glareEnable />);
  // eslint-disable-next-line testing-library/no-node-access
  const wrapper = container.firstElementChild;
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
  const glare = container.querySelector('.glare');
  if (!(wrapper instanceof HTMLElement) || !(glare instanceof HTMLElement)) {
    throw new Error('Expected tilt wrapper and glare elements');
  }
  const finishTransform = vi.fn();
  const finishColor = vi.fn();
  const finishKeyframes = vi.fn();
  const finishOpacity = vi.fn();
  wrapper.getAnimations = () =>
    [
      { transitionProperty: 'transform', finish: finishTransform },
      { transitionProperty: 'background-color', finish: finishColor },
      { finish: finishKeyframes },
    ] as unknown as Array<Animation>;
  glare.getAnimations = () => [{ transitionProperty: 'opacity', finish: finishOpacity }] as unknown as Array<Animation>;

  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(finishTransform).toHaveBeenCalledOnce();
  expect(finishColor).not.toHaveBeenCalled();
  expect(finishKeyframes).not.toHaveBeenCalled();
  expect(finishOpacity).toHaveBeenCalledOnce();
});

it('should keep normal tilt when the browser cannot report a preference', () => {
  vi.stubGlobal('matchMedia', undefined);
  const onMove = vi.fn<OnMove>();
  render(<Tilt respectReducedMotion tiltAngleXManual={12} onMove={onMove} />);
  expect(onMove.mock.lastCall?.[0].tiltAngleX).toBe(12);
});

it('should keep the latest input when the preference changes before the media event', () => {
  vi.useFakeTimers();
  const { media } = stubPreference(false);
  const onMove = vi.fn<OnMove>();
  const { container } = render(
    <Tilt respectReducedMotion glareEnable glarePosition="all" scale={1.5} transitionSpeed={2000} onMove={onMove}>
      <button>Details</button>
    </Tilt>,
  );
  const button = screen.getByRole('button');
  // eslint-disable-next-line testing-library/no-node-access
  const wrapper = container.firstElementChild;
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
  const glare = container.querySelector('.glare');
  const move = () => fireEvent.mouseMove(button, { clientX: 20, clientY: 40 });
  fireEvent.mouseEnter(button);
  move();
  vi.runAllTimers();
  move();
  media.matches = true;
  move();
  expect(wrapper?.getAttribute('style')).not.toContain('scale3d');
  expect(glare).toHaveStyle({ opacity: '0' });
  media.dispatchEvent(new Event('change'));
  vi.runAllTimers();
  expect(onMove.mock.lastCall?.[0]).toMatchObject({ event: { type: 'mousemove' }, tiltAngleX: 0, glareOpacity: 0 });
  expect(wrapper?.getAttribute('style')).not.toContain('scale3d');

  media.matches = false;
  move();
  media.dispatchEvent(new Event('change'));
  vi.runAllTimers();
  expect(onMove.mock.lastCall?.[0]).toMatchObject({ event: { type: 'mousemove' }, glareOpacity: 0.7 });
  expect(wrapper?.getAttribute('style')).toMatch(/scale3d\(1\.5,\s*1\.5,\s*1\.5\)/);
  expect(glare).toHaveStyle({ opacity: '0.7' });
  expect(wrapper).toHaveStyle({ 'transition-duration': '2s' });
  expect(glare).toHaveStyle({ 'transition-duration': '2s' });
});

it('should suppress a pending frame when it observes reduced motion before the change event', () => {
  vi.useFakeTimers();
  const { media } = stubPreference(false);
  const onMove = vi.fn<OnMove>();
  const { container } = render(<Tilt respectReducedMotion tiltAngleXManual={12} onMove={onMove} />);
  media.matches = true;
  vi.runAllTimers();
  // eslint-disable-next-line testing-library/no-container
  expect(container.firstElementChild?.getAttribute('style') ?? '').not.toContain('rotateX(12deg)');
  media.dispatchEvent(new Event('change'));
  expect(onMove.mock.lastCall?.[0].tiltAngleX).toBe(0);
});

it('should preserve wrapper transitions when a card has never been hovered', () => {
  const { media } = stubPreference(true);
  const style = { transition: 'opacity 0.8s linear' };
  const { container, rerender } = render(<Tilt respectReducedMotion style={style} />);
  // eslint-disable-next-line testing-library/no-node-access
  const wrapper = container.firstElementChild;
  expect(wrapper).toHaveStyle(style);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(wrapper).toHaveStyle(style);
  rerender(<Tilt style={style} />);
  expect(wrapper).toHaveStyle(style);
});

it('should release each subscription once when StrictMode remounts the card', () => {
  const { media } = stubPreference(false);
  const add = vi.spyOn(media, 'addEventListener');
  const remove = vi.spyOn(media, 'removeEventListener');
  const onMove = vi.fn<OnMove>();
  const { unmount } = render(
    <StrictMode>
      <Tilt respectReducedMotion onMove={onMove} />
    </StrictMode>,
  );
  onMove.mockClear();
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(onMove).toHaveBeenCalledOnce();
  unmount();
  expect(remove).toHaveBeenCalledTimes(add.mock.calls.length);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(onMove).toHaveBeenCalledOnce();
});
