import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('app/notifications/device-alerts.ts', 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
}).outputText;

function setup(userAgent = 'Android') {
  const storage = new Map();
  const alerts = new Map();
  const shown = [];
  const badges = [];
  const exports = {};
  const notification = {permission: 'granted'};
  const registration = {
    active: {},
    getNotifications: async ({tag}) => alerts.has(tag) ? [alerts.get(tag)] : [],
    async showNotification(_title, {tag, data, silent}) {
      shown.push({tag, data, silent});
      alerts.set(tag, {data, close: () => alerts.delete(tag)});
    },
  };
  runInNewContext(source, {exports, Notification: notification,
    localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key)},
    navigator: {
      userAgent,
      serviceWorker: {getRegistration: async () => registration},
      setAppBadge: async count => { badges.push(count); },
      clearAppBadge: async () => { badges.push(0); },
    },
  });
  const scope = 'account';
  return {exports, shown, alerts, badges, notification, scope,
    sync: (summary, currentScope = scope) => exports.updateDeviceAlerts(currentScope, summary, () => true)};
}

const reward = {unreadCount: 1, rewards: 1, latestReward: '2026-11-30', friends: 0};
const cleared = {unreadCount: 0, rewards: 0, latestReward: null, friends: 0};

test('Android mirrors a reward once after opt-in, even after dismissal, and clears it when read', async () => {
  const {exports, shown, alerts, scope, sync} = setup();
  await sync(reward);
  assert.equal(shown.length, 0);
  exports.setRewardAlertsEnabled(scope, true);
  await Promise.all([sync(reward), sync(reward)]);
  assert.equal(shown.length, 1);
  assert.equal(shown[0].tag, 'kikalmo-reward');
  assert.equal(shown[0].silent, true);
  alerts.get('kikalmo-reward').close();
  await sync(reward);
  assert.equal(shown.length, 1);
  await sync({...reward, latestReward: '2026-12-01'});
  assert.equal(shown.length, 2);
  await sync(cleared);
  assert.equal(alerts.size, 0);
});

test('rewards follow the local preference and the active account', async () => {
  const {exports, shown, alerts, scope, sync, notification} = setup();
  exports.setRewardAlertsEnabled(scope, true);
  notification.permission = 'denied';
  await sync(reward);
  assert.equal(shown.length, 0);
  notification.permission = 'granted';
  await sync(reward);
  assert.equal(shown.length, 1);
  await sync(reward, 'other');
  assert.equal(alerts.size, 0);
  assert.equal(shown.length, 1);
  assert.equal(exports.rewardAlertsEnabled('other'), false);
});

test('compatible desktop badge follows the unread count without duplicating a system alert', async () => {
  const {sync, badges, shown} = setup('Desktop');
  await sync({...reward, unreadCount: 3});
  await sync(cleared);
  assert.deepEqual(badges, [3, 0]);
  assert.equal(shown.length, 0);
});

test('reading the last friend request removes its system alert without touching private messages', async () => {
  const {sync, alerts} = setup();
  for (const tag of ['kikalmo-friend', 'kikalmo-message']) {
    alerts.set(tag, {close: () => alerts.delete(tag)});
  }
  await sync({...cleared, unreadCount: 1, friends: 1});
  assert.equal(alerts.size, 2);
  await sync(cleared);
  assert.deepEqual([...alerts.keys()], ['kikalmo-message']);
});
