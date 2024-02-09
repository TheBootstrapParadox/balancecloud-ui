import type { Module } from 'vuex';
import { Platform, Screen } from 'quasar';

import type { ToolbarState, ToolbarButton } from 'src/store/interfaces';

/**
 * ensures each button passes validation.
 * button.name - name of button
 * button.icon - FontAwesome icon name to be used
 * button.dataButtonType - used to populate data-button-type attribute
 * button.clickHandler - action to take when button is clicked/tapped

 * @param button
 * @return Boolean
 */
const validateActionButton = (button: ToolbarButton) => ('name' in button) && ('icon' in button) && ('clickHandler' in button);

/**
 * the Toolbar Store
 */
const store: Module<ToolbarState, unknown> = {
  state: (): ToolbarState => ({
    title: 'BalanceCloud',
    actions: [],
    isBackButtonVisible: false,
    isFabVisible: false
  }),

  mutations: {
    SET_BACK_BUTTON_VISIBILITY(state, isVisible) {
      state.isBackButtonVisible = isVisible;
    },

    SET_FAB_VISIBILITY(state, isVisible) {
      state.isFabVisible = isVisible;
    },

    SET_TITLE(state, title) {
      state.title = title;
    },

    SET_ACTIONS(state, buttons) {
      state.actions = buttons;
    },

    APPEND_ACTION(state, button) {
      state.actions.push(button);
    },

    PREPEND_ACTION(state, button) {
      state.actions.unshift(button);
    }
  },

  actions: {
    /**
     * sets visibility of toolbar's back button
     * @param isVisible
     * @return Promise
     */
    setToolbarBackButtonVisibility({ commit }, isVisible): Promise<void> {
      return new Promise((resolve) => {
        commit('SET_BACK_BUTTON_VISIBILITY', isVisible);
        resolve();
      });
    },

    /**
     * sets toolbar's title
     * @param title
     * @return Promise
     */
    setToolbarTitle({ commit }, title): Promise<void> {
      return new Promise((resolve) => {
        commit('SET_TITLE', title);
        resolve();
      });
    },

    /**
     * adds an action button to the far end`
     * @param button
     * @param end?
     * @return Promise
     */
    addToolbarActionButton({ commit, state }, { button, end }): Promise<void> {
      return new Promise((resolve, reject) => {
        if (!validateActionButton(button)) {
          const buttonName = button?.name ?? 'undefined';
          reject(
            new Error(`Action Button [${buttonName}] is invalid. All Actions must contain 'name', 'icon', 'clickHandler'`)
          );
        }
        const isTablet = Platform.is.ipad || Screen.gt.sm;
        if (!isTablet && state.actions.length >= 2) {
          console.warn('Too many action buttons in the toolbar can cause display issues in the UI!');
        }
        commit(end ? 'APPEND_ACTION' : 'PREPEND_ACTION', button);
        resolve();
      });
    },

    /**
     * removes an action button by name
     * @param name
     * @return Promise
     */
    removeToolbarActionButton({ state, commit }, name): Promise<void> {
      return new Promise((resolve, reject) => {
        try {
          const actions = state.actions.filter((button) => button.name !== name);
          commit('SET_ACTIONS', actions);
          resolve();
        } catch (e) {
          reject(e);
        }
      });
    },

    /**
     * sets all action buttons at once
     * @param buttonsArray
     * @return Promise
     */
    setToolbarActionButtons({ commit, dispatch }, buttonsArray) {
      return new Promise((resolve, reject) => {
        commit('SET_ACTIONS', []);
        const buttonsFunctions = buttonsArray.map((button: ToolbarButton) => dispatch('addToolbarActionButton', { button, end: true }));
        Promise.all(buttonsFunctions).then(resolve).catch(reject);
      });
    }
  },

  getters: {
    title: (state) => state.title,
    actions: (state) => state.actions,
    isBackButtonVisible: (state) => state.isBackButtonVisible,
    isFabVisible: (state) => state.isFabVisible
  }
};

export default store;
