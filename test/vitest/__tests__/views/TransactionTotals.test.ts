import { useApp, mountWithApp, requests, server, BASE } from '../../helpers/mount';
import {
  iconButton, settle, captureUnhandledRejections, clickText
} from '../../helpers/ui-views';
import { describe, it, expect } from 'vitest';
import { http, HttpResponse } from 'msw';
import { DateTime } from 'luxon';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import TransactionTotals from 'src/views/TransactionTotals.vue';

useApp();

const totalsUrl = `${BASE}/accounts/a1/transaction-totals`;
const totals = [
  { name: 'Groceries', amount: -120.5 },
  { name: 'Salary', amount: 2000 }
];

/** Answer the totals request with data and the earliest/latest transaction headers. */
function replyTotals(
  data: unknown[],
  headers: { earliest?: string; latest?: string } = {}
) {
  server.use(http.get(totalsUrl, () => HttpResponse.json(data, {
    headers: {
      'x-earliest-transaction': headers.earliest ?? '2026-01-15',
      'x-latest-transaction': headers.latest ?? '2026-12-20'
    }
  })));
}

const requestedMonths = () => requests
  .filter((r) => r.url.pathname.endsWith('/transaction-totals'))
  .map((r) => r.url.searchParams.get('min_date'));

const thisMonth = DateTime.utc();
const setup = () => { useSettingsStore().settings.currency = '$'; };
const monthName = (dt: DateTime) => dt.toFormat('MMM');

describe('TransactionTotals', () => {
  it('lists each category with its total for the current month', async () => {
    replyTotals(totals);
    const { wrapper } = await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    expect(wrapper.text()).toContain('Transaction Totals');
    expect(wrapper.text()).toContain('Groceries');
    expect(wrapper.text()).toContain('$120.50');
    expect(wrapper.text()).toContain('Salary');
    expect(wrapper.text()).toContain('$2,000.00');
  });

  it('asks the server for the totals of the current month', async () => {
    replyTotals(totals);
    await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    const [min] = requestedMonths();
    expect(min).toContain(thisMonth.startOf('month').toFormat('yyyy-MM-dd').slice(0, 7));
  });

  // Ticket: BAL-19
  it.fails('does not say there is no data while totals are still loading', async () => {
    // KNOWN DEFECT: the "Whoops ... no data" card is the v-else of the totals list,
    // so it shows while the request is pending (isReady is still false).
    server.use(http.get(totalsUrl, () => new Promise(() => {})));
    const { wrapper } = await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    expect(wrapper.text()).not.toContain('Whoops');
  });

  it('says there is no data for the month when there are no totals', async () => {
    replyTotals([]);
    const { wrapper } = await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    expect(wrapper.text()).toContain('Whoops');
    expect(wrapper.text()).toContain(`no data for ${thisMonth.toFormat('MMMM')}`);
  });

  it('moves to the previous month with the left chevron and asks for its totals', async () => {
    replyTotals(totals);
    await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    iconButton('chevron_left').click();
    await settle(400);

    const previous = thisMonth.minus({ months: 1 });
    expect(requestedMonths().at(-1)).toContain(previous.toFormat('yyyy-MM'));
  });

  // Ticket: BAL-24
  it.fails('moves to the previous month with the left arrow key when viewing the latest month', async () => {
    // KNOWN DEFECT: doKeyAction() returns early when isLatest is true, so the
    // left arrow is ignored on the latest month, which is where the page opens.
    replyTotals(totals, { latest: thisMonth.toFormat('yyyy-MM-dd') });
    await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    useKeyeventsStore().addKeyEvent({ key: 'arrowleft' } as KeyboardEvent);
    await settle(400);

    expect(requestedMonths().at(-1)).toContain(thisMonth.minus({ months: 1 }).toFormat('yyyy-MM'));
  });

  it('does not move past the latest month that has transactions', async () => {
    replyTotals(totals, { latest: thisMonth.toFormat('yyyy-MM-dd') });
    await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();
    const before = requestedMonths().length;

    iconButton('chevron_right').click();
    await settle(400);

    expect(requestedMonths()).toHaveLength(before);
  });

  it('does not move before the earliest month that has transactions', async () => {
    const earliest = thisMonth.startOf('month').toFormat('yyyy-MM-dd');
    replyTotals(totals, { earliest });
    await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();
    const before = requestedMonths().length;

    iconButton('chevron_left').click();
    await settle(400);

    expect(requestedMonths()).toHaveLength(before);
  });

  it('opens the transactions for a category when it is tapped', async () => {
    replyTotals(totals);
    const { router, wrapper } = await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true, setup });
    await settle();

    await clickText('Groceries', wrapper.element as HTMLElement);

    expect(router.currentRoute.value.path).toBe('/app/accounts/a1');
    expect(router.currentRoute.value.query.filter).toBeTruthy();
  });

  // Ticket: BAL-19
  it.fails('shows a message instead of loading forever when totals cannot be fetched', async () => {
    // KNOWN DEFECT: debouncedGetTotals() in TransactionTotals.vue has no catch.
    // A failed request is an unhandled rejection and the skeleton stays on
    // screen with nothing telling the user what happened.
    server.use(http.get(totalsUrl, () => HttpResponse.error()));
    let wrapper: { text: () => string };
    const unhandled = await captureUnhandledRejections(async () => {
      ({ wrapper } = await mountWithApp(TransactionTotals, { route: '/app/accounts/a1/totals', page: true }));
      await settle();
    });

    expect(unhandled).toEqual([]);
    expect(wrapper.text()).toMatch(/could not|error|try again/i);
  });
});
