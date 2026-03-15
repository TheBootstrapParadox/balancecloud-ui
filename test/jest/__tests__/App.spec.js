import Vuex from 'vuex';
import { mount, createLocalVue, shallowMount } from '@vue/test-utils';
import App from 'src/App';
import store from 'src/store';

import * as All from 'quasar';
// import langEn from 'quasar/lang/en-us' // change to any language you wish! => this breaks wallaby :(
const { Quasar } = All;

const components = Object.keys(All).reduce((object, key) => {
  const val = All[key];
  if (val && val.component && val.component.name != null) {
    object[key] = val;
  }
  return object;
}, {});

describe('Mount Quasar', () => {
  const localVue = createLocalVue();
  localVue.use(Vuex);
  localVue.use(Quasar, { components }); // , lang: langEn

  const wrapper = mount(App, {
    localVue,
    store
  });
  const { vm } = wrapper;

  it('has a created hook', () => {
    expect(typeof vm.loadAdSense).toBe('function');
  });

  // it('accesses the shallowMount', () => {
  //   expect(vm.$el.textContent).toContain('rocket muffin');
  //   expect(wrapper.text()).toContain('rocket muffin'); // easier
  //   expect(wrapper.find('p').text()).toContain('rocket muffin');
  // });

  // it('sets the correct default data', () => {
  //   expect(typeof vm.counter).toBe('number');
  //   const defaultData2 = QBUTTON.data();
  //   expect(defaultData2.counter).toBe(0);
  // });

  // it('correctly updates data when button is pressed', async () => {
  //   const button = wrapper.find('button');
  //   await button.trigger('click');
  //   expect(vm.counter).toBe(1);
  // });
});
