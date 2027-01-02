'use client';

import { api } from '@/admin/api';
import { FormDrawer, Input, TextArea, useToast } from '@/admin/ui';
import { phone } from '@/shared/format';
import type { Parent } from '@/shared/types';

export function ParentForm({ parent, onClose, onSaved }: { parent?: Parent; onClose: () => void; onSaved: (parent: Parent) => void }) {
  const toast = useToast();

  return (
    <FormDrawer
      title={parent ? 'Edit parent' : 'Add parent'}
      save={parent ? 'Save changes' : 'Add parent'}
      onClose={onClose}
      submit={async (values) => {
        const { data } = await api<{ data: Parent }>(parent ? 'PUT' : 'POST', parent ? `/parents/${parent.id}` : '/parents', { ...values, send_invite: values.send_invite === 'on' });
        toast(parent ? 'Changes saved' : `${data.name} added`);
        onSaved(data);
      }}
    >
      <div className="pair">
        <Input label="First name" name="first_name" placeholder="Anna" defaultValue={parent?.first_name} />
        <Input label="Last name" name="last_name" placeholder="Smith" defaultValue={parent?.last_name} />
      </div>
      <Input label="Email" name="email" placeholder="name@example.com" type="email" defaultValue={parent?.email} hint={parent ? 'A new address must be verified by the parent at the next login.' : undefined} />
      <div className="pair">
        <Input label="Mobile" name="mobile" placeholder="07700 900123" type="tel" defaultValue={phone(parent?.mobile ?? null)} />
        <Input label="Telephone" name="telephone" placeholder="01784 555123" type="tel" defaultValue={phone(parent?.telephone ?? null)} optional />
      </div>
      <h3>Address</h3>
      <Input label="Address line 1" name="address_line_1" placeholder="House number and street" defaultValue={parent?.address_line_1 ?? ''} optional />
      <Input label="Address line 2" name="address_line_2" placeholder="Flat or building" defaultValue={parent?.address_line_2 ?? ''} optional />
      <div className="pair">
        <Input label="Town" name="town" placeholder="Ashford" defaultValue={parent?.town ?? ''} optional />
        <Input label="County" name="county" placeholder="Surrey" defaultValue={parent?.county ?? ''} optional />
      </div>
      <div className="pair"><Input label="Postcode" name="postcode" placeholder="TW15 3SJ" defaultValue={parent?.postcode ?? ''} optional /></div>
      <TextArea label="Club notes" name="notes" placeholder="For example: left-handed, prefers mornings" defaultValue={parent?.notes ?? ''} hint="Only the club can see these." optional />
      {!parent && (
        <label className="check"><input type="checkbox" name="send_invite" defaultChecked /> Email them how to set a password and log in</label>
      )}
    </FormDrawer>
  );
}
