import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  instantDigitalShippingDetails,
  periodDays,
  returnPolicyForProduct,
} from '../src/lib/merchant-listing.mjs';

const LINK = 'https://aitoolspk.tech/refund-policy/';

test('periodDays parses stated periods and rejects permanent', () => {
  assert.equal(periodDays('7-day warranty'), 7);
  assert.equal(periodDays('90-day warranty'), 90);
  assert.equal(periodDays('1 month'), 30);
  assert.equal(periodDays('1 year'), 365);
  assert.equal(periodDays('Permanent'), undefined);
  assert.equal(periodDays(''), undefined);
});

test('explicit warranty period becomes a finite PK return window', () => {
  const policy = returnPolicyForProduct(
    { warranty: '7-day warranty', duration: '1 month' },
    LINK
  );
  assert.equal(policy.applicableCountry, 'PK');
  assert.equal(
    policy.returnPolicyCategory,
    'https://schema.org/MerchantReturnFiniteReturnWindow'
  );
  assert.equal(policy.merchantReturnDays, 7);
  assert.equal(policy.returnFees, 'https://schema.org/FreeReturn');
  assert.equal(policy.merchantReturnLink, LINK);
});

test('full warranty covers the purchased duration', () => {
  const policy = returnPolicyForProduct(
    { warranty: 'full warranty', duration: '1 year' },
    LINK
  );
  assert.equal(policy.merchantReturnDays, 365);
});

test('seller warranty covers the purchased duration', () => {
  const policy = returnPolicyForProduct(
    { warranty: 'seller warranty', duration: '6 months', sellerWarranty: true },
    LINK
  );
  assert.equal(policy.merchantReturnDays, 180);
});

test('no warranty means returns are not permitted', () => {
  const policy = returnPolicyForProduct(
    { warranty: 'No warranty', duration: '1 month' },
    LINK
  );
  assert.equal(
    policy.returnPolicyCategory,
    'https://schema.org/MerchantReturnNotPermitted'
  );
  assert.equal(policy.merchantReturnDays, undefined);
});

test('unconfirmed or permanent warranty invents no window', () => {
  assert.equal(
    returnPolicyForProduct(
      { warranty: 'Warranty confirmed on WhatsApp', duration: '1 month' },
      LINK
    ),
    undefined
  );
  assert.equal(
    returnPolicyForProduct(
      { warranty: 'full warranty', duration: 'Permanent' },
      LINK
    ),
    undefined
  );
});

test('instant digital shipping is free in PK with zero-day delivery', () => {
  assert.equal(instantDigitalShippingDetails.shippingRate.value, 0);
  assert.equal(instantDigitalShippingDetails.shippingRate.currency, 'PKR');
  assert.equal(
    instantDigitalShippingDetails.shippingDestination.addressCountry,
    'PK'
  );
  assert.equal(
    instantDigitalShippingDetails.deliveryTime.handlingTime.maxValue,
    0
  );
  assert.equal(
    instantDigitalShippingDetails.deliveryTime.transitTime.maxValue,
    0
  );
});
