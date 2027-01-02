'use client';

import { Pencil, Plus, Power } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '@/admin/access';
import { api, ApiError, useApi } from '@/admin/api';
import { Empty, PageHead } from '@/admin/list';
import { Confirm, FormDrawer, Input, Loading, Menu, Problem, Select, Status, TextArea, useToast } from '@/admin/ui';
import { billing, money, validity } from '@/shared/format';
import type { BillingType, Plan, ValidityUnit } from '@/shared/types';

/** The usual validity for each billing type, filled in to save typing. */
const USUAL: Record<BillingType, [number, ValidityUnit]> = { one_time: [1, 'month'], monthly: [1, 'month'], quarterly: [3, 'month'], yearly: [1, 'year'] };

export default function Plans() {
  const { data, error, reload } = useApi<{ data: Plan[] }>('/plans');
  const [editing, setEditing] = useState<Plan | 'new' | null>(null);
  const [switching, setSwitching] = useState<Plan | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const canEdit = may('plans', true);

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  return (
    <>
      <PageHead title="Membership plans" sub={`${data.data.filter((plan) => plan.is_active).length} on sale`}>
        {canEdit && <button className="button primary" onClick={() => setEditing('new')}><Plus size={18} aria-hidden="true" />Add plan</button>}
      </PageHead>
      {data.data.length === 0 && <Empty title="No plans yet" text="Add the memberships parents can choose from." />}
      <ul className="plans">
        {data.data.map((plan) => (
          <li key={plan.id} className={plan.is_active ? 'panel' : 'panel off'}>
            <div className="plan-head">
              <h2>{plan.name}</h2>
              {canEdit && <Menu label={`Actions for ${plan.name}`} actions={[{ label: 'Edit', icon: Pencil, onSelect: () => setEditing(plan) }, { label: plan.is_active ? 'Switch off' : 'Switch on', icon: Power, danger: plan.is_active, onSelect: () => setSwitching(plan) }]} />}
            </div>
            <p className="price"><strong>{money(plan.price_pence)}</strong> {billing[plan.billing_type].toLowerCase()}</p>
            {plan.description && <p className="about">{plan.description}</p>}
            <p className="terms"><Status text={plan.is_active ? 'On sale' : 'Switched off'} /><span>Valid for {validity(plan)}</span><span>{plan.session_limit ? `Up to ${plan.session_limit} sessions` : 'No session limit'}</span></p>
          </li>
        ))}
      </ul>

      {editing && <PlanForm plan={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {switching && (
        <Confirm
          title={`Switch ${switching.is_active ? 'off' : 'on'} ${switching.name}?`}
          text={switching.is_active ? 'New members can no longer choose this plan. You can switch it on again at any time.' : 'New members will be able to choose this plan.'}
          action={switching.is_active ? 'Switch off' : 'Switch on'}
          danger={switching.is_active}
          onClose={() => setSwitching(null)}
          onConfirm={async () => {
            await api('PATCH', `/plans/${switching.id}/status`, { is_active: !switching.is_active });
            toast(switching.is_active ? 'Plan switched off' : 'Plan switched on');
            reload();
          }}
        />
      )}
    </>
  );
}

function PlanForm({ plan, onClose, onSaved }: { plan?: Plan; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [count, setCount] = useState(String(plan?.validity_count ?? 1));
  const [unit, setUnit] = useState<string>(plan?.validity_unit ?? 'month');

  return (
    <FormDrawer
      title={plan ? 'Edit plan' : 'Add plan'}
      save={plan ? 'Save changes' : 'Add plan'}
      onClose={onClose}
      submit={async ({ price, ...values }) => {
        if (!/^\d{1,5}(\.\d{1,2})?$/.test(price ?? '')) throw new ApiError('Please check the highlighted fields.', 422, { price: 'Enter a price such as 32 or 32.50.' });
        await api(plan ? 'PUT' : 'POST', plan ? `/plans/${plan.id}` : '/plans', { ...values, price_pence: Math.round(Number(price) * 100) });
        toast(plan ? 'Changes saved' : 'Plan added');
        onSaved();
      }}
    >
      <Input label="Plan name" name="name" placeholder="Junior Plan" defaultValue={plan?.name} />
      <TextArea label="Description" name="description" placeholder="Who is this plan for?" defaultValue={plan?.description ?? ''} optional />
      <TextArea label="What is included" name="features" placeholder={"Up to 5 sessions a month\nCourt membership"} rows={6} defaultValue={plan?.features ?? ''} hint="One point per line. Shown on the website." optional />
      <div className="pair">
        <Input label="Price in pounds" name="price" placeholder="32.50" inputMode="decimal" defaultValue={plan ? (plan.price_pence / 100).toFixed(2) : ''} />
        <Select
          label="Billing"
          name="billing_type"
          defaultValue={plan?.billing_type ?? 'monthly'}
          options={Object.entries(billing)}
          onChange={(event) => {
            const [usualCount, usualUnit] = USUAL[event.target.value as BillingType];
            setCount(String(usualCount));
            setUnit(usualUnit);
          }}
        />
      </div>
      <div className="pair">
        <Input label="Valid for" name="validity_count" type="number" min={1} value={count} onChange={(event) => setCount(event.target.value)} />
        <Select label="Period" name="validity_unit" value={unit} onChange={(event) => setUnit(event.target.value)} options={[['day', 'Days'], ['week', 'Weeks'], ['month', 'Months'], ['year', 'Years']]} />
      </div>
      <Input label="Session limit" name="session_limit" placeholder="No limit" type="number" min={1} defaultValue={plan?.session_limit ?? ''} hint="Leave empty for no limit." optional />
    </FormDrawer>
  );
}
