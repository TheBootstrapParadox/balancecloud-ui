import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, nextTick } from 'vue';
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest';
import useOnlineStatus from 'src/composables/useOnlineStatus';

installQuasarPlugin();

// Helper component to test the composable
const TestComponent = defineComponent({
  setup() {
    const { isOnline } = useOnlineStatus();
    return { isOnline };
  },
  template: '<div>{{ isOnline }}</div>'
});

describe('useOnlineStatus', () => {
  let addEventListenerSpy: ReturnType<typeof vi.spyOn>;
  let removeEventListenerSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports online when navigator.onLine is true', () => {
    Object.defineProperty(navigator, 'onLine', {
      value: true,
      writable: true,
      configurable: true
    });

    const wrapper = mount(TestComponent);
    expect(wrapper.vm.isOnline).toBe(true);
    wrapper.unmount();
  });

  it('registers online and offline event listeners on mount', () => {
    const wrapper = mount(TestComponent);

    const onlineCalls = addEventListenerSpy.mock.calls.filter(
      ([event]) => event === 'online'
    );
    const offlineCalls = addEventListenerSpy.mock.calls.filter(
      ([event]) => event === 'offline'
    );

    expect(onlineCalls.length).toBeGreaterThan(0);
    expect(offlineCalls.length).toBeGreaterThan(0);

    wrapper.unmount();
  });

  it('removes event listeners on unmount', () => {
    const wrapper = mount(TestComponent);
    wrapper.unmount();

    const onlineCalls = removeEventListenerSpy.mock.calls.filter(
      ([event]) => event === 'online'
    );
    const offlineCalls = removeEventListenerSpy.mock.calls.filter(
      ([event]) => event === 'offline'
    );

    expect(onlineCalls.length).toBeGreaterThan(0);
    expect(offlineCalls.length).toBeGreaterThan(0);
  });

  it('updates isOnline to false when offline event fires', async () => {
    Object.defineProperty(navigator, 'onLine', {
      value: true,
      writable: true,
      configurable: true
    });

    const wrapper = mount(TestComponent);
    expect(wrapper.vm.isOnline).toBe(true);

    window.dispatchEvent(new Event('offline'));
    await nextTick();

    expect(wrapper.vm.isOnline).toBe(false);

    wrapper.unmount();
  });

  it('updates isOnline to true when online event fires after going offline', async () => {
    const wrapper = mount(TestComponent);

    window.dispatchEvent(new Event('offline'));
    await nextTick();
    expect(wrapper.vm.isOnline).toBe(false);

    window.dispatchEvent(new Event('online'));
    await nextTick();
    expect(wrapper.vm.isOnline).toBe(true);

    wrapper.unmount();
  });
});
