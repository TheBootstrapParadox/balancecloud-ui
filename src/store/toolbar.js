import ons from 'vue-onsenui';

/**
 * ensures each button passes validation.
 * button.name - name of button
 * button.icon - FontAwesome icon name to be used
 * button.dataButtonType - used to populate data-button-type attribute
 * button.clickHandler - action to take when button is clicked/tapped

 * @param button
 * @return Boolean
 */
const validateActionButton = (button) => button.hasOwnProperty('name') && button.hasOwnProperty('icon') && button.hasOwnProperty('clickHandler');

/**
 * the Toolbar Store
 */
const store = {
  state: {
    title: "App",
    actions: [],
    backButtonIsVisible: false,
    fabIsVisible: false,
  },

  mutations: {
    SET_BACK_BUTTON_VISIBILITY (state, isVisible) {
      state.backButtonIsVisible = isVisible;
    },

    SET_FAB_VISIBILITY (state, isVisible) {
      state.FabIsVisible = isVisible;
    },

    SET_TITLE (state, title) {
      state.title = title;
    },

    SET_ACTIONS (state, buttons) {
      state.actions = buttons;
    },

    APPEND_ACTION (state, button) {
      state.actions.push(button)
    },

    PREPEND_ACTION (state, button) {
      state.actions.unshift(button)
    }
  },

  actions: {
    /**
     * sets visibility of toolbar's back button
     * @param isVisible
     * @return Promise
     */
    setToolbarBackButtonVisibility ({commit}, isVisible) {
      return new Promise((resolve, reject) => {
        commit('SET_BACK_BUTTON_VISIBILITY', isVisible);
        resolve();
      });
    },

    /**
     * sets toolbar's title
     * @param title
     * @return Promise
     */
    setToolbarTitle ({commit}, title) {
      return new Promise((resolve, reject) => {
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
    addToolbarActionButton({commit, state}, { button, end }) {
      return new Promise((resolve, reject) => {
        if (validateActionButton(button)) {
          const isTablet = ons.platform.isIPad() || ons.platform.isAndroidTablet()
          if (!isTablet && state.actions.length >= 2) {
            console.warn('Too many action buttons in the toolbar can cause display issues in the UI!')
          }
          commit(end ? 'APPEND_ACTION' : 'PREPEND_ACTION', button);
        } else {
          if (button.hasOwnProperty('name')) {
            reject(new Error(`Action Button [${button.name}] is invalid. All Actions must contain 'name', 'icon', 'clickHandler'`));
          } else {
            reject(new Error(`Action Button [undefined] is invalid. All Actions must contain 'name', 'icon', 'clickHandler'`));
          }
        }
      })
    },

    /**
     * removes an action button by name
     * @param name
     * @return Promise
     */
    removeToolbarActionButton({state, commit, dispatch}, name) {
      return new Promise((resolve, reject) => {
        try {
          let actions = state.actions.filter(button => button.name != name);
          commit('SET_ACTIONS', actions);
          resolve();
        } catch(e) {
          reject(e);
        }
      })
    },

    /**
     * sets all action buttons at once
     * @param buttonsArray
     * @return Promise
     */
    setToolbarActionButtons ({commit, dispatch}, buttonsArray) {
      return new Promise((resolve, reject) => {
        commit('SET_ACTIONS', []);
        const buttonsFunctions = buttonsArray.map(button => dispatch('addToolbarActionButton', { button, end: true}));
        Promise.all(buttonsFunctions).then(resolve).catch(reject);
      });
    }
  }
}

export default store
