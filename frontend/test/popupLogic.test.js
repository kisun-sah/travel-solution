import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSafePopupDestination,
  shouldShowPopup,
  markPopupShown,
} from '../src/public/components/common/popupUtils.js';

test('getSafePopupDestination accepts valid URLs and rejects empty or unsafe protocols', () => {
  assert.equal(getSafePopupDestination('https://example.com/promo'), 'https://example.com/promo');
  assert.equal(getSafePopupDestination('  /services/cloud  '), '/services/cloud');
  assert.equal(getSafePopupDestination(''), null);
  assert.equal(getSafePopupDestination('   '), null);
  assert.equal(getSafePopupDestination(null), null);
  assert.equal(getSafePopupDestination('javascript:alert(1)'), null);
  assert.equal(getSafePopupDestination('DATA:text/html,<script>'), null);
});

test('shouldShowPopup enforces image-only requirement and frequency rules', () => {
  assert.equal(shouldShowPopup(null), false);
  assert.equal(shouldShowPopup({ _id: '1', mediaUrl: '' }), false);

  const mem = new Map();
  const storage = {
    session: { getItem: (k) => mem.get(`s:${k}`), setItem: (k, v) => mem.set(`s:${k}`, v) },
    local: { getItem: (k) => mem.get(`l:${k}`), setItem: (k, v) => mem.set(`l:${k}`, v) },
  };

  const sessionPopup = { _id: 'p1', mediaUrl: '/uploads/banner.jpg', frequency: 'once_per_session' };
  assert.equal(shouldShowPopup(sessionPopup, storage), true);
  markPopupShown(sessionPopup, storage);
  assert.equal(shouldShowPopup(sessionPopup, storage), false);

  const dayPopup = { _id: 'p2', mediaUrl: '/uploads/banner.jpg', frequency: 'once_per_day' };
  assert.equal(shouldShowPopup(dayPopup, storage), true);
  markPopupShown(dayPopup, storage);
  assert.equal(shouldShowPopup(dayPopup, storage), false);

  const alwaysPopup = { _id: 'p3', mediaUrl: '/uploads/banner.jpg', frequency: 'always' };
  markPopupShown(alwaysPopup, storage);
  assert.equal(shouldShowPopup(alwaysPopup, storage), true);
});
