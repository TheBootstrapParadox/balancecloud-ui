import { defineStore } from 'pinia';
import { Platform } from 'src/ui/platform';
import { Screen } from 'src/ui/screen';

export interface ToolbarButton {
  name: string;
  icon: string;
  clickHandler: (evt?: Event) => void;
  dataButtonType?: string;
  disabled?: boolean;
}

/**
 * ensures each button passes validation.
 * button.name - name of button
 * button.icon - FontAwesome icon name to be used
 * button.clickHandler - action to take when button is clicked/tapped
 *
 * @param button
 * @return Boolean
 */
const validateActionButton = (button: ToolbarButton) => ('name' in button) && ('icon' in button) && ('clickHandler' in button);

export const useToolbarStore = defineStore('toolbar', {
  state: () => ({
    title: 'BalanceCloud',
    actions: [] as ToolbarButton[],
    isBackButtonVisible: false
  }),

  actions: {
    setToolbarBackButtonVisibility(isVisible: boolean) {
      this.isBackButtonVisible = isVisible;
    },

    setToolbarTitle(title: string) {
      this.title = title;
    },

    addToolbarActionButton({ button, end }: { button: ToolbarButton; end?: boolean }) {
      if (!validateActionButton(button)) {
        const buttonName = button?.name ?? 'undefined';
        throw new Error(`Action Button [${buttonName}] is invalid. All Actions must contain 'name', 'icon', 'clickHandler'`);
      }
      const isTablet = Platform.is.ipad || Screen.gt.sm;
      if (!isTablet && this.actions.length >= 2) {
        console.warn('Too many action buttons in the toolbar can cause display issues in the UI!');
      }
      if (end) {
        this.actions.push(button);
      } else {
        this.actions.unshift(button);
      }
    },

    removeToolbarActionButton(name: string) {
      this.actions = this.actions.filter((button) => button.name !== name);
    },

    setToolbarActionButtons(buttonsArray: ToolbarButton[]) {
      this.actions = [];
      buttonsArray.forEach((button) => this.addToolbarActionButton({ button, end: true }));
    }
  }
});
