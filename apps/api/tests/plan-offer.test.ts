import crypto from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

// Online payment on, with a webhook secret. Must be set before the app (and env) load.
vi.hoisted(() => {
  process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test';
});

import {
  createAdmin,
  mockRazorpay,
  resetDb,
  signIn,
  signUpUser,
  startDb,
  stopDb,
  ADMIN,
} from './helpers.js';
import { Autopay, Payment, Plan } from '../src/models/admin-panel.models.js';
import { User } from '../src/models/user.model.js';

let app: Express;
let boss: Awaited<ReturnType<typeof signIn>>;

const DAY = 86_400_000;
const unix = (d: Date) => Math.floor(d.getTime() / 1000);
const subSig = (paymentId: string, subscriptionId: string) =>
  crypto
    .createHmac('sha256', 'rzp_test_secret')
    .update(`${paymentId}|${subscriptionId}`)
    .digest('hex');

function hook(body: unknown) {
  const raw = JSON.stringify(body);
  return request(app)
    .post('/api/v1/webhooks/razorpay')
    .set('Content-Type', 'application/json')
    .set(
      'X-Razorpay-Signature',
      crypto.createHmac('sha256', 'whsec_test').update(raw).digest('hex'),
    )
    .send(raw);
}

const payment = (id: string, paise: number, extra: object = {}) => ({
  id,
  order_id: `order_${id}`,
  invoice_id: `inv_${id}`,
  amount: paise,
  currency: 'INR',
  status: 'captured',
  method: 'upi',
  vpa: 'kapil@okhdfc',
  ...extra,
});

const charged = (subId: string, payId: string, paise = 59_900) => ({
  event: 'subscription.charged',
  payload: {
    subscription: {
      entity: { id: subId, status: 'active', charge_at: unix(new Date(Date.now() + 30 * DAY)) },
    },
    payment: { entity: payment(payId, paise) },
  },
});

async function makePlan(price = 599, durationDays = 30, role = 'agent') {
  await boss.post('/api/v1/admin/plans', {
    name: price === 599 ? 'Premium' : `Plan ${price}`,
    price,
    durationDays,
    listingLimit: 25,
    roles: [role],
  });
  return (await Plan.findOne({ price }).lean())!;
}

/** A new user who opens the auto-renew checkout on the ₹599 plan. */
async function startOffer(role: 'agent' | 'individual' | 'builder' = 'agent') {
  const plan = await makePlan(599, 30, role);
  const user = await signUpUser(app, role);
  const me = (await user.get('/api/v1/me/plans')).body.data;
  const calls = mockRazorpay({
    '/customers': { id: 'cust_o' },
    '/plans': { id: 'plan_rzp_o' },
    '/subscriptions': { id: 'sub_o', status: 'created' },
  });
  const co = await user.post(`/api/v1/me/plans/${plan._id}/autopay`);
  expect(co.status).toBe(200);
  return { user, plan, me, co: co.body.data, calls };
}

beforeAll(async () => {
  app = await startDb();
});
afterAll(stopDb);
beforeEach(async () => {
  await resetDb();
  vi.restoreAllMocks();
  await createAdmin();
  boss = await signIn(app, ADMIN.email);
});

describe('first-month offer (₹1 then the full plan price by auto-renew)', () => {
  it('is on by default at ₹1 for 1 month, and admin can change it', async () => {
    const s = (await boss.get('/api/v1/admin/settings')).body.data;
    expect(s.planOffer).toEqual({ enabled: true, price: 1, months: 1 });
    const res = await boss.patch('/api/v1/admin/settings', {
      planOffer: { enabled: true, price: 49, months: 2 },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.planOffer).toEqual({ enabled: true, price: 49, months: 2 });
    const pub = (await request(app).get('/api/v1/settings')).body.data;
    expect(pub.planOffer).toEqual({ enabled: true, price: 49, months: 2 });
    const bad = await boss.patch('/api/v1/admin/settings', {
      planOffer: { enabled: true, price: 0, months: 1 },
    });
    expect(bad.status).toBe(422);
  });

  it('charges only ₹1 now and starts the ₹599 subscription after the month', async () => {
    const { me, co, calls } = await startOffer();
    expect(me.offer).toEqual({ price: 1, months: 1 });
    expect(co).toMatchObject({
      subscriptionId: 'sub_o',
      amount: 100,
      offer: { price: 1, days: 30, planPrice: 599 },
    });
    // The Razorpay plan is the full price: that is what auto-renew debits.
    expect(calls.find((c) => c.path === '/plans')!.body).toMatchObject({
      item: { amount: 59_900 },
    });
    const sub = calls.find((c) => c.path === '/subscriptions')!.body as {
      start_at: number;
      addons: { item: { amount: number; currency: string } }[];
    };
    expect(sub.addons[0]!.item).toMatchObject({ amount: 100, currency: 'INR' });
    const startIn = sub.start_at * 1000 - Date.now();
    expect(startIn).toBeGreaterThan(30 * DAY - 60_000);
    expect(startIn).toBeLessThan(30 * DAY + 60_000);
    expect((await Autopay.findOne({ subscriptionId: 'sub_o' }).lean())!).toMatchObject({
      amount: 599,
      offerPrice: 1,
      offerDays: 30,
    });
  });

  it('works the same for owners and builders', async () => {
    for (const role of ['individual', 'builder'] as const) {
      await resetDb();
      vi.restoreAllMocks();
      await createAdmin();
      boss = await signIn(app, ADMIN.email);
      const { co } = await startOffer(role);
      expect(co.amount).toBe(100);
    }
  });

  it('full flow: ₹1 month from the browser, then ₹599 debits each month', async () => {
    const { user } = await startOffer();
    mockRazorpay({
      '/payments/pay_one': payment('pay_one', 100, {
        method: 'card',
        card: { network: 'Visa', last4: '4242' },
      }),
      '/subscriptions/sub_o': {
        id: 'sub_o',
        status: 'authenticated',
        charge_at: unix(new Date(Date.now() + 30 * DAY)),
      },
      '/invoices/inv_pay_one': { id: 'inv_pay_one', subscription_id: 'sub_o' },
    });
    const v = await user.post('/api/v1/me/autopay/verify', {
      subscriptionId: 'sub_o',
      paymentId: 'pay_one',
      signature: subSig('pay_one', 'sub_o'),
    });
    expect(v.status).toBe(200);
    expect(v.body.data.autopay).toMatchObject({
      status: 'active',
      amount: 599,
      offerPrice: 1,
      methodLabel: 'Visa •••• 4242',
    });

    // The webhook for the same ₹1 changes nothing.
    const again = await hook({
      event: 'payment.captured',
      payload: { payment: { entity: payment('pay_one', 100) } },
    });
    expect(again.body.result).toBe('already_done');

    const first = (await Payment.findOne({ paymentId: 'pay_one' }).lean())!;
    expect(first).toMatchObject({ status: 'paid', amount: 1, note: 'First month offer' });
    expect(first.invoiceNo).toMatch(/^NX\//);
    const days = (first.endsAt!.getTime() - first.startsAt!.getTime()) / DAY;
    expect(days).toBe(30);

    const plans = (await user.get('/api/v1/me/plans')).body.data;
    expect(plans.subscription).toBeTruthy();
    // Used once: no offer again.
    expect(plans.offer).toBeNull();

    // Month two: Razorpay debits ₹599 on its own.
    const m2 = await hook(charged('sub_o', 'pay_m2'));
    expect(m2.body.result).toBe('paid');
    const second = (await Payment.findOne({ paymentId: 'pay_m2' }).lean())!;
    expect(second.amount).toBe(599);
    expect(second.note ?? null).toBeNull();
    expect(second.startsAt!.getTime()).toBe(first.endsAt!.getTime());
    expect((second.endsAt!.getTime() - second.startsAt!.getTime()) / DAY).toBe(30);
    expect(second.invoiceNo).not.toBe(first.invoiceNo);

    // Another ₹1 after the offer is never booked.
    const odd = await hook(charged('sub_o', 'pay_m3', 100));
    expect(odd.body.result).toBe('amount_mismatch');
    expect(await Payment.countDocuments({ status: 'paid' })).toBe(2);
  });

  it('books the ₹1 from the webhook when the visitor closed the tab', async () => {
    await startOffer();
    mockRazorpay({ '/invoices/inv_pay_w': { id: 'inv_pay_w', subscription_id: 'sub_o' } });
    const res = await hook({
      event: 'payment.captured',
      payload: { payment: { entity: payment('pay_w', 100) } },
    });
    expect(res.body.result).toBe('paid');
    const row = (await Payment.findOne({ paymentId: 'pay_w' }).lean())!;
    expect(row).toMatchObject({ status: 'paid', amount: 1, subscriptionId: 'sub_o' });
    expect((await Autopay.findOne({ subscriptionId: 'sub_o' }).lean())!.offerPaidAt).toBeTruthy();
  });

  it('is not given to someone who paid for a plan before', async () => {
    const plan = await makePlan();
    const user = await signUpUser(app, 'agent');
    const uid = String((await User.findOne({ role: 'agent' }).lean())!._id);
    await boss.post('/api/v1/admin/payments/manual', {
      userId: uid,
      planId: String(plan._id),
      amount: 599,
      reference: 'cash',
    });
    const me = (await user.get('/api/v1/me/plans')).body.data;
    expect(me.offer).toBeNull();
    mockRazorpay({
      '/customers': { id: 'cust_p' },
      '/plans': { id: 'plan_rzp_p' },
      '/subscriptions': { id: 'sub_p', status: 'created' },
    });
    await Payment.updateMany({}, { $set: { endsAt: new Date(Date.now() - DAY) } });
    const co = await user.post(`/api/v1/me/plans/${plan._id}/autopay`);
    expect(co.status).toBe(200);
    expect(co.body.data).toMatchObject({ amount: 59_900, offer: null });
  });

  it('a closed checkout does not use it up, and admin can turn it off', async () => {
    const { user, plan } = await startOffer();
    // Checkout closed without paying: still "created", so the offer stays.
    expect((await user.get('/api/v1/me/plans')).body.data.offer).toEqual({ price: 1, months: 1 });
    await boss.patch('/api/v1/admin/settings', {
      planOffer: { enabled: false, price: 1, months: 1 },
    });
    expect((await user.get('/api/v1/me/plans')).body.data.offer).toBeNull();
    mockRazorpay({ '/subscriptions': { id: 'sub_off', status: 'created' } });
    const co = await user.post(`/api/v1/me/plans/${plan._id}/autopay`);
    expect(co.body.data).toMatchObject({ amount: 59_900, offer: null });
  });

  it('skips plans longer than a month and the one-time (no auto-renew) checkout', async () => {
    const yearly = await makePlan(5999, 365);
    const user = await signUpUser(app, 'agent');
    mockRazorpay({
      '/customers': { id: 'cust_y' },
      '/plans': { id: 'plan_rzp_y' },
      '/subscriptions': { id: 'sub_y', status: 'created' },
      '/orders': { id: 'order_once' },
    });
    const co = await user.post(`/api/v1/me/plans/${yearly._id}/autopay`);
    expect(co.body.data).toMatchObject({ amount: 599_900, offer: null });

    const monthly = await makePlan();
    const once = await user.post(`/api/v1/me/plans/${monthly._id}/checkout`);
    expect(once.status).toBe(200);
    expect(once.body.data.amount).toBe(59_900);
  });

  it('admin can switch the offer off for one plan and keep it on others', async () => {
    const plan = await makePlan();
    const other = await makePlan(899);
    expect(
      (await boss.get('/api/v1/admin/plans')).body.data.every(
        (p: { offerOn: boolean }) => p.offerOn,
      ),
    ).toBe(true);
    const off = await boss.patch(`/api/v1/admin/plans/${plan._id}`, { offerOn: false });
    expect(off.status).toBe(200);
    expect(off.body.data.offerOn).toBe(false);
    const user = await signUpUser(app, 'agent');
    const plans = (await user.get('/api/v1/me/plans')).body.data.plans;
    expect(plans.find((p: { price: number }) => p.price === 599).offerOn).toBe(false);
    mockRazorpay({
      '/customers': { id: 'cust_s' },
      '/plans': { id: 'plan_rzp_s' },
      '/subscriptions': { id: 'sub_s', status: 'created' },
    });
    const co = await user.post(`/api/v1/me/plans/${plan._id}/autopay`);
    expect(co.body.data).toMatchObject({ amount: 59_900, offer: null });
    await Autopay.deleteMany({});
    const co2 = await user.post(`/api/v1/me/plans/${other._id}/autopay`);
    expect(co2.body.data).toMatchObject({ amount: 100, offer: { price: 1, planPrice: 899 } });
  });
});
